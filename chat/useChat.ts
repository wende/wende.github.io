import { useCallback, useEffect, useRef, useState } from 'react';
import { ChatError, ChatErrorKind, MAX_MESSAGE_CHARS, ToolState, WireMessage, streamChat } from './api';

export interface ToolCall {
  name: string;
  state: ToolState;
  /** Length of the answer text when the call started, so it renders in place. */
  at?: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  /** user: sent | failed. assistant: streaming | done | failed (partial text kept). */
  status: 'sent' | 'streaming' | 'done' | 'failed';
  tools?: ToolCall[];
}

export interface ChatFailure {
  kind: ChatErrorKind;
  code: string;
  message: string;
  /** Epoch ms after which a rate-limited retry makes sense. */
  retryAt?: number;
}

interface Stored { v: 1; messages: ChatMessage[]; failure: ChatFailure | null }

export const STORAGE_KEY = 'wende-chat:v1';
const LEGACY_KEYS = ['wende-chat-session'];

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

function load(): Stored {
  try {
    LEGACY_KEYS.forEach((k) => localStorage.removeItem(k));
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const s = JSON.parse(raw) as Stored;
      if (s?.v === 1 && Array.isArray(s.messages)) {
        // An answer that was streaming when the page closed is now just cut off.
        const interrupted = s.messages.some((m) => m.status === 'streaming');
        const messages = s.messages.map((m) => (m.status === 'streaming' ? { ...m, status: 'failed' as const } : m));
        if (interrupted) markLastUserFailed(messages);
        return {
          v: 1,
          messages,
          failure: interrupted ? { kind: 'stream', code: 'interrupted', message: '' } : s.failure ?? null,
        };
      }
    }
  } catch { /* storage unavailable or corrupt: start fresh */ }
  return { v: 1, messages: [], failure: null };
}

function markLastUserFailed(messages: ChatMessage[]) {
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role === 'user') { messages[i] = { ...messages[i], status: 'failed' }; return; }
  }
}

/** The conversation as the Worker should see it: settled turns only. */
export function toHistory(messages: ChatMessage[]): WireMessage[] {
  return messages
    .filter((m) => (m.role === 'user' ? true : m.status === 'done' && m.content.trim()))
    .map((m) => ({ role: m.role, content: m.content }));
}

/** Drop a trailing failed exchange (the failed user message and any partial answer). */
function withoutFailedTail(messages: ChatMessage[]): { kept: ChatMessage[]; failedText: string | null } {
  const idx = messages.map((m) => m.role === 'user' && m.status === 'failed').lastIndexOf(true);
  if (idx === -1) return { kept: messages, failedText: null };
  return { kept: messages.slice(0, idx), failedText: messages[idx].content };
}

export function useChat() {
  const [state, setState] = useState<Stored>(load);
  const abortRef = useRef<AbortController | null>(null);
  const streaming = state.messages.some((m) => m.status === 'streaming');

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* full or blocked */ }
  }, [state]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const run = useCallback((base: ChatMessage[], user: ChatMessage) => {
    const assistantId = uid();
    const history = [...base, user];
    setState({
      v: 1,
      failure: null,
      messages: [...history, { id: assistantId, role: 'assistant', content: '', status: 'streaming' }],
    });

    const patch = (fn: (m: ChatMessage) => ChatMessage) =>
      setState((s) => ({ ...s, messages: s.messages.map((m) => (m.id === assistantId ? fn(m) : m)) }));

    const ctrl = new AbortController();
    abortRef.current = ctrl;
    streamChat(
      toHistory(history),
      (ev) => {
        if (ev.type === 'delta') patch((m) => ({ ...m, content: m.content + ev.text }));
        else if (ev.type === 'tool') {
          patch((m) => {
            const tools = [...(m.tools ?? [])];
            const open = tools.map((t) => t.name === ev.name && t.state === 'start').lastIndexOf(true);
            if (open !== -1 && ev.state !== 'start') tools[open] = { ...tools[open], state: ev.state };
            else tools.push({ name: ev.name, state: ev.state, at: m.content.length });
            return { ...m, tools };
          });
        } else if (ev.type === 'done') patch((m) => ({ ...m, status: 'done' }));
      },
      ctrl.signal,
    )
      .then(() => patch((m) => ({ ...m, status: 'done' })))
      .catch((e: unknown) => {
        if (ctrl.signal.aborted) return; // stop() already settled the state
        const err = e instanceof ChatError ? e : new ChatError('network', '');
        setState((s) => ({
          v: 1,
          failure: {
            kind: err.kind,
            code: err.code,
            message: err.message,
            retryAt: err.retryAfter ? Date.now() + err.retryAfter * 1000 : undefined,
          },
          messages: s.messages
            .map((m) => {
              if (m.id === user.id) return { ...m, status: 'failed' as const };
              if (m.id === assistantId) return { ...m, status: 'failed' as const };
              return m;
            })
            // An answer that never started (and called no tools) leaves nothing to show.
            .filter((m) => !(m.id === assistantId && !m.content.trim() && !m.tools?.length)),
        }));
      })
      .finally(() => { if (abortRef.current === ctrl) abortRef.current = null; });
  }, []);

  /** Send a new visitor message. Returns false if it can't be sent. */
  const send = useCallback((text: string): boolean => {
    const content = text.trim();
    if (!content || content.length > MAX_MESSAGE_CHARS || abortRef.current) return false;
    const { kept } = withoutFailedTail(state.messages);
    run(kept, { id: uid(), role: 'user', content, status: 'sent' });
    return true;
  }, [state.messages, run]);

  /** Send the failed message again, discarding any partial answer to it. */
  const retry = useCallback(() => {
    if (abortRef.current) return;
    const { kept, failedText } = withoutFailedTail(state.messages);
    if (failedText == null) return;
    run(kept, { id: uid(), role: 'user', content: failedText, status: 'sent' });
  }, [state.messages, run]);

  /** Take the failed message back into the composer. Returns its text. */
  const takeBack = useCallback((): string | null => {
    const { kept, failedText } = withoutFailedTail(state.messages);
    if (failedText == null) return null;
    setState({ v: 1, messages: kept, failure: null });
    return failedText;
  }, [state.messages]);

  /** Stop the answer in progress. Keeps what arrived; returns the question if nothing did. */
  const stop = useCallback((): string | null => {
    const ctrl = abortRef.current;
    if (!ctrl) return null;
    ctrl.abort();
    abortRef.current = null;
    const msgs = [...state.messages];
    const last = msgs[msgs.length - 1];
    let restored: string | null = null;
    if (last?.role === 'assistant' && last.status === 'streaming') {
      if (last.content.trim()) {
        msgs[msgs.length - 1] = {
          ...last,
          status: 'done',
          tools: last.tools?.map((t) => (t.state === 'start' ? { ...t, state: 'error' as const } : t)),
        };
      } else {
        msgs.pop();
        restored = msgs.pop()?.content ?? null;
      }
    }
    setState({ v: 1, failure: null, messages: msgs });
    return restored;
  }, [state.messages]);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setState({ v: 1, messages: [], failure: null });
  }, []);

  return { messages: state.messages, failure: state.failure, streaming, send, retry, takeBack, stop, reset };
}
