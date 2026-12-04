import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, RotateCcw, Send, Square, X } from 'lucide-react';
import { MAX_MESSAGE_CHARS } from '../chat/api';
import { Markdown } from '../chat/markdown';
import { ChatFailure, ChatMessage, ToolCall, useChat } from '../chat/useChat';

const GREETING_FULL = `Hi. I'm **Wende**, or rather, my *digital simulacrum*.

Ask me anything about my work, projects, or leave a note for the real me.`;

// Tokenize greeting into atomic markdown-safe words/breaks so it speaks in smoothly.
const GREETING_CHUNKS: string[] = [
  'Hi.',
  " I'm",
  ' **Wende**,',
  ' or',
  ' rather,',
  ' my',
  ' *digital*',
  ' *simulacrum*.',
  '\n\nAsk',
  ' me',
  ' anything',
  ' about',
  ' my',
  ' work,',
  ' projects,',
  ' or',
  ' leave',
  ' a',
  ' note',
  ' for',
  ' the',
  ' real',
  ' me.',
];

const SUGGESTIONS = [
  'What are you working on now?',
  'Tell me about Elchemy',
  'Are you open to new work?',
  'Leave a note for the real you',
  'Opowiedz o sobie po polsku',
];

const MOBILE_QUERY = '(max-width: 639px)';
const COUNTER_FROM = MAX_MESSAGE_CHARS - 400;

export function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(query).matches : false
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatches(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return matches;
}

const TOOL_COPY: Record<string, { label: string } & Record<ToolCall['state'], React.ReactNode>> = {
  save_question: {
    label: 'Note to the real me',
    start: 'Sending it to my phone…',
    ok: 'Delivered. The real me will see it.',
    error: (
      <>
        Didn’t go through. Ask me to try again, or email{' '}
        <a className="minimal-link font-semibold text-black" href="mailto:wende@hey.com">
          wende@hey.com
        </a>
        .
      </>
    ),
  },
};

const ToolStatus: React.FC<{ tool: ToolCall }> = ({ tool }) => {
  const copy = TOOL_COPY[tool.name] ?? {
    label: tool.name.replace(/_/g, ' '),
    start: 'Working on it…',
    ok: 'Done.',
    error: 'That didn’t work.',
  };
  const badge = { start: 'Sending', ok: 'Sent', error: 'Failed' }[tool.state];

  return (
    <motion.div
      aria-live="polite"
      initial={{ opacity: 0, y: 6, filter: 'blur(3px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className={`relative my-4 flex items-center gap-3 overflow-hidden rounded-xl border bg-white px-3.5 py-2.5 ${
        tool.state === 'error' ? 'border-dashed border-[#D0D0D0]' : 'border-[#E6E6E6]'
      }`}
    >
      <span
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
          tool.state === 'ok'
            ? 'bg-[#0A0A0A] text-white'
            : tool.state === 'error'
              ? 'border border-[#D0D0D0] bg-canvas text-ink-secondary'
              : 'border border-[#E6E6E6] bg-canvas text-[#0A0A0A]'
        }`}
      >
        {tool.state === 'start' && <Send size={12.5} strokeWidth={2} className="chat-tool-send" />}
        {tool.state === 'ok' && <Check size={13.5} strokeWidth={2.5} />}
        {tool.state === 'error' && <X size={13.5} strokeWidth={2.2} />}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2 text-[12px]">
          <span className="truncate font-medium text-ink-secondary">{copy.label}</span>
          <span
            className={`shrink-0 tabular-nums ${
              tool.state === 'ok' ? 'font-semibold text-[#0A0A0A]' : 'text-ink-tertiary'
            }`}
          >
            {badge}
          </span>
        </div>
        <p className="mt-0.5 text-[14px] font-medium leading-snug text-[#0A0A0A]">
          {copy[tool.state]}
        </p>
      </div>

      {tool.state === 'start' && <span className="chat-tool-progress" />}
    </motion.div>
  );
};

const Thinking = () => (
  <motion.div
    key="thinking"
    initial={{ opacity: 0, filter: 'blur(3px)' }}
    animate={{ opacity: 1, filter: 'blur(0px)' }}
    exit={{ opacity: 0, filter: 'blur(3px)' }}
    transition={{ duration: 0.22 }}
    className="chat-thinking flex items-center gap-2 py-2.5"
    aria-label="Writing an answer"
  >
    <span />
    <span />
    <span />
  </motion.div>
);

