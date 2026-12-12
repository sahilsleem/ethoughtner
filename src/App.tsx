import { useCallback, useEffect, useRef, useState } from 'react';
import { BookPreviewPage } from './components/BookPreviewPage';
import { BookReaderPage } from './components/BookReaderPage';
import { BookWritePage } from './components/BookWritePage';
import { DeskAmbientCanvas } from './components/DeskAmbientCanvas';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BookmarksShelfIcon,
  ImageSaveIcon,
  MoonIcon,
  ShuffleIcon,
  SoundOffIcon,
  SoundOnIcon,
  SunIcon,
  XIcon,
} from './components/Icons';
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
  const [mode, setMode] = useState<BookMode>('read');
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
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [wormsignTrigger, setWormsignTrigger] = useState(0);

  // Temporary local draft state — anonymous by default
  const [draftContent, setDraftContent] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [authorName, setAuthorName] = useState('');

  const toastTimerRef = useRef<number | null>(null);

  const totalPages = pages.length;
  const totalPeople = countContributors(pages);
  const currentPage = pages[currentIndex];
  const isFirstPage = currentIndex === 0;
  const isLastPage = currentIndex === totalPages - 1;
  const resolvedAuthor = isAnonymous ? null : authorName.trim() || null;
  const isCurrentSaved =
    mode === 'read' && savedPages.some((item) => item.id === currentPage.id);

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
      metaTheme.setAttribute('content', theme === 'dark' ? '#1d1915' : '#f5ecdc');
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
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2200);
  }, []);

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

  const goToPrevious = useCallback(() => {
    if (isFirstPage) return;
    triggerTransition('backward');
    setCurrentIndex((prev) => Math.max(0, prev - 1));
  }, [isFirstPage, triggerTransition]);

  const goToNext = useCallback(() => {
    if (isLastPage) return;
    triggerTransition('forward');
    setCurrentIndex((prev) => Math.min(totalPages - 1, prev + 1));
  }, [isLastPage, totalPages, triggerTransition]);

  const goToRandom = useCallback(() => {
    if (totalPages <= 1) return;
    const offset = 1 + Math.floor(Math.random() * (totalPages - 1));
    const nextIndex = (currentIndex + offset) % totalPages;
    const direction: TurnDirection =
      nextIndex > currentIndex ? 'forward' : 'backward';
    setWormsignTrigger((prev) => prev + 1);
    triggerTransition(direction);
    setCurrentIndex(nextIndex);
  }, [totalPages, currentIndex, triggerTransition]);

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

  const handleOpenWrite = () => {
    triggerTransition('forward');
    setMode('write');
  };

  const handleCancelWrite = () => {
    triggerTransition('backward');
    setMode('read');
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
  };

  const handleToggleSaveCurrent = () => {
    if (mode !== 'read') return;
    if (isCurrentSaved) {
      setSavedPages((prev) => prev.filter((item) => item.id !== currentPage.id));
      showToast('Removed from saved');
    } else {
      setSavedPages((prev) => [currentPage, ...prev]);
      showToast('Entry saved');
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

  const handleExportImage = async () => {
    if (mode !== 'read' || isExportingImage) return;
    setIsExportingImage(true);
    try {
      await exportThoughtAsImage(currentPage, currentIndex + 1, theme);
      showToast('Saved image card');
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
    <main className="desk">
      <DeskAmbientCanvas theme={theme} wormsignTrigger={wormsignTrigger} />

      {toastMessage && (
        <div className="desk-toast" role="status" aria-live="polite">
          {toastMessage}
        </div>
      )}

      {/* Top minimal editorial header */}
      <header className="site-header">
        <button
          type="button"
          className="site-wordmark"
          onClick={() => {
            if (mode !== 'read') {
              triggerTransition('backward');
              setMode('read');
            } else if (currentIndex !== 0) {
              triggerTransition('backward');
              setCurrentIndex(0);
            }
          }}
        >
          {SITE_TITLE}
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
              <span>Save image</span>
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
            {soundEnabled ? <SoundOnIcon /> : <SoundOffIcon />}
          </button>

          <button
            type="button"
            className="desk-pill desk-pill--icon"
            onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
            aria-pressed={theme === 'dark'}
            aria-label={theme === 'dark' ? 'Switch to daylight mode' : 'Switch to night mode'}
            title={theme === 'dark' ? 'Daylight mode' : 'Night mode'}
          >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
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
      <div className="stage-center">
        <section
          key={transitionState?.key ?? 0}
          className={`thought-canvas ${motionClass}`.trim()}
          aria-live="polite"
        >
          {mode === 'read' && (
            <BookReaderPage
              page={currentPage}
              totalThoughts={totalPages}
              totalPeople={totalPeople}
              isLastPage={isLastPage}
              isSaved={isCurrentSaved}
              onToggleSave={handleToggleSaveCurrent}
              onContinueWriting={handleOpenWrite}
            />
          )}

          {mode === 'write' && (
            <BookWritePage
              totalThoughts={totalPages}
              content={draftContent}
              isAnonymous={isAnonymous}
              authorName={authorName}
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
      </div>

      {/* Bottom sequential & random navigation */}
      <footer className="stage-footer">
        {mode === 'read' && (
          <nav className="page-nav" aria-label="Entry navigation">
            <button
              type="button"
              className="nav-btn"
              onClick={goToPrevious}
              disabled={isFirstPage}
              aria-label="Previous entry"
            >
              <ArrowLeftIcon />
              <span>Previous</span>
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
              className="nav-btn"
              onClick={goToNext}
              disabled={isLastPage}
              aria-label="Next entry"
            >
              <span>Next</span>
              <ArrowRightIcon />
            </button>
          </nav>
        )}

        {isMobile && (
          <div className="mobile-utility-row" aria-label="Thought tools">
            {mode === 'read' && (
              <button
                type="button"
                className="mobile-utility-btn"
                onClick={handleExportImage}
                disabled={isExportingImage}
                aria-label="Save thought as image"
              >
                <ImageSaveIcon />
                <span>Save image</span>
              </button>
            )}
            <button
              type="button"
              className="mobile-utility-btn"
              onClick={() => setIsSavedDrawerOpen(true)}
              aria-label="Open saved thoughts"
            >
              <BookmarksShelfIcon />
              <span>Saved</span>
            </button>
          </div>
        )}
      </footer>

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
