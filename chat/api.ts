// Network layer for the "Ask about me" chat. Everything that knows about the
// wendebot Worker's wire format lives here; components only see ChatEvents.

import { mockFetch } from './mock';

export type Role = 'user' | 'assistant';
export interface WireMessage { role: Role; content: string }

export type ToolState = 'start' | 'ok' | 'error';

export type ChatEvent =
  | { type: 'delta'; text: string }
  | { type: 'tool'; name: string; state: ToolState }
  | { type: 'done' }
  | { type: 'error'; code: string; message: string };

export const MAX_MESSAGES = 40;
export const MAX_MESSAGE_CHARS = 2000;

// The one line to change when the Worker moves. Unset in dev → built-in mock.
const BASE: string | undefined = import.meta.env.VITE_WENDEBOT_URL?.replace(/\/+$/, '') || undefined;
const USE_MOCK = !BASE && import.meta.env.DEV;

export type ChatErrorKind = 'rate_limited' | 'unavailable' | 'bad_request' | 'network' | 'stream';

/** A failure before or during a stream, normalised for the UI. */
export class ChatError extends Error {
  constructor(
    public kind: ChatErrorKind,
    message: string,
    public code: string = kind,
    public retryAfter?: number,
  ) {
    super(message);
  }
}

/** Incremental `text/event-stream` parser. Feed it chunks, get events back. */
export function createSSEParser() {
  let buffer = '';
  return (chunk: string): ChatEvent[] => {
    buffer += chunk.replace(/\r\n/g, '\n');
    const out: ChatEvent[] = [];
    let idx: number;
    while ((idx = buffer.indexOf('\n\n')) !== -1) {
      const raw = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      let name = 'message';
      const data: string[] = [];
      for (const line of raw.split('\n')) {
        if (line.startsWith(':')) continue;
        const colon = line.indexOf(':');
        const field = colon === -1 ? line : line.slice(0, colon);
        let value = colon === -1 ? '' : line.slice(colon + 1);
        if (value.startsWith(' ')) value = value.slice(1);
        if (field === 'event') name = value;
        else if (field === 'data') data.push(value);
      }
      const ev = toEvent(name, data.join('\n'));
      if (ev) out.push(ev);
    }
    return out;
  };
}

function toEvent(name: string, data: string): ChatEvent | null {
  let payload: any = {};
  try { payload = data ? JSON.parse(data) : {}; } catch { return null; }
  switch (name) {
    case 'delta': return typeof payload.text === 'string' ? { type: 'delta', text: payload.text } : null;
    case 'tool': return { type: 'tool', name: String(payload.name ?? ''), state: payload.state };
    case 'done': return { type: 'done' };
    case 'error': return { type: 'error', code: String(payload.code ?? 'error'), message: String(payload.message ?? '') };
    default: return null;
  }
}

/** Trim to what the Worker accepts: the last 40 messages, starting with a user turn. */
export function toWire(messages: WireMessage[]): WireMessage[] {
  let tail = messages.slice(-MAX_MESSAGES);
  while (tail.length && tail[0].role !== 'user') tail = tail.slice(1);
  return tail;
}

async function errorFromResponse(res: Response): Promise<ChatError> {
  let code = '';
  let message = '';
  try {
    const body = await res.json();
    code = body?.error?.code ?? '';
    message = body?.error?.message ?? '';
  } catch { /* not JSON */ }
  if (res.status === 429) {
    const ra = Number(res.headers.get('Retry-After'));
    return new ChatError('rate_limited', message, code || 'rate_limited', Number.isFinite(ra) && ra > 0 ? ra : undefined);
  }
  if (res.status === 400) return new ChatError('bad_request', message, code || 'bad_request');
  return new ChatError('unavailable', message, code || 'unavailable');
}

/**
 * Send the conversation and stream the reply. Resolves when the stream ends
 * with `done`; rejects with a ChatError otherwise (abort rejects with AbortError).
 */
export async function streamChat(
  messages: WireMessage[],
  onEvent: (ev: ChatEvent) => void,
  signal?: AbortSignal,
  doFetch: typeof fetch = USE_MOCK ? mockFetch : fetch,
): Promise<void> {
  let res: Response;
  try {
    res = await doFetch(`${BASE ?? ''}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify({ messages: toWire(messages) }),
      signal,
    });
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') throw e;
    throw new ChatError('network', '');
  }
  if (!res.ok) throw await errorFromResponse(res);
  if (!res.body) throw new ChatError('stream', '');

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  const parse = createSSEParser();
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      for (const ev of parse(decoder.decode(value, { stream: true }))) {
        if (ev.type === 'error') throw new ChatError('stream', ev.message, ev.code);
        onEvent(ev);
        if (ev.type === 'done') return;
      }
    }
  } catch (e) {
    if (e instanceof ChatError || (e as Error)?.name === 'AbortError') throw e;
    throw new ChatError('network', '');
  } finally {
    reader.cancel().catch(() => {});
  }
  // Stream closed without `done`: treat as cut off.
  throw new ChatError('stream', '', 'incomplete');
}

