import { beforeAll, describe, expect, it } from 'vitest';
import { ChatError, ChatEvent, WireMessage, createSSEParser, streamChat as realStreamChat, toWire } from './api';

const streamChat = (m: WireMessage[], on: (ev: ChatEvent) => void) => realStreamChat(m, on, undefined, mockFetch);
import { mockFetch, mockTiming } from './mock';
import { parseBlocks, repairPartialInline } from './markdown';
import { ChatMessage, toHistory } from './useChat';

describe('SSE parser', () => {
  it('parses events split across arbitrary chunks', () => {
    const wire =
      'event: delta\ndata: {"text":"Hel"}\n\n' +
      'event: tool\ndata: {"name":"save_question","state":"start"}\n\n' +
      'event: delta\ndata: {"text":"lo"}\n\n' +
      ': keep-alive\n\n' +
      'event: done\ndata: {}\n\n';
    const parse = createSSEParser();
    const events: ChatEvent[] = [];
    for (let i = 0; i < wire.length; i += 7) events.push(...parse(wire.slice(i, i + 7)));
    expect(events).toEqual([
      { type: 'delta', text: 'Hel' },
      { type: 'tool', name: 'save_question', state: 'start' },
      { type: 'delta', text: 'lo' },
      { type: 'done' },
    ]);
  });

  it('handles CRLF and error events', () => {
    const parse = createSSEParser();
    expect(parse('event: error\r\ndata: {"code":"x","message":"boom"}\r\n\r\n')).toEqual([
      { type: 'error', code: 'x', message: 'boom' },
    ]);
  });
});

describe('toWire', () => {
  it('keeps the last 40 messages and starts on a user turn', () => {
    const msgs = Array.from({ length: 45 }, (_, i) => ({
      role: (i % 2 ? 'assistant' : 'user') as 'user' | 'assistant',
      content: String(i),
    }));
    const out = toWire(msgs);
    expect(out.length).toBeLessThanOrEqual(40);
    expect(out[0].role).toBe('user');
    expect(out[out.length - 1].content).toBe('44');
  });
});

describe('toHistory', () => {
  it('drops partial and empty answers', () => {
    const m = (role: 'user' | 'assistant', content: string, status: ChatMessage['status']): ChatMessage =>
      ({ id: content, role, content, status });
    expect(toHistory([
      m('user', 'a', 'sent'),
      m('assistant', 'b', 'done'),
      m('user', 'c', 'sent'),
      m('assistant', 'partial', 'failed'),
    ])).toEqual([
      { role: 'user', content: 'a' },
      { role: 'assistant', content: 'b' },
      { role: 'user', content: 'c' },
    ]);
  });
});

describe('streamChat against the mock', () => {
  beforeAll(() => { mockTiming.firstTokenMs = 0; mockTiming.tokenMs = 0; });

  it('streams a complete answer', async () => {
    let text = '';
    await streamChat([{ role: 'user', content: 'What are you working on now?' }], (ev) => {
      if (ev.type === 'delta') text += ev.text;
    });
    expect(text).toContain('AI agent infrastructure');
  });

  it('reports tool calls', async () => {
    const tools: string[] = [];
    await streamChat([{ role: 'user', content: 'Leave a note please' }], (ev) => {
      if (ev.type === 'tool') tools.push(ev.state);
    });
    expect(tools).toEqual(['start', 'ok']);
  });

  it('reports a failed tool call and keeps the text after it', async () => {
    const tools: string[] = [];
    let text = '';
    await streamChat([{ role: 'user', content: 'Leave a note — make it fail' }], (ev) => {
      if (ev.type === 'tool') tools.push(ev.state);
      if (ev.type === 'delta') text += ev.text;
    });
    expect(tools).toEqual(['start', 'error']);
    expect(text).toMatch(/^Sure, I can pass that on\.\n\n/);
  });

  it('maps 429 to rate_limited with Retry-After', async () => {
    const err = await streamChat([{ role: 'user', content: 'rate' }], () => {}).catch((e) => e);
    expect(err).toBeInstanceOf(ChatError);
    expect(err.kind).toBe('rate_limited');
    expect(err.retryAfter).toBe(20);
  });

  it('maps 503 and 400', async () => {
    expect((await streamChat([{ role: 'user', content: 'down' }], () => {}).catch((e) => e)).kind).toBe('unavailable');
    const bad = await streamChat([{ role: 'user', content: 'long' }], () => {}).catch((e) => e);
    expect(bad.kind).toBe('bad_request');
    expect(bad.code).toBe('message_too_long');
  });

  it('keeps text that arrived before a stream error', async () => {
    let text = '';
    const err = await streamChat([{ role: 'user', content: 'break' }], (ev) => {
      if (ev.type === 'delta') text += ev.text;
    }).catch((e) => e);
    expect(err.kind).toBe('stream');
    expect(text.length).toBeGreaterThan(10);
  });
});

describe('markdown', () => {
  it('parses lists, code and paragraphs', () => {
    const blocks = parseBlocks('Hi **there**\n\n- one\n- two\n\n```elm\nx = 1\n```\n\n1. a\n2. b');
    expect(blocks.map((b) => b.type)).toEqual(['p', 'ul', 'code', 'ol']);
  });

  it('treats an unclosed fence as an open code block', () => {
    const [b] = parseBlocks('```js\nconst a');
    expect(b).toMatchObject({ type: 'code', open: true, text: 'const a' });
  });

  it.each([
    ['I am **bol', 'I am **bol**'],
    ['I am **bold*', 'I am **bold**'],
    ['I am *ital', 'I am *ital*'],
    ['run `mix te', 'run `mix te`'],
    ['see [Cicada](https://git', 'see Cicada'],
    ['see [Cica', 'see Cica'],
    ['trailing **', 'trailing '],
    ['done **bold** and *it*', 'done **bold** and *it*'],
  ])('repairs %j while streaming', (input, out) => {
    expect(repairPartialInline(input)).toBe(out);
  });
});
