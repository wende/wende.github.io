import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CV_DATA } from './constants';
import { PortfolioIntro, PortfolioSections } from './components/MinimalPortfolio';
import {
  AskClearButton,
  AskComposer,
  AskTranscript,
  useAskController,
} from './components/AskAboutMe';
import { TreeLocatorDemo } from './components/TreeLocatorDemo';
import { trackPageView } from './analytics';

function resolveInitialPath(): string {
  if (typeof window === 'undefined') return '/';
  const redirect = typeof sessionStorage !== 'undefined' ? sessionStorage.redirect : null;
  if (redirect) {
    delete sessionStorage.redirect;
    window.history.replaceState(null, '', redirect);
    return redirect;
  }
  return window.location.pathname;
}

function shouldHandleSpaClick(e: React.MouseEvent<HTMLAnchorElement>) {
  return (
    !e.defaultPrevented &&
    e.button === 0 &&
    !e.metaKey &&
    !e.ctrlKey &&
    !e.shiftKey &&
    !e.altKey
  );
}

/**
 * Locks the /ask shell to the full window height, the way MobileClaw does it.
 *
 * When the iOS keyboard opens, the shell keeps its height. iOS slides the page up
 * so the composer sits just above the keyboard, in step with the keyboard's own
 * animation. Resizing the shell to the space above the keyboard instead makes the
 * layout jump and fight iOS's own scrolling.
 *
 * The height is written in pixels because iOS Safari can shrink the layout
 * viewport while the keyboard is up, and `inset: 0` or `100dvh` would shrink with it.
 * Returns the locked height so the chat can tell when the keyboard has opened.
 */
function useLockedAskHeight(active: boolean, shellRef: React.RefObject<HTMLDivElement | null>) {
  const lockedHeight = useRef(0);

  useLayoutEffect(() => {
    const shell = shellRef.current;
    if (!active || !shell) return;

    const lock = () => {
      lockedHeight.current = window.innerHeight;
      shell.style.height = `${window.innerHeight}px`;
    };
    lock();

    // On phones the window only changes size for real on rotation; any other
    // resize is the keyboard, which must not shrink the shell. On desktop,
    // follow every window resize.
    const touch = window.matchMedia('(pointer: coarse)').matches;
    let timer = 0;
    const onOrientationChange = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(lock, 300);
    };
    if (touch) window.addEventListener('orientationchange', onOrientationChange);
    else window.addEventListener('resize', lock);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('orientationchange', onOrientationChange);
      window.removeEventListener('resize', lock);
      shell.style.height = '';
    };
  }, [active, shellRef]);

  return lockedHeight;
}

