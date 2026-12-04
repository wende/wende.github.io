// Dev-only stand-in for the wendebot Worker. Speaks the same wire format
// (SSE over a real Response) so the whole client path is exercised.
//
// Magic words in the visitor's message, for trying out the UI states:
//   "rate"  → 429 rate_limited (Retry-After: 20)
//   "down"  → 503 unavailable
//   "long"  → 400 (as if the message were too long)
//   "break" → stream starts, then ends with an `error` event
//   "note"  → the bot calls save_question (tool start → ok)
//   "note" + "fail" → save_question ends in error

const ANSWERS = {
  work: `Right now I'm mostly building **AI agent infrastructure** — the plumbing that lets agents find each other, talk, and hand work around. Before that, years of *Elixir and distributed systems*:

- water telemetry running in 20+ countries
- telecom platforms
- real-time multimedia tooling

On the side I keep shipping open source, most recently [Cicada](https://github.com/wende/cicada), a code-intelligence MCP server built on \`tree-sitter\`.`,
  elchemy: `**Elchemy** was my attempt to bring Elm's type system to the Erlang VM. You write something like this:

\`\`\`elm
add : Int -> Int -> Int
add a b =
    a + b
\`\`\`

…and it compiles to plain Elixir. It got past *1,000 stars*, which for a language whose audience is "people who like both Elm and OTP" felt like a lot.`,
  hire: `Possibly — it depends on the problem. I'm happiest where **distributed systems meet something new**: agent orchestration, real-time pipelines, anything with OTP underneath.

The fastest way to find out is to write to the real me at [wende@hey.com](mailto:wende@hey.com). Or tell me here what you're working on and I'll pass it along.`,
  note: `Done. The real me reads these notes, usually within a day. If you want a reply, it helps to include an email address.`,
  polish: `Jasne, mogę po polsku. Mieszkam w **Krakowie**, od 13 lat zajmuję się systemami rozproszonymi i Elixirem, a ostatnio głównie *infrastrukturą dla agentów AI*.

O co chcesz zapytać?`,
  fallback: `Good question. The short version: I'm an Elixir and distributed-systems engineer from Kraków, **13 years** in, currently focused on infrastructure for AI agents.

Ask me about a project — *Elchemy*, *Cicada*, *MobileClaw* — or about how I like to work.`,
  broken: `Let me tell you about the time I deployed to twenty countries on a Friday. It started, as these things do, with a`,
};

function pick(text: string): keyof typeof ANSWERS {
  const t = text.toLowerCase();
  if (/[ąćęłńóśźż]|\b(cześć|czesc|jak|jest|czym|się|sie)\b/.test(t)) return 'polish';
  if (t.includes('break')) return 'broken';
  if (t.includes('note') || t.includes('tell him') || t.includes('message')) return 'note';
  if (t.includes('elchemy') || t.includes('language')) return 'elchemy';
  if (t.includes('hire') || t.includes('open to') || t.includes('available')) return 'hire';
  if (t.includes('work') || t.includes('doing') || t.includes('now')) return 'work';
  return 'fallback';
}

const sleep = (ms: number, signal?: AbortSignal | null) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => { clearTimeout(t); reject(new DOMException('Aborted', 'AbortError')); });
  });

const json = (status: number, code: string, message: string, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify({ error: { code, message } }), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });

/** Pace for the canned stream; tests set it to 0. */
export const mockTiming = { firstTokenMs: 2400, tokenMs: 70 };

export const mockFetch: typeof fetch = async (_input, init) => {
  const signal = init?.signal;
  const { messages } = JSON.parse(String(init?.body ?? '{}')) as { messages: { role: string; content: string }[] };
  const last = messages[messages.length - 1]?.content ?? '';
  const t = last.toLowerCase();

  await sleep(mockTiming.firstTokenMs / 2, signal);
  if (t.includes('rate')) return json(429, 'rate_limited', 'Too many messages', { 'Retry-After': '20' });
  if (t.includes('down')) return json(503, 'unavailable', 'Model unavailable');
  if (t.includes('long')) return json(400, 'message_too_long', 'Message is longer than 2000 characters');

  const kind = pick(last);
  const failNote = t.includes('fail');
  const text = ANSWERS[kind];
  const enc = new TextEncoder();
  const send = (c: ReadableStreamDefaultController, name: string, data: unknown) =>
    c.enqueue(enc.encode(`event: ${name}\ndata: ${JSON.stringify(data)}\n\n`));

  const body = new ReadableStream({
    async start(c) {
      try {
        await sleep(mockTiming.firstTokenMs / 2, signal);
        // Like the Worker: a short lead-in, the tool call, then text that
        // resumes after a blank line.
        const lead = kind === 'note' ? 'Sure, I can pass that on.' : '';
        for (const chunk of lead.match(/\s*\S+(\s+\S+){0,2}/g) ?? []) {
          send(c, 'delta', { text: chunk });
          await sleep(mockTiming.tokenMs * 3, signal);
        }
        if (kind === 'note') {
          send(c, 'tool', { name: 'save_question', state: 'start' });
          await sleep(mockTiming.firstTokenMs * 1.5, signal);
          send(c, 'tool', { name: 'save_question', state: failNote ? 'error' : 'ok' });
        }
        // Stream in bursts of a few words, the way the model does.
        const after = failNote ? "That didn't reach me, sorry. Try once more in a moment, or write to [wende@hey.com](mailto:wende@hey.com)." : text;
        const chunks = (kind === 'note' ? '\n\n' + after : text).match(/\s*\S+(\s+\S+){0,2}/g) ?? [];
        for (const chunk of chunks) {
          send(c, 'delta', { text: chunk });
          await sleep(mockTiming.tokenMs * (0.5 + Math.random()), signal);
        }
        if (kind === 'broken') send(c, 'error', { code: 'upstream_error', message: 'The model stopped responding' });
        else send(c, 'done', {});
        c.close();
      } catch {
        try { c.close(); } catch { /* already closed */ }
      }
    },
  });
  return new Response(body, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
};