const Turn: React.FC<{
  m: ChatMessage;
  failure: ChatFailure | null;
  animate: boolean;
}> = ({ m, failure, animate }) => {
  const reduceMotion = useReducedMotion();

  if (m.role === 'user') {
    const undelivered = m.status === 'failed' && failure?.kind !== 'stream';
    return (
      <motion.div
        initial={
          animate && !reduceMotion
            ? { opacity: 0, y: 6, filter: 'blur(4px)' }
            : false
        }
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="border-t border-hairline/90 pt-6"
      >
        <p
          className={`text-[15px] leading-relaxed text-ink-secondary whitespace-pre-wrap break-words ${
            undelivered ? 'opacity-55' : ''
          }`}
        >
          <span className="mr-2 font-[450] text-ink-tertiary">You</span>
          <span>{m.content}</span>
          {undelivered && <span className="ml-2 text-[12.5px] text-ink-tertiary">· not sent</span>}
        </p>
      </motion.div>
    );
  }

  const streaming = m.status === 'streaming';
  const wordFade = animate && !reduceMotion;
  // Split the answer at each tool call so its status sits where it happened.
  const tools = [...(m.tools ?? [])].sort((a, b) => (a.at ?? 0) - (b.at ?? 0));
  const parts: React.ReactNode[] = [];
  let from = 0;
  tools.forEach((t, i) => {
    const at = Math.min(t.at ?? 0, m.content.length);
    const text = m.content.slice(from, at);
    if (text.trim()) parts.push(<Markdown key={`t${i}`} text={text} animate={wordFade} />);
    parts.push(<ToolStatus key={`tool${i}`} tool={t} />);
    from = at;
  });
  const tail = m.content.slice(from);
  const waiting = streaming && !tail.trim() && !tools.some((t) => t.state === 'start');

  return (
    <div className={m.status === 'failed' ? 'opacity-65' : ''}>
      {m.status === 'failed' && (
        <p className="mb-1.5 text-[12.5px] font-medium text-ink-tertiary">Cut off</p>
      )}
      <div>
        {parts}
        {tail.trim() && <Markdown text={tail} streaming={streaming} animate={wordFade} />}
      </div>
      <AnimatePresence>{waiting && <Thinking />}</AnimatePresence>
    </div>
  );
};

function failureCopy(f: ChatFailure, secondsLeft: number): { title: string; body: React.ReactNode } {
  switch (f.kind) {
    case 'rate_limited':
      return {
        title: 'One moment.',
        body:
          secondsLeft > 0 ? (
            <>
              I’ve had a lot of questions in a short time. Try again in{' '}
              <span className="tabular-nums font-semibold text-[#0A0A0A]">{secondsLeft}s</span>.
            </>
          ) : (
            <>I’ve had a lot of questions in a short time. It should be fine to try again now.</>
          ),
      };
    case 'unavailable':
      return {
        title: 'I’m offline for a moment.',
        body: (
          <>
            The part of me that answers can’t be reached right now. Your message is kept here. Try
            again in a minute, or write to the real me at{' '}
            <a className="minimal-link font-semibold text-black" href="mailto:wende@hey.com">
              wende@hey.com
            </a>
            .
          </>
        ),
      };
    case 'bad_request':
      return f.code === 'message_too_long'
        ? {
            title: 'That one is a bit long.',
            body: (
              <>
                Messages can be up to {MAX_MESSAGE_CHARS.toLocaleString('en')} characters. Edit it
                down and send it again.
              </>
            ),
          }
        : {
            title: 'I couldn’t take that message.',
            body: (
              <>
                {f.message || 'Something about it was rejected.'} Edit it and send it again.
              </>
            ),
          };
    case 'stream':
      return {
        title: 'I lost my train of thought.',
        body: <>The answer stopped partway. Ask again and I’ll start over.</>,
      };
    default:
      return {
        title: 'Couldn’t reach me.',
        body: <>The connection seems to have dropped. Check you’re online and try again.</>,
      };
  }
}