function App() {
  const reduceMotion = useReducedMotion();
  const [pathname, setPathname] = useState<string>(resolveInitialPath);
  const [showGrid, setShowGrid] = useState(false);
  const [scrollbarGap, setScrollbarGap] = useState(0);
  const hasNavigatedRef = useRef(false);

  const isTreeLocator = pathname.startsWith('/treelocatorjs');
  const isAsk = pathname === '/ask' || pathname.startsWith('/ask/');
  const shellRef = useRef<HTMLDivElement>(null);
  const lockedHeight = useLockedAskHeight(isAsk, shellRef);

  const navigate = useCallback((to: string) => {
    if (typeof window === 'undefined') return;
    if (window.location.pathname === to) return;
    // Measure scrollbar width while `/` is still scrollable so `/ask`'s fixed shell
    // keeps the exact same horizontal center (0px X shift when overflow locks).
    if (to === '/ask' || to.startsWith('/ask/')) {
      setScrollbarGap(Math.max(0, window.innerWidth - document.documentElement.clientWidth));
    } else {
      setScrollbarGap(0);
    }
    hasNavigatedRef.current = true;
    window.history.pushState(null, '', to);
    setPathname(to);
    if (window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  const enterAsk = useCallback(() => navigate('/ask'), [navigate]);
  const exitAsk = useCallback(() => navigate('/'), [navigate]);

  const ask = useAskController({
    isAsk,
    lockedHeight,
    onEnterAsk: enterAsk,
    onExitAsk: exitAsk,
  });

  useEffect(() => {
    const onPopState = () => {
      const next = window.location.pathname;
      if (next === '/ask' || next.startsWith('/ask/')) {
        setScrollbarGap(Math.max(0, window.innerWidth - document.documentElement.clientWidth));
      } else {
        setScrollbarGap(0);
      }
      hasNavigatedRef.current = true;
      setPathname(next);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    trackPageView(`${pathname}${window.location.search}${window.location.hash}`);
  }, [pathname]);

  // Lock page rubber-band scroll synchronously before paint so scrollbar removal never shifts X.
  useLayoutEffect(() => {
    if (!isAsk) return;
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    const prevHtmlHeight = html.style.height;
    const prevBodyHeight = body.style.height;
    const prevHtmlOverscroll = html.style.overscrollBehavior;
    const prevBodyOverscroll = body.style.overscrollBehavior;

    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    html.style.height = '100%';
    body.style.height = '100%';
    html.style.overscrollBehavior = 'none';
    body.style.overscrollBehavior = 'none';
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });

    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      html.style.height = prevHtmlHeight;
      body.style.height = prevBodyHeight;
      html.style.overscrollBehavior = prevHtmlOverscroll;
      body.style.overscrollBehavior = prevBodyOverscroll;
    };
  }, [isAsk]);

  useEffect(() => {
    if (isAsk) {
      document.title = 'Ask · Krzysztof Wende';
    } else if (isTreeLocator) {
      document.title = 'TreeLocatorJS · Krzysztof Wende';
    } else {
      document.title = 'Krzysztof Wende';
    }
  }, [isAsk, isTreeLocator]);

  // Subtle 'g' shortcut toggles editorial column guides (jakub.kr nod)
  useEffect(() => {
    if (isTreeLocator) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'g') {
        setShowGrid((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isTreeLocator]);

  if (isTreeLocator) {
    return <TreeLocatorDemo />;
  }

  const easeInOut = [0.65, 0, 0.35, 1] as const;

  const sectionFade = reduceMotion
    ? {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: { duration: 0.16 },
      }
    : {
        initial: { opacity: 0, y: 8, filter: 'blur(5px)' },
        animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
        exit: { opacity: 0, y: -6, filter: 'blur(5px)' },
        transition: { duration: 0.36, ease: easeInOut },
      };

  // `height` is set in pixels by useLockedAskHeight. The shell stays in normal
  // page flow, like MobileClaw's, so iOS can scroll the page to the composer.
  // The padding and `--ask-gap` stand in for the scrollbar the page loses while
  // /ask locks scrolling, so the column doesn't shift sideways on desktop.
  const askShellStyle: React.CSSProperties | undefined = isAsk
    ? ({ paddingRight: scrollbarGap, '--ask-gap': `${scrollbarGap}px` } as React.CSSProperties)
    : undefined;

  return (
    <div
      ref={shellRef}
      style={askShellStyle}
      className={
        isAsk
          ? 'relative h-dvh flex flex-col overflow-hidden bg-canvas text-ink-primary'
          : 'min-h-screen bg-canvas text-ink-primary'
      }
    >
      {showGrid && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-y-0 left-1/2 z-30 w-[min(644px,calc(100vw-48px))] -translate-x-1/2 border-x border-hairline"
        />
      )}

      {/* 1. Persistent Brand Header — glides smoothly between `/` title and `/ask` breadcrumb */}
      <div
        className={`print-compact-header mx-auto w-full max-w-[692px] shrink-0 px-6 transition-[padding] duration-[620ms] ease-[cubic-bezier(0.65,0,0.35,1)] ${
          isAsk
            ? 'pt-[max(1rem,env(safe-area-inset-top))] pb-3 sm:pt-12 sm:pb-5'
            : 'pt-16 pb-4 sm:pt-28 lg:pt-32'
        }`}
      >
        <header className="flex h-9 items-center justify-between">
          <h1 className="m-0 flex items-baseline gap-2">
            <a
              href="/"
              aria-current={!isAsk ? 'page' : undefined}
              onClick={(e) => {
                if (shouldHandleSpaClick(e)) {
                  e.preventDefault();
                  if (isAsk) ask.blurAndExit();
                }
              }}
              className={`rounded-sm leading-[33px] transition-[font-size,color,letter-spacing] duration-[620ms] ease-[cubic-bezier(0.65,0,0.35,1)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink-primary/40 ${
                isAsk
                  ? 'cursor-pointer text-[18px] font-[450] tracking-[-0.015em] text-ink-tertiary hover:text-ink-primary'
                  : 'cursor-default text-[24px] font-medium tracking-[-0.025em] text-ink-primary'
              }`}
            >
              {CV_DATA.name}
            </a>

            <AnimatePresence initial={false}>
              {isAsk && (
                <motion.span
                  key="ask-crumb"
                  initial={
                    reduceMotion ? { opacity: 0 } : { opacity: 0, x: -6, filter: 'blur(4px)' }
                  }
                  animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                  exit={
                    reduceMotion ? { opacity: 0 } : { opacity: 0, x: -6, filter: 'blur(4px)' }
                  }
                  transition={{ duration: 0.4, ease: easeInOut }}
                  className="inline-flex items-baseline gap-2 text-[18px] leading-[33px]"
                >
                  <span aria-hidden="true" className="text-[#D2D2D2]">
                    /
                  </span>
                  <span className="font-[450] text-ink-primary">Ask</span>
                </motion.span>
              )}
            </AnimatePresence>
          </h1>

          <AnimatePresence>
            {isAsk && !ask.empty && (
              <motion.div
                key="header-clear"
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, filter: 'blur(4px)' }}
                animate={{ opacity: 1, filter: 'blur(0px)' }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, filter: 'blur(4px)' }}
                transition={{ duration: 0.25, ease: easeInOut }}
              >
                <AskClearButton controller={ask} />
              </motion.div>
            )}
          </AnimatePresence>
        </header>
      </div>

      <main className={isAsk ? 'flex min-h-0 flex-1 flex-col' : undefined}>
        {/* 2. Slot ABOVE the persistent Ask bar: intro bio on `/` or scrollable transcript on `/ask` */}
        <AnimatePresence mode="popLayout" initial={false}>
          {isAsk ? (
            <motion.div
              key="ask-transcript"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.36, ease: easeInOut }}
              className="flex min-h-0 flex-1 flex-col"
            >
              <AskTranscript controller={ask} />
            </motion.div>
          ) : (
            <motion.div
              key="home-intro"
              {...sectionFade}
              className="mx-auto w-full max-w-[692px] px-6"
            >
              <PortfolioIntro skipInitialStagger={hasNavigatedRef.current} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* 3. Persistent "Ask anything" bar — NEVER unmounts between `/` and `/ask`, preserving focus & iOS keyboard */}
        <AskComposer
          controller={ask}
          isAsk={isAsk}
          skipInitialStagger={hasNavigatedRef.current}
        />

        {/* 4. Slot BELOW the Ask bar: rest of the portfolio on `/` */}
        <AnimatePresence mode="popLayout" initial={false}>
          {!isAsk && (
            <motion.div
              key="home-sections"
              initial={
                reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, filter: 'blur(5px)' }
              }
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={
                reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, filter: 'blur(5px)' }
              }
              transition={{ duration: 0.36, ease: easeInOut }}
              className="mx-auto w-full max-w-[692px] px-6"
            >
              <PortfolioSections
                onNavigate={navigate}
                skipInitialStagger={hasNavigatedRef.current}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

export default App;
