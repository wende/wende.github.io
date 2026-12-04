import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUp, Check, Maximize2, Minimize2, RotateCcw, Send, Square, X } from 'lucide-react';
import { useBoringMode } from '../boringMode';
import { MAX_MESSAGE_CHARS } from '../chat/api';
import { Markdown } from '../chat/markdown';
import { ChatFailure, ChatMessage, ToolCall, useChat } from '../chat/useChat';

const GREETING = `Hi. I'm **Wende** — or rather, my *digital simulacrum*.

Feel free to chat with me. I'll try to reply better than the real person.`;

const SUGGESTIONS = [
  'What are you working on now?',
  'Tell me about Elchemy',
  'Are you open to new work?',
  'Leave a note for the real you',
  'Opowiedz o sobie po polsku',
];

const MOBILE_QUERY = '(max-width: 639px)';
const COUNTER_FROM = MAX_MESSAGE_CHARS - 400;

function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatches(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return matches;
}

/** Visible viewport height, so the phone sheet shrinks above the keyboard. */
function useVisualViewportHeight(active: boolean) {
  const [h, setH] = useState<number | null>(null);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!active || !vv) return;
    const on = () => setH(vv.height);
    on();
    vv.addEventListener('resize', on);
    return () => vv.removeEventListener('resize', on);
  }, [active]);
  return active ? h : null;
}

const MessageIcon: React.FC<{ className?: string; style?: React.CSSProperties }> = ({ className, style }) => (
  <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </svg>
);

const Speaker: React.FC<{ who: 'you' | 'me'; note?: string }> = ({ who, note }) => (
  <div className={`chat-mono flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-gray-400 mb-2 ${who === 'you' ? 'justify-end' : ''}`}>
    {who === 'me' && <span className="w-1.5 h-1.5 bg-ink" />}
    <span>{who === 'me' ? 'Wende' : 'You'}</span>
    {note && <span className="text-gray-500">· {note}</span>}
  </div>
);

const TOOL_COPY: Record<string, { label: string } & Record<ToolCall['state'], React.ReactNode>> = {
  save_question: {
    label: 'Note to the real me',
    start: 'Sending it to my phone…',
    ok: 'Delivered. The real me will see it.',
    error: <>Didn't go through. Ask me to try again, or email <a className="chat-link" href="mailto:wende@hey.com">wende@hey.com</a>.</>,
  },
};

