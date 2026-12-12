import { useCallback, useEffect, useRef, useState } from 'react';
import { BookLandingPage } from './components/BookLandingPage';
import { BookPreviewPage } from './components/BookPreviewPage';
import { BookReaderPage } from './components/BookReaderPage';
import { BookWritePage } from './components/BookWritePage';
import { DeskAmbientCanvas } from './components/DeskAmbientCanvas';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BookmarksShelfIcon,
  EthoughtnerLogo,
  ImageSaveIcon,
  MoonIcon,
  ShuffleIcon,
  SoundOffIcon,
  SoundOnIcon,
  SunIcon,
  XIcon,
} from './components/Icons';
import {
  ConfettiBurst,
  IconSwap,
  TextSwap,
  ToastStack,
  type ToastItem,
} from './components/MotionPrimitives';
import { SavedThoughtsDrawer } from './components/SavedThoughtsDrawer';
import { INITIAL_PAGES, SITE_TITLE } from './data/samplePages';
import type { BookMode, BookPage, TurnDirection } from './types';
import { exportThoughtAsImage, type ThemeMode } from './utils/exportThoughtImage';
import { playPageTurnSound } from './utils/pageSound';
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

function countContributors(pages: BookPage[]): number {
  const named = new Set<string>();
  let anonymousCount = 0;

  for (const page of pages) {
    const trimmed = page.author?.trim();
    if (trimmed) {
      named.add(trimmed.toLowerCase());
    } else {
      anonymousCount += 1;
    }
  }

  return named.size + anonymousCount;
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

  const toastTimersRef = useRef<Record<number, number>>({});
  const nextToastIdRef = useRef(1);
  const scrollIdleTimerRef = useRef<number | null>(null);
  const mobileFeedRef = useRef<HTMLDivElement | null>(null);
  const programmaticScrollUntilRef = useRef<number>(0);
  const [writeReturnMode, setWriteReturnMode] = useState<'landing' | 'read'>('read');

  const totalPages = pages.length;
  const totalPeople = countContributors(pages);
  const currentPage = pages[currentIndex];
  const isFirstPage = currentIndex === 0;
  const isLastPage = currentIndex === totalPages - 1;
  const resolvedAuthor = isAnonymous ? null : authorName.trim() || null;
  const savedIdSet = new Set(savedPages.map((item) => item.id));
  const isCurrentSaved = mode === 'read' && savedIdSet.has(currentPage.id);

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
        playPageTurnSound(direction);
      }
      setTransitionState((prev) => ({
        key: (prev?.key ?? 0) + 1,
        direction,
      }));
    },
    [soundEnabled]
  );

  const scrollMobileFeedToIndex = useCallback(
    (index: number, behavior: ScrollBehavior = 'smooth') => {
      const feed = mobileFeedRef.current;
      if (!feed) return;
      const targetEl = feed.children.item(index) as HTMLElement | null;
      if (!targetEl) return;
      programmaticScrollUntilRef.current = performance.now() + 650;
      targetEl.scrollIntoView({ behavior, block: 'start' });
    },
    []
  );

  // Align mobile feed scroll position when returning to read mode or switching to mobile
  useEffect(() => {
    if (isMobile && mode === 'read') {
      const id = window.requestAnimationFrame(() => {
        scrollMobileFeedToIndex(currentIndex, 'instant' as ScrollBehavior);
      });
      return () => window.cancelAnimationFrame(id);
    }
  }, [isMobile, mode, scrollMobileFeedToIndex]);

  const handleMobileFeedScroll = useCallback(() => {
    const feed = mobileFeedRef.current;
    if (!feed || feed.clientHeight <= 0) return;

    const rawIndex = Math.round(feed.scrollTop / feed.clientHeight);
    const nextIndex = Math.max(0, Math.min(totalPages - 1, rawIndex));

    if (nextIndex !== currentIndex) {
      const now = performance.now();
      if (now > programmaticScrollUntilRef.current && soundEnabled) {
        playPageTurnSound(nextIndex > currentIndex ? 'forward' : 'backward');
      }
      setCurrentIndex(nextIndex);
    }
  }, [totalPages, currentIndex, soundEnabled]);

  const goToPrevious = useCallback(() => {
    if (isFirstPage) return;
    setIsGalleryEntering(false);
    triggerTransition('backward');
    setCurrentIndex((prev) => Math.max(0, prev - 1));
  }, [isFirstPage, triggerTransition]);

  const goToNext = useCallback(() => {
    if (isLastPage) return;
    setIsGalleryEntering(false);
    triggerTransition('forward');
    setCurrentIndex((prev) => Math.min(totalPages - 1, prev + 1));
  }, [isLastPage, totalPages, triggerTransition]);

  const goToRandom = useCallback(() => {
    if (totalPages <= 1) return;
    setIsGalleryEntering(false);
    const offset = 1 + Math.floor(Math.random() * (totalPages - 1));
    const nextIndex = (currentIndex + offset) % totalPages;
    const direction: TurnDirection =
      nextIndex > currentIndex ? 'forward' : 'backward';
    setWormsignTrigger((prev) => prev + 1);
    triggerTransition(direction);
    setCurrentIndex(nextIndex);
    if (isMobile) {
      scrollMobileFeedToIndex(nextIndex, 'smooth');
    }
  }, [totalPages, currentIndex, triggerTransition, isMobile, scrollMobileFeedToIndex]);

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

  const handleOpenPreview = () => {
    triggerTransition('forward');
    setMode('preview');
  };

  const handleBackToEdit = () => {
    triggerTransition('backward');
    setMode('write');
  };

  const handlePublishPage = () => {
    const cleaned = draftContent.trim();
    if (!cleaned) return;

    triggerTransition('forward');

    const newPage: BookPage = {
      id: `entry-${Date.now()}`,
      content: cleaned,
      author: resolvedAuthor,
    };

    const nextIndex = pages.length;
    setPages((prev) => [...prev, newPage]);
    setCurrentIndex(nextIndex);
    setDraftContent('');
    setAuthorName('');
    setIsAnonymous(true);
    setMode('read');
    setConfettiKey((prev) => prev + 1);
    showToast('Thought shared', 'success');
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
      if (isMobile) {
        window.requestAnimationFrame(() =>
          scrollMobileFeedToIndex(existingIndex, 'smooth')
        );
      }
    } else {
      const nextIndex = pages.length;
      triggerTransition('forward');
      setPages((prev) => [...prev, saved]);
      setMode('read');
      setCurrentIndex(nextIndex);
      if (isMobile) {
        window.requestAnimationFrame(() =>
          scrollMobileFeedToIndex(nextIndex, 'smooth')
        );
      }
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
    transitionState?.direction === 'forward'
      ? 'thought-enter-forward'
      : transitionState?.direction === 'backward'
        ? 'thought-enter-backward'
        : '';

  return (
    <main className={`desk${mode === 'landing' ? ' desk--landing' : ''}`}>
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

        <div className="top-utilities" aria-label="Site utilities">
          {!isMobile && mode === 'read' && (
            <button
              type="button"
              className="desk-pill desk-pill--accent"
              onClick={handleExportImage}
              disabled={isExportingImage}
              aria-label="Save thought as image"
            >
              <ImageSaveIcon />
              <TextSwap
                text={isExportingImage ? 'Saving…' : 'Save image'}
                className={isExportingImage ? 'shimmer-text' : ''}
              />
            </button>
          )}

          {!isMobile && (
            <button
              type="button"
              className="desk-pill"
              onClick={() => setIsSavedDrawerOpen(true)}
              aria-label="Open saved thoughts"
            >
              <BookmarksShelfIcon />
              <span>Saved</span>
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
        </div>
      </header>

      {/* Center reading / writing stage */}
      {mode === 'landing' ? (
        <BookLandingPage
          onStartReading={handleStartReading}
          onStartWriting={handleOpenWrite}
        />
      ) : (
        <div className="stage-center">
          {isMobile && mode === 'read' ? (
            <div
              ref={mobileFeedRef}
              className={`mobile-scroll-feed${isGalleryEntering ? ' gallery-enter' : ''}`}
              onScroll={handleMobileFeedScroll}
              aria-label="Scroll through thoughts"
            >
              {pages.map((pageItem, idx) => (
                <section key={pageItem.id} className="mobile-snap-page">
                  <BookReaderPage
                    page={pageItem}
                    totalThoughts={totalPages}
                    totalPeople={totalPeople}
                    isLastPage={idx === totalPages - 1}
                    isSaved={savedIdSet.has(pageItem.id)}
                    isMobile
                    canRandom={totalPages > 1}
                    isExportingImage={isExportingImage}
                    onToggleSave={() => handleToggleSavePage(pageItem)}
                    onContinueWriting={handleOpenWrite}
                    onRandom={goToRandom}
                    onExportImage={() => {
                      void (async () => {
                        if (isExportingImage) return;
                        setIsExportingImage(true);
                        try {
                          await exportThoughtAsImage(pageItem, idx + 1, theme);
                          showToast('Saved image card', 'success');
                        } finally {
                          setIsExportingImage(false);
                        }
                      })();
                    }}
                    onOpenSaved={() => setIsSavedDrawerOpen(true)}
                  />
                </section>
              ))}
            </div>
          ) : (
            <section
              key={transitionState?.key ?? 0}
              className={`thought-canvas${mode === 'read' && isGalleryEntering ? ' gallery-enter' : ''} ${motionClass}`.trim()}
              aria-live="polite"
            >
              {mode === 'read' && (
                <BookReaderPage
                  page={currentPage}
                  totalThoughts={totalPages}
                  totalPeople={totalPeople}
                  isLastPage={isLastPage}
                  isSaved={isCurrentSaved}
                  onToggleSave={() => handleToggleSavePage(currentPage)}
                  onContinueWriting={handleOpenWrite}
                />
              )}

              {mode === 'write' && (
                <BookWritePage
                  totalThoughts={totalPages}
                  content={draftContent}
                  isAnonymous={isAnonymous}
                  authorName={authorName}
                  backLabel={writeReturnMode === 'landing' ? 'Back' : 'Back to reading'}
                  onChangeContent={setDraftContent}
                  onChangeAnonymous={setIsAnonymous}
                  onChangeAuthorName={setAuthorName}
                  onCancel={handleCancelWrite}
                  onPreview={handleOpenPreview}
                />
              )}

              {mode === 'preview' && (
                <BookPreviewPage
                  content={draftContent}
                  author={resolvedAuthor}
                  onEdit={handleBackToEdit}
                  onPublish={handlePublishPage}
                />
              )}
            </section>
          )}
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

      {/* Bottom navigation footer */}
      {mode !== 'landing' && (
        <footer className="stage-footer">
          {mode === 'read' && !isMobile && (
            <nav className="page-nav" aria-label="Entry navigation">
              <button
                type="button"
                className="nav-btn motion-learn-more motion-learn-more--left"
                onClick={goToPrevious}
                disabled={isFirstPage}
                aria-label="Previous entry"
              >
                <ArrowLeftIcon />
                <span className="motion-learn-label">Previous</span>
              </button>

              <button
                type="button"
                className="nav-btn nav-btn--random"
                onClick={goToRandom}
                disabled={totalPages <= 1}
                aria-label="Read a random entry"
              >
                <ShuffleIcon />
                <span>Random</span>
              </button>

              <button
                type="button"
                className="nav-btn motion-learn-more"
                onClick={goToNext}
                disabled={isLastPage}
                aria-label="Next entry"
              >
                <span className="motion-learn-label">Next</span>
                <ArrowRightIcon />
              </button>
            </nav>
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