const FailureNotice: React.FC<{
  failure: ChatFailure;
  onRetry: () => void;
  onEdit: () => void;
}> = ({ failure, onRetry, onEdit }) => {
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
    <motion.div
      role="status"
      initial={{ opacity: 0, y: 6, filter: 'blur(4px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-xl border border-[#E6E6E6] bg-white px-4 py-3.5"
    >
      <p className="text-[15px] font-bold tracking-[-0.015em] text-[#0A0A0A]">{title}</p>
      <p className="mt-1 text-[14px] leading-relaxed text-ink-secondary">{body}</p>
      <div className="mt-3 flex items-center gap-4">
        {!editFirst && (
          <button
            type="button"
            onClick={onRetry}
            disabled={secondsLeft > 0}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0A0A0A] px-3.5 py-1.5 text-[13px] font-medium text-canvas transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:bg-[#D4D4D4]"
          >
            <RotateCcw size={12.5} strokeWidth={2} />
            <span className="tabular-nums">
              {secondsLeft > 0 ? `Wait ${secondsLeft}s` : 'Try again'}
            </span>
          </button>
        )}
        <button
          type="button"
          onClick={onEdit}
          className={
            editFirst
              ? 'cursor-pointer rounded-lg bg-[#0A0A0A] px-3.5 py-1.5 text-[13px] font-medium text-canvas transition-opacity hover:opacity-85'
              : 'minimal-link-muted cursor-pointer text-[13px]'
          }
        >
          Edit message
        </button>
      </div>
    </motion.div>
  );
};

export interface UseAskControllerOptions {
  isAsk: boolean;
  /** The /ask shell's height, locked when /ask opens; see useLockedAskHeight. */
  lockedHeight: React.MutableRefObject<number>;
  onEnterAsk: () => void;
  onExitAsk: () => void;
}

export function useAskController({
  isAsk,
  lockedHeight,
  onEnterAsk,
  onExitAsk,
}: UseAskControllerOptions) {
  const reduceMotion = useReducedMotion();
  const isMobile = useMediaQuery(MOBILE_QUERY);
  const chat = useChat();
  const { messages, failure, streaming } = chat;

  const [draft, setDraft] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const hydratedIdsRef = useRef<Set<string> | null>(null);
  if (hydratedIdsRef.current === null) {
    hydratedIdsRef.current = new Set(messages.map((m) => m.id));
  }

  const hadInitialMessages = hydratedIdsRef.current.size > 0;
  const [greetingCount, setGreetingCount] = useState<number>(() =>
    hadInitialMessages || reduceMotion ? GREETING_CHUNKS.length : 0
  );

  // Start speaking the greeting when entering /ask cleanly with no existing messages.
  const prevIsAskRef = useRef(isAsk);
  useEffect(() => {
    const justEnteredAsk = isAsk && !prevIsAskRef.current;
    prevIsAskRef.current = isAsk;
    if (isAsk) {
      window.dispatchEvent(new CustomEvent('chat-opened'));
    }
    if (justEnteredAsk && messages.length === 0 && !reduceMotion) {
      setGreetingCount(0);
    }
  }, [isAsk, messages.length, reduceMotion]);

  useEffect(() => {
    if (!isAsk || greetingCount >= GREETING_CHUNKS.length) return;
    const isStart = greetingCount === 0;
    const isParagraphBreak = GREETING_CHUNKS[greetingCount]?.startsWith('\n\n');
    const delay = isStart ? 380 : isParagraphBreak ? 170 : 34;
    const timer = window.setTimeout(() => {
      setGreetingCount((c) => Math.min(c + 1, GREETING_CHUNKS.length));
    }, delay);
    return () => window.clearTimeout(timer);
  }, [isAsk, greetingCount]);

  const greetingDone = greetingCount >= GREETING_CHUNKS.length;
  const visibleGreeting =
    messages.length > 0 || reduceMotion
      ? GREETING_FULL
      : GREETING_CHUNKS.slice(0, greetingCount).join('');

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const stickToBottom = useRef(true);

  // If landing directly on /ask on desktop, focus the composer smoothly.
  useEffect(() => {
    if (isAsk && !isMobile && document.activeElement !== inputRef.current) {
      const t = window.setTimeout(() => inputRef.current?.focus(), 180);
      return () => window.clearTimeout(t);
    }
  }, [isAsk, isMobile]);

  const onTranscriptScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 64;
  }, []);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (isAsk && el && messages.length > 0 && stickToBottom.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [isAsk, messages, failure]);

  // Ported from MobileClaw's useKeyboardLayout. The composer on /ask is pinned to
  // the bottom of the window (`position: fixed`), so on iOS it rides up with the
  // window when the keyboard opens and needs no help. Other browsers keep the
  // window full height under the keyboard, so there the composer is lifted by the
  // keyboard's height. When the keyboard opens, jump to the latest message.
  const composerRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!isAsk || !vv) return;
    let wasOpen = false;
    let debounceTimer = 0;

    // Debounced: some keyboards (SwiftKey) resize in steps that overshoot.
    const applyBarPosition = () => {
      const offset = Math.round(window.innerHeight - vv.height);
      const isIOS = /iPad|iPhone/.test(navigator.userAgent);
      const safeOffset = isIOS ? 0 : offset;
      if (composerRef.current) {
        composerRef.current.style.bottom = safeOffset > 0 ? `${safeOffset}px` : '0';
      }
    };

    const onViewportResize = () => {
      const offset = Math.round(lockedHeight.current - vv.height);
      const open = offset > 100;
      if (open && !wasOpen) {
        stickToBottom.current = true;
        bottomRef.current?.scrollIntoView({ behavior: 'instant' as ScrollBehavior });
      }
      wasOpen = open;
      window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(applyBarPosition, 120);
    };

    vv.addEventListener('resize', onViewportResize);
    return () => {
      vv.removeEventListener('resize', onViewportResize);
      window.clearTimeout(debounceTimer);
      if (composerRef.current) composerRef.current.style.bottom = '';
    };
  }, [isAsk, lockedHeight]);

  // The transcript scrolls underneath the pinned composer, so it needs bottom
  // padding as tall as the composer. Publish the composer's height for it.
  useEffect(() => {
    const el = composerRef.current;
    if (!isAsk || !el || typeof ResizeObserver === 'undefined') return;
    const root = document.documentElement;
    const ro = new ResizeObserver(() => {
      root.style.setProperty('--ask-composer-h', `${el.offsetHeight}px`);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [isAsk]);

  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`;
  }, [draft, isAsk]);

  useEffect(() => {
    if (!confirmReset) return;
    const t = setTimeout(() => setConfirmReset(false), 3000);
    return () => clearTimeout(t);
  }, [confirmReset]);

  const blurAndExit = useCallback(() => {
    inputRef.current?.blur();
    onExitAsk();
  }, [onExitAsk]);

  // Allow Escape from anywhere inside /ask to return to `/` while preserving any draft
  // and restoring focus to the home bar on desktop.
  useEffect(() => {
    if (!isAsk) return;
    const onWindowKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing) return;
      e.preventDefault();
      if (confirmReset) {
        setConfirmReset(false);
        return;
      }
      if (isMobile) {
        inputRef.current?.blur();
      }
      onExitAsk();
      if (!isMobile) {
        requestAnimationFrame(() => inputRef.current?.focus());
      }
    };
    window.addEventListener('keydown', onWindowKeyDown);
    return () => window.removeEventListener('keydown', onWindowKeyDown);
  }, [isAsk, confirmReset, isMobile, onExitAsk]);

  const handleHomeActivate = useCallback(
    (e: React.MouseEvent<HTMLLabelElement>) => {
      if (isAsk) return;
      if ((e.target as HTMLElement | null)?.closest('button')) return;
      onEnterAsk();
    },
    [isAsk, onEnterAsk]
  );

  const handleDraftChange = useCallback(
    (next: string) => {
      setDraft(next);
      if (!isAsk && next.length > 0) {
        onEnterAsk();
      }
    },
    [isAsk, onEnterAsk]
  );

  const submit = useCallback(
    (text?: string) => {
      const value = text ?? draft;
      stickToBottom.current = true;
      if (!isAsk) onEnterAsk();
      if (greetingCount < GREETING_CHUNKS.length) {
        setGreetingCount(GREETING_CHUNKS.length);
      }
      if (chat.send(value)) setDraft('');
    },
    [draft, isAsk, onEnterAsk, greetingCount, chat]
  );

  const onStop = useCallback(() => {
    const restored = chat.stop();
    if (restored && !draft) setDraft(restored);
  }, [chat, draft]);

  const onEdit = useCallback(() => {
    const text = chat.takeBack();
    if (text != null) {
      setDraft(text);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [chat]);

  const onReset = useCallback(() => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    chat.reset();
    hydratedIdsRef.current = new Set();
    setConfirmReset(false);
    setDraft('');
    setGreetingCount(reduceMotion ? GREETING_CHUNKS.length : 0);
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (!isMobile) inputRef.current?.focus();
  }, [confirmReset, chat, reduceMotion, isMobile]);

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
        if (!isAsk) {
          e.preventDefault();
          if (draft.trim() && !streaming) {
            submit();
          } else {
            onEnterAsk();
          }
          return;
        }
        if (!isMobile) {
          e.preventDefault();
          if (!streaming) submit();
        }
      }
    },
    [isAsk, draft, isMobile, streaming, submit, onEnterAsk]
  );

  return {
    isMobile,
    reduceMotion: Boolean(reduceMotion),
    messages,
    failure,
    streaming,
    empty: messages.length === 0,
    draft,
    setDraft,
    confirmReset,
    visibleGreeting,
    greetingDone,
    animateGreeting: messages.length === 0 && !reduceMotion,
    hydratedIdsRef,
    scrollRef,
    inputRef,
    composerRef,
    bottomRef,
    onTranscriptScroll,
    handleHomeActivate,
    handleDraftChange,
    blurAndExit,
    submit,
    retry: chat.retry,
    onStop,
    onEdit,
    onReset,
    onKeyDown,
  };
}

export type AskController = ReturnType<typeof useAskController>;

export const AskClearButton: React.FC<{ controller: AskController }> = ({ controller }) => {
  if (controller.empty) return null;
  return (
    <button
      type="button"
      onClick={controller.onReset}
      aria-label="Start over"
      title="Start over"
      className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-[13px] transition-colors ${
        controller.confirmReset
          ? 'bg-[#0A0A0A] font-medium text-white'
          : 'text-ink-tertiary hover:bg-[#F2F2F2] hover:text-ink-primary'
      }`}
    >
      <RotateCcw size={13} strokeWidth={1.85} />
      <span>{controller.confirmReset ? 'Clear chat?' : 'Clear'}</span>
    </button>
  );
};

