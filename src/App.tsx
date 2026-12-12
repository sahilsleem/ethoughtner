import { useCallback, useEffect, useRef, useState } from 'react';
import { BookLandingPage } from './components/BookLandingPage';
import { BookReaderPage } from './components/BookReaderPage';
import { BookWritePage } from './components/BookWritePage';
import { DeskAmbientCanvas } from './components/DeskAmbientCanvas';
import {
  BookmarksShelfIcon,
  EthoughtnerLogo,
  InstagramIcon,
  MoonIcon,
  SoundOffIcon,
  SoundOnIcon,
  SunIcon,
  XIcon,
} from './components/Icons';
import {
  ConfettiBurst,
  IconSwap,
  ToastStack,
  type ToastItem,
} from './components/MotionPrimitives';
import { SavedThoughtsDrawer } from './components/SavedThoughtsDrawer';
import { INITIAL_PAGES, SITE_TITLE } from './data/samplePages';
import type { BookMode, BookPage, TurnDirection } from './types';
import { exportThoughtAsImage, type ThemeMode } from './utils/exportThoughtImage';
import { playPageTurnSound } from './utils/pageSound';
import {
  fetchRandomThought,
  fetchThoughtsBatch,
  publishThoughtToServer,
} from './utils/thoughtsApi';
import './styles/book.css';

const STORAGE_THEME_KEY = 'ethoughtner:theme';
const STORAGE_SOUND_KEY = 'ethoughtner:sound';
const STORAGE_SAVED_KEY = 'ethoughtner:saved';

function readInitialTheme(): ThemeMode {
  try {
    const stored = window.localStorage.getItem(STORAGE_THEME_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
  } catch {
    // Ignore storage errors
  }
  return 'light';
}

function readInitialSound(): boolean {
  try {
    const stored = window.localStorage.getItem(STORAGE_SOUND_KEY);
    if (stored === 'false') return false;
  } catch {
    // Ignore storage errors
  }
  return true;
}

function readInitialSaved(): BookPage[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_SAVED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (item): item is BookPage =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.content === 'string' &&
          (typeof item.author === 'string' || item.author === null)
      );
    }
  } catch {
    // Ignore malformed local storage
  }
  return [];
}

function readIsMobile(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(max-width: 640px)').matches;
}