const ToolStatus: React.FC<{ tool: ToolCall }> = ({ tool }) => {
  const copy = TOOL_COPY[tool.name] ?? {
    label: tool.name.replace(/_/g, ' '),
    start: 'Working on it…',
    ok: 'Done.',
    error: "That didn't work.",
  };
  const badge = { start: 'sending', ok: 'sent', error: 'failed' }[tool.state];
  return (
    <div
      aria-live="polite"
      className={`chat-tool relative my-4 flex items-center gap-3 overflow-hidden border bg-white py-2.5 pl-2.5 pr-3 ${
        tool.state === 'error' ? 'border-gray-300 border-dashed' : 'border-gray-200'
      }`}
    >
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center ${
          tool.state === 'ok' ? 'bg-ink text-white' : tool.state === 'error' ? 'border border-gray-300 text-gray-500' : 'bg-off-white text-ink'
        }`}
      >
        {tool.state === 'start' && <Send size={14} strokeWidth={2.25} className="chat-tool-send" />}
        {tool.state === 'ok' && <Check size={15} strokeWidth={2.75} />}
        {tool.state === 'error' && <X size={15} strokeWidth={2.5} />}
      </span>
      <div className="min-w-0 flex-1">
        <div className="chat-mono flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.18em] text-gray-400">
          <span className="truncate">{copy.label}</span>
          <span className={tool.state === 'ok' ? 'text-ink' : ''}>{badge}</span>
        </div>
        <p className="mt-0.5 text-[13px] leading-snug text-ink">{copy[tool.state]}</p>
      </div>
      {tool.state === 'start' && <span className="chat-tool-progress" />}
    </div>
  );
};

const Thinking = () => (
  <div className="chat-thinking flex gap-1.5 py-2" aria-label="Writing an answer">
    <span /><span /><span />
  </div>
);

const Turn: React.FC<{ m: ChatMessage; failure: ChatFailure | null }> = ({ m, failure }) => {
  if (m.role === 'user') {
    const undelivered = m.status === 'failed' && failure?.kind !== 'stream';
    return (
      <div className="flex flex-col items-end">
        <Speaker who="you" note={undelivered ? 'not sent' : undefined} />
        <div
          className={`max-w-[88%] bg-off-white px-4 py-2.5 text-[15px] leading-relaxed text-charcoal whitespace-pre-wrap break-words ${
            undelivered ? 'opacity-60' : ''
          }`}
        >
          {m.content}
        </div>
      </div>
    );
  }
  const streaming = m.status === 'streaming';
  // Split the answer at each tool call so its status sits where it happened.
  const tools = [...(m.tools ?? [])].sort((a, b) => (a.at ?? 0) - (b.at ?? 0));
  const parts: React.ReactNode[] = [];
  let from = 0;
  tools.forEach((t, i) => {
    const at = Math.min(t.at ?? 0, m.content.length);
    const text = m.content.slice(from, at);
    if (text.trim()) parts.push(<Markdown key={`t${i}`} text={text} />);
    parts.push(<ToolStatus key={`tool${i}`} tool={t} />);
    from = at;
  });
  const tail = m.content.slice(from);
  const waiting = streaming && !tail.trim() && !tools.some((t) => t.state === 'start');
  return (
    <div>
      <Speaker who="me" note={m.status === 'failed' ? 'cut off' : undefined} />
      <div className={m.status === 'failed' ? 'opacity-70' : ''}>
        {parts}
        {tail.trim() && <Markdown text={tail} streaming={streaming} />}
      </div>
      {waiting && <Thinking />}
    </div>
  );
};

function failureCopy(f: ChatFailure, secondsLeft: number): { title: string; body: React.ReactNode } {
  switch (f.kind) {
    case 'rate_limited':
      return {
        title: 'One moment.',
        body: secondsLeft > 0
          ? <>I've had a lot of questions in a short time. You can try again in <span className="chat-mono">{secondsLeft}s</span>.</>
          : <>I've had a lot of questions in a short time. It should be fine to try again now.</>,
      };
    case 'unavailable':
      return {
        title: "I'm offline for a moment.",
        body: <>The part of me that answers can't be reached right now. Your message is kept here — try again in a minute, or write to the real me at <a className="chat-link" href="mailto:wende@hey.com">wende@hey.com</a>.</>,
      };
    case 'bad_request':
      return f.code === 'message_too_long'
        ? { title: 'That one is a bit long.', body: <>Messages can be up to {MAX_MESSAGE_CHARS.toLocaleString('en')} characters. Edit it down and send it again.</> }
        : { title: "I couldn't take that message.", body: <>{f.message || 'Something about it was rejected.'} Edit it and send it again.</> };
    case 'stream':
      return { title: 'I lost my train of thought.', body: <>The answer stopped partway. Ask again and I'll start over.</> };
    default:
      return { title: "Couldn't reach me.", body: <>The connection seems to have dropped. Check you're online and try again.</> };
  }
}

const FailureNotice: React.FC<{ failure: ChatFailure; onRetry: () => void; onEdit: () => void }> = ({ failure, onRetry, onEdit }) => {
  const [now, setNow] = useState(Date.now());
  const secondsLeft = failure.retryAt ? Math.max(0, Math.ceil((failure.retryAt - now) / 1000)) : 0;
  useEffect(() => {
    if (!secondsLeft) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [secondsLeft > 0]);
  const { title, body } = failureCopy(failure, secondsLeft);
  const editFirst = failure.kind === 'bad_request';
  return (
    <div role="status" className="border border-gray-200 bg-off-white/60 px-4 py-3.5">
      <p className="text-sm font-semibold text-charcoal">{title}</p>
      <p className="mt-1 text-sm leading-relaxed text-gray-600">{body}</p>
      <div className="mt-3 flex items-center gap-4">
        {!editFirst && (
          <button
            type="button"
            onClick={onRetry}
            disabled={secondsLeft > 0}
            className="chat-mono inline-flex items-center gap-2 bg-ink px-3 py-2 text-[11px] uppercase tracking-[0.15em] text-white transition-colors hover:bg-charcoal disabled:cursor-not-allowed disabled:bg-gray-300"
          >
            <RotateCcw size={12} strokeWidth={2.5} />
            {secondsLeft > 0 ? `Wait ${secondsLeft}s` : 'Try again'}
          </button>
        )}
        <button
          type="button"
          onClick={onEdit}
          className={
            editFirst
              ? 'chat-mono bg-ink px-3 py-2 text-[11px] uppercase tracking-[0.15em] text-white hover:bg-charcoal'
              : 'chat-mono text-[11px] uppercase tracking-[0.15em] text-gray-500 underline-offset-4 hover:text-ink hover:underline'
          }
        >
          Edit message
        </button>
      </div>
    </div>
  );
};

const IconButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }> = ({ label, children, className = '', ...rest }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    className={`flex h-8 w-8 items-center justify-center text-gray-400 transition-colors hover:bg-off-white hover:text-ink ${className}`}
    {...rest}
  >
    {children}
  </button>
);

export const AskAboutMe: React.FC = () => {
  const { boring } = useBoringMode();
  const reduceMotion = useReducedMotion();
  const calm = boring || !!reduceMotion;
  const isMobile = useMediaQuery(MOBILE_QUERY);
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [draft, setDraft] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const chat = useChat();
  const { messages, failure, streaming } = chat;

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const stickToBottom = useRef(true);
  const vvh = useVisualViewportHeight(open && isMobile);

  const toggle = useCallback(() => {
    setOpen((o) => {
      if (!o) window.dispatchEvent(new CustomEvent('chat-opened'));
      return !o;
    });
  }, []);

  // Escape closes; on phones the page behind the sheet shouldn't scroll.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    if (isMobile) document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, isMobile]);

  useEffect(() => {
    if (open && !isMobile) requestAnimationFrame(() => inputRef.current?.focus());
  }, [open, isMobile]);

  // Follow the answer as it streams, unless the reader has scrolled up.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight;
  }, [messages, failure, open, expanded]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (el) stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
  };

  // Grow the composer with its content, up to a few lines.
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`;
  }, [draft, open]);

  useEffect(() => {
    if (!confirmReset) return;
    const t = setTimeout(() => setConfirmReset(false), 3000);
    return () => clearTimeout(t);
  }, [confirmReset]);

  const submit = (text = draft) => {
    stickToBottom.current = true;
    if (chat.send(text)) setDraft('');
  };

  const onStop = () => {
    const restored = chat.stop();
    if (restored && !draft) setDraft(restored);
  };

  const onEdit = () => {
    const text = chat.takeBack();
    if (text != null) {
      setDraft(text);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  };

  const onReset = () => {
    if (!confirmReset) { setConfirmReset(true); return; }
    chat.reset();
    setConfirmReset(false);
    setDraft('');
    inputRef.current?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // On touch keyboards Return makes a new line; the send button sends.
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && !isMobile) {
      e.preventDefault();
      if (!streaming) submit();
    }
  };

  const over = draft.length > MAX_MESSAGE_CHARS;
  const canSend = !!draft.trim() && !over && !streaming;
  const empty = messages.length === 0;

  const panelStyle: React.CSSProperties = isMobile
    ? { height: vvh ? vvh - 8 : 'calc(100dvh - 8px)' }
    : {};
  const panelClass = isMobile
    ? 'fixed inset-x-0 top-2 z-[2147483647] flex flex-col bg-white shadow-[0_-12px_40px_-12px_rgba(26,26,26,0.35)]'
    : `fixed right-8 bottom-[104px] z-[2147483646] flex flex-col bg-white border border-gray-200 shadow-[0_30px_70px_-25px_rgba(26,26,26,0.4)] transition-[width,height] duration-300 ease-out ${
        expanded
          ? 'w-[min(720px,calc(100vw-64px))] h-[calc(100dvh-104px-24px)]'
          : 'w-[400px] h-[min(620px,calc(100dvh-104px-24px))]'
      }`;

  const motionProps = calm
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.12 } }
    : isMobile
      ? { initial: { y: '100%' }, animate: { y: 0 }, exit: { y: '100%' }, transition: { type: 'spring' as const, damping: 32, stiffness: 320 } }
      : {
          initial: { opacity: 0, y: 16, scale: 0.98 },
          animate: { opacity: 1, y: 0, scale: 1 },
          exit: { opacity: 0, y: 12, scale: 0.98 },
          transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] as const },
        };

  return (
    <div className="chat-root">
      {/* Launcher. Hero's hand-drawn arrow aims at its centre (bottom-8 right-8, 56px). */}
      <button
        type="button"
        onClick={toggle}
        className={`group fixed bottom-8 right-8 z-[2147483647] ${open && isMobile ? 'hidden' : 'flex'} h-14 w-14 items-center justify-center bg-ink text-white shadow-[0_10px_30px_-10px_rgba(26,26,26,0.6)] transition-colors hover:bg-charcoal`}
        aria-label={open ? 'Close chat' : 'Ask about me'}
        aria-expanded={open}
      >
        <MessageIcon
          className="absolute h-5 w-5 transition-all duration-300"
          style={{ transform: open ? 'rotate(90deg) scale(0)' : 'none', opacity: open ? 0 : 1 }}
        />
        <X
          size={22}
          strokeLinecap="square"
          className="absolute transition-all duration-300"
          style={{ transform: open ? 'none' : 'rotate(-90deg) scale(0)', opacity: open ? 1 : 0 }}
        />
        {!open && (
          <span className="chat-mono pointer-events-none absolute right-full mr-3 whitespace-nowrap bg-charcoal px-3 py-1.5 text-[10px] uppercase tracking-[0.2em] text-white opacity-0 transition-opacity group-hover:opacity-100">
            Ask about me
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && isMobile && (
          <motion.div
            key="backdrop"
            className="fixed inset-0 z-[2147483646] bg-charcoal/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          />
        )}
        {open && (
          <motion.section
            key="panel"
            role="dialog"
            aria-label="Ask about me"
            className={panelClass}
            style={panelStyle}
            {...motionProps}
          >
            {/* Header */}
            <header className="flex items-center justify-between gap-3 border-b border-gray-100 py-3 pl-5 pr-3">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-charcoal">Ask about me</p>
                <p className="chat-mono mt-0.5 truncate text-[10px] text-gray-400">
                  an AI that answers as me · can be wrong
                </p>
              </div>
              <div className="flex shrink-0 items-center">
                {!empty && (
                  <button
                    type="button"
                    onClick={onReset}
                    className={`chat-mono flex h-8 items-center gap-1.5 px-2 text-[10px] uppercase tracking-[0.15em] transition-colors ${
                      confirmReset ? 'bg-ink text-white' : 'text-gray-400 hover:bg-off-white hover:text-ink'
                    }`}
                    aria-label="Start over"
                    title="Start over"
                  >
                    <RotateCcw size={13} strokeWidth={2.25} />
                    {confirmReset ? 'Clear chat?' : null}
                  </button>
                )}
                {!isMobile && (
                  <IconButton label={expanded ? 'Make smaller' : 'Make larger'} onClick={() => setExpanded((x) => !x)}>
                    {expanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
                  </IconButton>
                )}
                {isMobile && (
                  <IconButton label="Close chat" onClick={() => setOpen(false)}>
                    <X size={18} />
                  </IconButton>
                )}
              </div>
            </header>

            {/* Transcript */}
            <div ref={scrollRef} onScroll={onScroll} className="chat-scroll min-h-0 flex-1 overflow-y-auto px-5 py-6">
              <div className={`mx-auto space-y-7 ${expanded && !isMobile ? 'max-w-[600px]' : ''}`}>
                <div>
                  <Speaker who="me" />
                  <Markdown text={GREETING} />
                </div>

                {empty && (
                  <div>
                    <p className="chat-mono mb-3 text-[10px] uppercase tracking-[0.2em] text-gray-400">Try asking</p>
                    <div className="flex flex-wrap gap-2">
                      {SUGGESTIONS.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => submit(s)}
                          className="border border-gray-200 bg-white px-3 py-1.5 text-left text-[13px] text-gray-600 transition-colors hover:border-ink hover:text-ink"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {messages.map((m) => <Turn key={m.id} m={m} failure={failure} />)}

                {failure && <FailureNotice failure={failure} onRetry={chat.retry} onEdit={onEdit} />}
              </div>
            </div>

            {/* Composer */}
            <form
              className="border-t border-gray-100 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3"
              onSubmit={(e) => { e.preventDefault(); submit(); }}
            >
              <div className={`flex items-end gap-2 border bg-white pl-3.5 transition-colors focus-within:border-ink ${over ? 'border-charcoal' : 'border-gray-200'}`}>
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={onKeyDown}
                  placeholder="Ask about my work, projects, anything…"
                  aria-label="Your message"
                  className="max-h-36 min-h-[44px] flex-1 resize-none bg-transparent py-[11px] text-[16px] sm:text-[15px] leading-[22px] text-charcoal outline-none placeholder:text-gray-400"
                />
                {streaming ? (
                  <button
                    type="button"
                    onClick={onStop}
                    aria-label="Stop the answer"
                    title="Stop"
                    className="m-1 flex h-9 w-9 shrink-0 items-center justify-center bg-off-white text-ink transition-colors hover:bg-muted"
                  >
                    <Square size={12} fill="currentColor" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!canSend}
                    aria-label="Send"
                    className="m-1 flex h-9 w-9 shrink-0 items-center justify-center bg-ink text-white transition-colors hover:bg-charcoal disabled:bg-muted disabled:text-white"
                  >
                    <ArrowUp size={17} strokeWidth={2.5} />
                  </button>
                )}
              </div>
              {draft.length > COUNTER_FROM && (
                <p className={`chat-mono mt-1.5 text-right text-[10px] ${over ? 'font-bold text-charcoal' : 'text-gray-400'}`}>
                  {draft.length.toLocaleString('en')} / {MAX_MESSAGE_CHARS.toLocaleString('en')}
                </p>
              )}
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
};