export const AskTranscript: React.FC<{ controller: AskController }> = ({ controller }) => {
  const {
    reduceMotion,
    scrollRef,
    onTranscriptScroll,
    visibleGreeting,
    animateGreeting,
    greetingDone,
    empty,
    submit,
    messages,
    failure,
    hydratedIdsRef,
    retry,
    onEdit,
  } = controller;

  return (
    <div
      ref={scrollRef}
      role="region"
      aria-label="Conversation"
      onScroll={onTranscriptScroll}
      className="chat-root ask-scroll-pane min-h-0 flex-1 overflow-y-auto overscroll-y-contain"
    >
      <div
        className="mx-auto w-full max-w-[692px] px-6 pt-5 sm:pt-10"
        style={{ paddingBottom: 'calc(var(--ask-composer-h, 88px) + 1.5rem)' }}
      >
        <div className="flex flex-col gap-6" role="log" aria-live="polite">
          {/* Greeting animates smoothly in word-by-word */}
          <div className="min-h-[96px]">
            {visibleGreeting && <Markdown text={visibleGreeting} animate={animateGreeting} />}
            <AnimatePresence>
              {greetingDone && (
                <motion.p
                  key="disclaimer"
                  initial={
                    reduceMotion ? { opacity: 0 } : { opacity: 0, filter: 'blur(4px)', y: 4 }
                  }
                  animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="mt-3 text-[13.5px] font-normal text-ink-tertiary"
                >
                  AI answering as Krzysztof · responses can be inaccurate.
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          {/* Suggestions sit cleanly in document flow below the greeting */}
          <AnimatePresence>
            {empty && greetingDone && (
              <motion.ul
                key="suggestions"
                aria-label="Suggestions"
                initial={
                  reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6, filter: 'blur(4px)' }
                }
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={
                  reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4, filter: 'blur(3px)' }
                }
                transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-wrap gap-2 pt-1"
              >
                {SUGGESTIONS.map((s) => (
                  <li key={s}>
                    <button
                      type="button"
                      onClick={() => submit(s)}
                      className="ask-pill-surface cursor-pointer rounded-lg px-3 py-1.5 text-left text-[13.5px] font-[450] text-ink-secondary hover:text-ink-primary"
                    >
                      {s}
                    </button>
                  </li>
                ))}
              </motion.ul>
            )}
          </AnimatePresence>

          {messages.map((m) => (
            <Turn
              key={m.id}
              m={m}
              failure={failure}
              animate={!hydratedIdsRef.current?.has(m.id)}
            />
          ))}

          {failure && <FailureNotice failure={failure} onRetry={retry} onEdit={onEdit} />}
        </div>
        <div ref={controller.bottomRef} />
      </div>
    </div>
  );
};