export default function App() {
  const [pages, setPages] = useState<BookPage[]>(INITIAL_PAGES);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [mode, setMode] = useState<BookMode>('landing');
  const [isMobile, setIsMobile] = useState<boolean>(readIsMobile);
  const [transitionState, setTransitionState] = useState<{
    key: number;
    direction: TurnDirection;
  } | null>(null);

  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(readInitialSound);
  const [savedPages, setSavedPages] = useState<BookPage[]>(readInitialSaved);
  const [isSavedDrawerOpen, setIsSavedDrawerOpen] = useState(false);
  const [isExportingImage, setIsExportingImage] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confettiKey, setConfettiKey] = useState(0);
  const [wormsignTrigger, setWormsignTrigger] = useState(0);
  const [isGalleryEntering, setIsGalleryEntering] = useState(false);
  const [isLandingScrolled, setIsLandingScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isScrollingActive, setIsScrollingActive] = useState(false);

  // Temporary local draft state — anonymous by default
  const [draftContent, setDraftContent] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [authorName, setAuthorName] = useState('');
  const [isPublishing, setIsPublishing] = useState(false);

  const [serverTotals, setServerTotals] = useState<{
    thoughts: number;
  } | null>(null);
  const [hasMoreThoughts, setHasMoreThoughts] = useState(false);

  const toastTimersRef = useRef<Record<number, number>>({});
  const nextToastIdRef = useRef(1);
  const scrollIdleTimerRef = useRef<number | null>(null);
  const stageCenterRef = useRef<HTMLDivElement | null>(null);
  const lastShuffleAtRef = useRef<number>(0);
  const wheelDeltaAccRef = useRef<number>(0);
  const wheelResetTimerRef = useRef<number | null>(null);
  const loadedOffsetRef = useRef<number>(0);
  const isLoadingMoreRef = useRef<boolean>(false);
  const hasRemoteApiRef = useRef<boolean>(false);
  const touchSwipeRef = useRef<{
    startX: number;
    startY: number;
    lastY: number;
    canInnerScroll: boolean;
    dragging: boolean;
  } | null>(null);
  const [writeReturnMode, setWriteReturnMode] = useState<'landing' | 'read'>('read');

  const totalPages = pages.length;
  const totalThoughtsCount = serverTotals?.thoughts ?? totalPages;
  const currentPage = pages[currentIndex] ?? pages[0];
  const isFirstPage = currentIndex === 0;
  const isLastPage = currentIndex === totalPages - 1 && !hasMoreThoughts;
  const resolvedAuthor = isAnonymous ? null : authorName.trim() || null;
  const savedIdSet = new Set(savedPages.map((item) => item.id));
  const isCurrentSaved = mode === 'read' && savedIdSet.has(currentPage.id);

  // Hydrate initial thoughts batch from Cloudflare D1 when deployed on Cloudflare Pages
  useEffect(() => {
    let active = true;
    void (async () => {
      const batch = await fetchThoughtsBatch(0, 30);
      if (!active || !batch || batch.pages.length === 0) return;

      hasRemoteApiRef.current = true;
      loadedOffsetRef.current = batch.pages.length;
      setPages(batch.pages);
      setServerTotals({
        thoughts: batch.totalThoughts,
      });
      setHasMoreThoughts(batch.hasMore);
    })();

    return () => {
      active = false;
    };
  }, []);

  // Pre-fetch next batch smoothly as the reader approaches the end of loaded entries
  useEffect(() => {
    if (
      mode !== 'read' ||
      !hasRemoteApiRef.current ||
      !hasMoreThoughts ||
      isLoadingMoreRef.current ||
      currentIndex < pages.length - 4
    ) {
      return;
    }

    isLoadingMoreRef.current = true;
    void (async () => {
      try {
        const batch = await fetchThoughtsBatch(loadedOffsetRef.current, 30);
        if (!batch) return;

        loadedOffsetRef.current += batch.pages.length;
        setHasMoreThoughts(batch.hasMore);
        setServerTotals({
          thoughts: batch.totalThoughts,
        });
        if (batch.pages.length > 0) {
          setPages((prev) => {
            const seen = new Set(prev.map((item) => item.id));
            const uniqueNext = batch.pages.filter((item) => !seen.has(item.id));
            return uniqueNext.length > 0 ? [...prev, ...uniqueNext] : prev;
          });
        }
      } finally {
        isLoadingMoreRef.current = false;
      }
    })();
  }, [mode, hasMoreThoughts, currentIndex, pages.length]);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 640px)');
    const handleChange = () => setIsMobile(mq.matches);
    handleChange();
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#181614' : '#f4f1ee');
    }
    try {
      window.localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_SOUND_KEY, String(soundEnabled));
    } catch {
      // Ignore storage errors
    }
  }, [soundEnabled]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_SAVED_KEY, JSON.stringify(savedPages));
    } catch {
      // Ignore storage errors
    }
  }, [savedPages]);

  useEffect(() => {
    if (mode !== 'landing') {
      setIsLandingScrolled(false);
      setScrollProgress(0);
      setIsScrollingActive(false);
      return;
    }

    const handleLandingScroll = () => {
      const y = window.scrollY;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      setIsLandingScrolled(y > 24);
      setScrollProgress(Math.min(1, Math.max(0, y / maxScroll)));
      setIsScrollingActive(true);

      if (scrollIdleTimerRef.current !== null) {
        window.clearTimeout(scrollIdleTimerRef.current);
      }
      scrollIdleTimerRef.current = window.setTimeout(() => {
        setIsScrollingActive(false);
        scrollIdleTimerRef.current = null;
      }, 900);
    };

    handleLandingScroll();
    window.addEventListener('scroll', handleLandingScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleLandingScroll);
      if (scrollIdleTimerRef.current !== null) {
        window.clearTimeout(scrollIdleTimerRef.current);
      }
    };
  }, [mode]);

  const dismissToast = useCallback((id: number) => {
    if (toastTimersRef.current[id]) {
      window.clearTimeout(toastTimersRef.current[id]);
      delete toastTimersRef.current[id];
    }
    setToasts((prev) =>
      prev.map((t) => (t.id === id ? { ...t, closing: true } : t))
    );
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 210);
  }, []);

  useEffect(() => {
    return () => {
      for (const id of Object.keys(toastTimersRef.current)) {
        window.clearTimeout(toastTimersRef.current[Number(id)]);
      }
      if (scrollIdleTimerRef.current !== null) {
        window.clearTimeout(scrollIdleTimerRef.current);
      }
      if (wheelResetTimerRef.current !== null) {
        window.clearTimeout(wheelResetTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback(
    (message: string, variant: 'default' | 'success' = 'default') => {
      const id = nextToastIdRef.current++;
      setToasts((prev) => [...prev.slice(-2), { id, message, variant }]);
      toastTimersRef.current[id] = window.setTimeout(() => {
        dismissToast(id);
      }, 2400);
    },
    [dismissToast]
  );

  const triggerTransition = useCallback(
    (direction: TurnDirection) => {
      if (soundEnabled) {
        playPageTurnSound(direction === 'backward' ? 'backward' : 'forward');
      }
      setTransitionState((prev) => ({
        key: (prev?.key ?? 0) + 1,
        direction,
      }));
    },
    [soundEnabled]
  );

  const goToPrevious = useCallback(() => {
    if (isFirstPage) return;
    setIsGalleryEntering(false);
    triggerTransition('backward');
    setCurrentIndex((prev) => Math.max(0, prev - 1));
  }, [isFirstPage, triggerTransition]);

  const goToNext = useCallback(() => {
    if (currentIndex >= totalPages - 1) return;
    setIsGalleryEntering(false);
    triggerTransition('forward');
    setCurrentIndex((prev) => Math.min(totalPages - 1, prev + 1));
  }, [currentIndex, totalPages, triggerTransition]);

  const goToRandom = useCallback(() => {
    if (totalThoughtsCount <= 1 && totalPages <= 1) return;
    setIsGalleryEntering(false);

    if (hasRemoteApiRef.current && totalThoughtsCount > totalPages) {
      const currentId = currentPage?.id;
      void (async () => {
        const res = await fetchRandomThought(currentId);
        if (res?.page) {
          const picked = res.page;
          setWormsignTrigger((prev) => prev + 1);
          triggerTransition('shuffle');

          const existingIdx = pages.findIndex((p) => p.id === picked.id);
          if (existingIdx !== -1) {
            setCurrentIndex(existingIdx);
          } else {
            const nextIdx = pages.length;
            setPages((prev) =>
              prev.some((p) => p.id === picked.id) ? prev : [...prev, picked]
            );
            setCurrentIndex(nextIdx);
          }

          if (typeof res.totalThoughts === 'number') {
            setServerTotals({
              thoughts: res.totalThoughts,
            });
          }
          return;
        }

        if (totalPages > 1) {
          const offset = 1 + Math.floor(Math.random() * (totalPages - 1));
          const nextIndex = (currentIndex + offset) % totalPages;
          setWormsignTrigger((prev) => prev + 1);
          triggerTransition('shuffle');
          setCurrentIndex(nextIndex);
        }
      })();
      return;
    }

    if (totalPages <= 1) return;
    const offset = 1 + Math.floor(Math.random() * (totalPages - 1));
    const nextIndex = (currentIndex + offset) % totalPages;
    setWormsignTrigger((prev) => prev + 1);
    triggerTransition('shuffle');
    setCurrentIndex(nextIndex);
  }, [
    totalThoughtsCount,
    totalPages,
    currentPage?.id,
    pages,
    currentIndex,
    triggerTransition,
  ]);

  useEffect(() => {
    if (mode !== 'read' || isSavedDrawerOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === 'ArrowLeft') {
        goToPrevious();
      } else if (event.key === 'ArrowRight') {
        goToNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mode, isSavedDrawerOpen, goToPrevious, goToNext]);

  const handleStartReading = () => {
    setIsGalleryEntering(true);
    setCurrentIndex(0);
    setWormsignTrigger((prev) => prev + 1);
    triggerTransition('forward');
    setMode('read');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleOpenWrite = () => {
    setIsGalleryEntering(false);
    setWriteReturnMode(mode === 'landing' ? 'landing' : 'read');
    triggerTransition('forward');
    setMode('write');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleCancelWrite = () => {
    triggerTransition('backward');
    setMode(writeReturnMode);
  };

  const handlePublishPage = async () => {
    const cleaned = draftContent.trim();
    if (!cleaned || isPublishing) return;

    setIsPublishing(true);
    try {
      const result = await publishThoughtToServer(cleaned, resolvedAuthor);

      if (result.status === 'error') {
        showToast(result.message);
        return;
      }

      const publishedPage: BookPage =
        result.status === 'saved'
          ? result.data.page
          : {
              id: `entry-${Date.now()}`,
              content: cleaned,
              author: resolvedAuthor,
            };

      if (result.status === 'saved') {
        hasRemoteApiRef.current = true;
        setServerTotals({
          thoughts: result.data.totalThoughts,
        });
      }

      triggerTransition('forward');
      const nextIndex = pages.length;
      setPages((prev) =>
        prev.some((p) => p.id === publishedPage.id)
          ? prev
          : [...prev, publishedPage]
      );
      setCurrentIndex(nextIndex);
      setDraftContent('');
      setAuthorName('');
      setIsAnonymous(true);
      setMode('read');
      setConfettiKey((prev) => prev + 1);
      showToast('Thought shared', 'success');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleToggleSavePage = (targetPage: BookPage) => {
    const alreadySaved = savedIdSet.has(targetPage.id);
    if (alreadySaved) {
      setSavedPages((prev) => prev.filter((item) => item.id !== targetPage.id));
      showToast('Removed from saved');
    } else {
      setSavedPages((prev) => [targetPage, ...prev]);
      showToast('Thought saved', 'success');
    }
  };

  const handleRemoveSaved = (pageId: string) => {
    setSavedPages((prev) => prev.filter((item) => item.id !== pageId));
  };

  const handleSelectSavedPage = (saved: BookPage) => {
    setIsSavedDrawerOpen(false);
    const existingIndex = pages.findIndex((p) => p.id === saved.id);

    if (mode === 'read' && existingIndex === currentIndex) {
      return;
    }

    if (existingIndex !== -1) {
      const direction: TurnDirection =
        mode !== 'read' || existingIndex < currentIndex ? 'backward' : 'forward';
      triggerTransition(direction);
      setMode('read');
      setCurrentIndex(existingIndex);
    } else {
      const nextIndex = pages.length;
      triggerTransition('forward');
      setPages((prev) => [...prev, saved]);
      setMode('read');
      setCurrentIndex(nextIndex);
    }
  };

  const canScrollInsideCard = useCallback(
    (target: EventTarget | null, deltaY: number): boolean => {
      if (!(target instanceof HTMLElement)) return false;
      const sheet = target.closest('.thought-letter-sheet--deck');
      if (!(sheet instanceof HTMLElement)) return false;
      if (sheet.scrollHeight <= sheet.clientHeight + 2) return false;
      if (deltaY > 0) {
        return sheet.scrollTop + sheet.clientHeight < sheet.scrollHeight - 2;
      }
      if (deltaY < 0) {
        return sheet.scrollTop > 2;
      }
      return false;
    },
    []
  );

  // Convert wheel scroll gestures into smooth card-deck shuffling without scrolling the page
  useEffect(() => {
    if (mode !== 'read' || isSavedDrawerOpen) return;

    const handleWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      if (canScrollInsideCard(event.target, event.deltaY)) return;

      event.preventDefault();

      const now = performance.now();
      if (now - lastShuffleAtRef.current < 420) return;

      wheelDeltaAccRef.current += event.deltaY;
      if (wheelResetTimerRef.current !== null) {
        window.clearTimeout(wheelResetTimerRef.current);
      }
      wheelResetTimerRef.current = window.setTimeout(() => {
        wheelDeltaAccRef.current = 0;
        wheelResetTimerRef.current = null;
      }, 160);

      if (Math.abs(wheelDeltaAccRef.current) < 28) return;

      const delta = wheelDeltaAccRef.current;
      wheelDeltaAccRef.current = 0;
      lastShuffleAtRef.current = now;

      if (delta > 0) {
        goToNext();
      } else {
        goToPrevious();
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    return () => window.removeEventListener('wheel', handleWheel);
  }, [mode, isSavedDrawerOpen, canScrollInsideCard, goToNext, goToPrevious]);

  const handleDeckTouchStart = (event: React.TouchEvent<HTMLElement>) => {
    if (mode !== 'read' || isSavedDrawerOpen || event.touches.length !== 1) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('button, a, input, textarea')) return;

    const touch = event.touches[0];
    const sheet = target?.closest('.thought-letter-sheet--deck');
    const canInnerScroll =
      sheet instanceof HTMLElement &&
      sheet.scrollHeight > sheet.clientHeight + 2;

    touchSwipeRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      lastY: touch.clientY,
      canInnerScroll,
      dragging: false,
    };
  };

  const handleDeckTouchMove = (event: React.TouchEvent<HTMLElement>) => {
    const swipe = touchSwipeRef.current;
    if (!swipe || mode !== 'read' || isSavedDrawerOpen || event.touches.length !== 1) {
      return;
    }

    const touch = event.touches[0];
    const dx = touch.clientX - swipe.startX;
    const dy = touch.clientY - swipe.startY;
    swipe.lastY = touch.clientY;

    if (!swipe.dragging) {
      if (Math.abs(dy) < 8) return;
      if (Math.abs(dx) > Math.abs(dy)) {
        touchSwipeRef.current = null;
        return;
      }
      if (swipe.canInnerScroll && canScrollInsideCard(event.target, -dy)) {
        touchSwipeRef.current = null;
        return;
      }
      swipe.dragging = true;
      stageCenterRef.current?.classList.add('is-deck-dragging');
    }

    const clampedOffset = Math.max(-20, Math.min(20, dy * 0.24));
    stageCenterRef.current?.style.setProperty(
      '--deck-drag-y',
      `${clampedOffset}px`
    );
  };

  const handleDeckTouchEnd = () => {
    const swipe = touchSwipeRef.current;
    touchSwipeRef.current = null;

    stageCenterRef.current?.classList.remove('is-deck-dragging');
    stageCenterRef.current?.style.setProperty('--deck-drag-y', '0px');

    if (!swipe || !swipe.dragging) return;

    const dy = swipe.lastY - swipe.startY;
    const now = performance.now();
    if (Math.abs(dy) < 36 || now - lastShuffleAtRef.current < 320) return;

    lastShuffleAtRef.current = now;
    if (dy < 0) {
      goToNext();
    } else {
      goToPrevious();
    }
  };

  const handleExportImage = async () => {
    if (mode !== 'read' || isExportingImage) return;
    setIsExportingImage(true);
    try {
      await exportThoughtAsImage(currentPage, currentIndex + 1, theme);
      showToast('Saved image card', 'success');
    } finally {
      setIsExportingImage(false);
    }
  };

  const motionClass =
    mode !== 'read'
      ? transitionState?.direction === 'forward'
        ? 'thought-enter-forward'
        : transitionState?.direction === 'backward'
          ? 'thought-enter-backward'
          : ''
      : '';

  return (
    <main
      className={`desk${mode === 'landing' ? ' desk--landing' : ''}`}
      onTouchStart={handleDeckTouchStart}
      onTouchMove={handleDeckTouchMove}
      onTouchEnd={handleDeckTouchEnd}
      onTouchCancel={handleDeckTouchEnd}
    >
      <DeskAmbientCanvas
        theme={theme}
        wormsignTrigger={wormsignTrigger}
        isLanding={mode === 'landing'}
      />

      <ConfettiBurst burstKey={confettiKey} />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />

      {/* Top editorial header */}
      <header
        className={`site-header${mode === 'landing' && isLandingScrolled ? ' is-scrolled' : ''}`}
      >
        <button
          type="button"
          className="site-wordmark"
          aria-label={SITE_TITLE}
          onClick={() => {
            if (mode !== 'landing') {
              setIsGalleryEntering(false);
              triggerTransition('backward');
              setMode('landing');
              window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
            } else {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
        >
          <EthoughtnerLogo />
        </button>

        {(isMobile || mode !== 'landing') && (
          <div className="top-utilities" aria-label="Site utilities">
            {!isMobile && (
              <button
                type="button"
                className="desk-pill desk-pill--icon desk-pill--delayed-tip"
                onClick={() => setIsSavedDrawerOpen(true)}
                aria-label="Open saved thoughts"
              >
                <BookmarksShelfIcon />
                <span className="desk-tip" aria-hidden="true">
                  Saved
                </span>
              </button>
            )}

            <button
              type="button"
              className="desk-pill desk-pill--icon"
              onClick={() => setSoundEnabled((prev) => !prev)}
              aria-pressed={soundEnabled}
              aria-label={soundEnabled ? 'Turn page sound off' : 'Turn page sound on'}
              title={soundEnabled ? 'Sound: On' : 'Sound: Off'}
            >
              <IconSwap swapKey={soundEnabled ? 'sound-on' : 'sound-off'}>
                {soundEnabled ? <SoundOnIcon /> : <SoundOffIcon />}
              </IconSwap>
            </button>

            <button
              type="button"
              className="desk-pill desk-pill--icon"
              onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
              aria-pressed={theme === 'dark'}
              aria-label={theme === 'dark' ? 'Switch to daylight mode' : 'Switch to night mode'}
              title={theme === 'dark' ? 'Daylight mode' : 'Night mode'}
            >
              <IconSwap swapKey={theme}>
                {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
              </IconSwap>
            </button>

            {isMobile && (
              <a
                href="https://x.com/sahilsleem"
                target="_blank"
                rel="noopener noreferrer"
                className="desk-pill desk-pill--icon"
                aria-label="X (@sahilsleem)"
                title="@sahilsleem"
              >
                <XIcon />
              </a>
            )}
          </div>
        )}
      </header>

      {/* Dreamy feathered sky halo matching landing hero behind thought sheets */}
      {mode !== 'landing' && (
        <div className="stage-sky-halo" aria-hidden="true" />
      )}

      {/* Center reading / writing stage */}
      {mode === 'landing' ? (
        <BookLandingPage
          onStartReading={handleStartReading}
          onStartWriting={handleOpenWrite}
        />
      ) : (
        <div ref={stageCenterRef} className="stage-center">
          <section
            key={mode === 'read' ? 'read-stage' : (transitionState?.key ?? 0)}
            className={`thought-canvas${mode === 'read' && isGalleryEntering ? ' gallery-enter' : ''} ${motionClass}`.trim()}
            aria-live="polite"
          >
            {mode === 'read' && (
              <BookReaderPage
                page={currentPage}
                previousPage={currentIndex > 0 ? pages[currentIndex - 1] : null}
                nextPage={currentIndex < totalPages - 1 ? pages[currentIndex + 1] : null}
                isLastPage={isLastPage}
                isSaved={isCurrentSaved}
                isMobile={isMobile}
                canRandom={totalThoughtsCount > 1 || totalPages > 1}
                isExportingImage={isExportingImage}
                transitionKey={transitionState?.key ?? 0}
                transitionDirection={transitionState?.direction ?? null}
                onToggleSave={() => handleToggleSavePage(currentPage)}
                onContinueWriting={handleOpenWrite}
                onSelectPrevious={!isFirstPage ? goToPrevious : undefined}
                onSelectNext={!isLastPage ? goToNext : handleOpenWrite}
                onRandom={goToRandom}
                onExportImage={handleExportImage}
                onOpenSaved={() => setIsSavedDrawerOpen(true)}
              />
            )}

            {mode === 'write' && (
              <BookWritePage
                content={draftContent}
                isAnonymous={isAnonymous}
                authorName={authorName}
                backLabel="Back"
                isPublishing={isPublishing}
                onChangeContent={setDraftContent}
                onChangeAnonymous={setIsAnonymous}
                onChangeAuthorName={setAuthorName}
                onCancel={handleCancelWrite}
                onPublish={() => {
                  void handlePublishPage();
                }}
              />
            )}
          </section>
        </div>
      )}

      {/* Whisper-thin aesthetic overlay scroll indicator on landing */}
      {mode === 'landing' && (
        <div
          className={`aesthetic-scroll-track${isScrollingActive ? ' is-active' : ''}`}
          aria-hidden="true"
        >
          <span
            className="aesthetic-scroll-thumb"
            style={{ top: `${scrollProgress * 84}%` }}
          />
        </div>
      )}

      {/* Desktop bottom credit & social footer (hidden on mobile) */}
      {mode !== 'landing' && (
        <footer className="stage-footer">
          {!isMobile && (
            <div className="stage-credit-bar">
              <span className="stage-credit-text">made by sahil saleem</span>
              <span className="stage-credit-icons">
                <a
                  href="https://x.com/sahilsleem"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="stage-credit-link"
                  aria-label="X"
                  title="X"
                >
                  <XIcon />
                </a>
                <a
                  href="https://instagram.com/sahilsleem"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="stage-credit-link"
                  aria-label="Instagram"
                  title="Instagram"
                >
                  <InstagramIcon />
                </a>
              </span>
            </div>
          )}
        </footer>
      )}

      <SavedThoughtsDrawer
        isOpen={isSavedDrawerOpen}
        savedPages={savedPages}
        currentPageId={mode === 'read' ? currentPage.id : undefined}
        onClose={() => setIsSavedDrawerOpen(false)}
        onSelectPage={handleSelectSavedPage}
        onRemoveSaved={handleRemoveSaved}
      />
    </main>
  );
}