interface AskComposerProps {
  controller: AskController;
  isAsk: boolean;
  skipInitialStagger?: boolean;
}

/**
 * Single persistent "Ask anything" bar shared across `/` and `/ask`.
 * Keeping the exact same <textarea> mounted preserves focus and keystrokes
 * seamlessly (including keeping the iOS keyboard open without bouncing).
 */
export const AskComposer: React.FC<AskComposerProps> = ({
  controller,
  isAsk,
  skipInitialStagger = false,
}) => {
  const {
    isMobile,
    reduceMotion,
    draft,
    streaming,
    inputRef,
    handleHomeActivate,
    handleDraftChange,
    submit,
    onStop,
    onKeyDown,
  } = controller;

  const over = draft.length > MAX_MESSAGE_CHARS;
  const canSend = !!draft.trim() && !over && !streaming;

  // Keep the keyboard up when tapping Send or Stop: a button tap would
  // otherwise take focus from the field and close the keyboard mid-chat.
  const keepFocus = (e: React.MouseEvent) => e.preventDefault();

  // Glide smoothly on desktop when switching between inline `/` and bottom `/ask`.
  // On mobile, skip spring layout animation so the bar locks instantly to the iOS keyboard.
  const useLayoutGlide = !isMobile && !reduceMotion;

  return (
    <motion.div
      ref={controller.composerRef}
      layout={useLayoutGlide ? 'position' : false}
      transition={{ layout: { duration: 0.62, ease: [0.65, 0, 0.35, 1] } }}
      className={`chat-root no-print shrink-0 ${
        isAsk
          ? 'fixed bottom-0 left-0 right-[var(--ask-gap,0px)] z-20 bg-canvas pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-6'
          : 'relative w-full'
      } ${
        isAsk
          ? ''
          : `${skipInitialStagger ? '' : 'animate-page-enter'} mt-10 sm:mt-12`
      }`}
      style={!isAsk ? ({ '--enter-step': 1 } as React.CSSProperties) : undefined}
    >
      {isAsk && (
        <div
          aria-hidden="true"
          className="ask-bottom-fade pointer-events-none absolute inset-x-0 -top-6 h-6"
        />
      )}

      <div className="mx-auto w-full max-w-[692px] px-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <label
            onClick={handleHomeActivate}
            className="ask-composer-line group flex cursor-text items-end gap-2 px-0 py-1.5"
          >
            <textarea
              ref={inputRef}
              rows={1}
              value={draft}
              onChange={(e) => handleDraftChange(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Ask anything"
              aria-label="Ask anything"
              className="max-h-36 min-h-9 min-w-0 flex-1 resize-none bg-transparent px-0 py-1 text-[18px] leading-[28px] text-ink-primary outline-none placeholder:text-ink-tertiary group-hover:placeholder:text-ink-secondary"
            />

            {streaming ? (
              <button
                type="button"
                onMouseDown={keepFocus}
                onClick={onStop}
                aria-label="Stop the answer"
                title="Stop"
                className="inline-flex h-9 w-8 shrink-0 cursor-pointer items-center justify-end text-ink-primary transition-opacity hover:opacity-65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-primary/40"
              >
                <Square size={13} fill="currentColor" />
              </button>
            ) : canSend ? (
              <button
                type="submit"
                onMouseDown={keepFocus}
                aria-label="Send"
                className="inline-flex h-9 w-8 shrink-0 cursor-pointer items-center justify-end text-ink-primary transition-transform duration-150 hover:translate-x-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-primary/40"
              >
                <ArrowRight size={17} strokeWidth={1.9} />
              </button>
            ) : (
              <span
                aria-hidden="true"
                className="inline-flex h-9 w-8 shrink-0 items-center justify-end text-ink-tertiary transition-all duration-150 group-hover:translate-x-0.5 group-hover:text-ink-primary group-focus-within:text-ink-primary"
              >
                <ArrowRight size={17} strokeWidth={1.6} />
              </span>
            )}
          </label>

          {draft.length > COUNTER_FROM && (
            <p
              className={`mt-1.5 pr-1 text-right tabular-nums text-[11.5px] ${
                over ? 'font-semibold text-[#0A0A0A]' : 'text-ink-tertiary'
              }`}
            >
              {draft.length.toLocaleString('en')} / {MAX_MESSAGE_CHARS.toLocaleString('en')}
            </p>
          )}
        </form>
      </div>
    </motion.div>
  );
};
