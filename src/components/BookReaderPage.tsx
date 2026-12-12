import { useEffect, useRef, useState } from 'react';
import type { BookPage } from '../types';
import {
  BookmarkIcon,
  BookmarksShelfIcon,
  FeatherIcon,
  ImageSaveIcon,
  MenuIcon,
  ShuffleIcon,
} from './Icons';

interface BookReaderPageProps {
  page: BookPage;
  totalThoughts: number;
  totalPeople: number;
  isLastPage: boolean;
  isSaved: boolean;
  isMobile?: boolean;
  canRandom?: boolean;
  isExportingImage?: boolean;
  onToggleSave: () => void;
  onContinueWriting: () => void;
  onRandom?: () => void;
  onExportImage?: () => void;
  onOpenSaved?: () => void;
}

export function splitParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

export function formatAttribution(author: string | null): string {
  return author ? `— ${author}` : '— Anonymous';
}

export function BookReaderPage({
  page,
  totalThoughts,
  totalPeople,
  isLastPage,
  isSaved,
  isMobile = false,
  canRandom = true,
  isExportingImage = false,
  onToggleSave,
  onContinueWriting,
  onRandom,
  onExportImage,
  onOpenSaved,
}: BookReaderPageProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuWrapRef = useRef<HTMLDivElement | null>(null);
  const paragraphs = splitParagraphs(page.content);

  useEffect(() => {
    if (!menuOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        menuWrapRef.current &&
        !menuWrapRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  return (
    <div className="entry-shell">
      {isMobile && (
        <div className="mobile-thought-top" ref={menuWrapRef}>
          <button
            type="button"
            className={`quiet-action mobile-menu-trigger${menuOpen ? ' is-active' : ''}`}
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label="Thought menu"
          >
            <MenuIcon />
          </button>

          {menuOpen && (
            <div className="mobile-thought-menu" role="menu" aria-label="Thought options">
              {onExportImage && (
                <button
                  type="button"
                  role="menuitem"
                  className="mobile-menu-item"
                  disabled={isExportingImage}
                  onClick={() => {
                    setMenuOpen(false);
                    onExportImage();
                  }}
                >
                  <ImageSaveIcon />
                  <span>Save image</span>
                </button>
              )}
              {onOpenSaved && (
                <button
                  type="button"
                  role="menuitem"
                  className="mobile-menu-item"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenSaved();
                  }}
                >
                  <BookmarksShelfIcon />
                  <span>Saved</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      <div className="entry-eyebrow">
        <span className="collection-tally">
          <span className="tally-mark" aria-hidden="true">
            ✦
          </span>
          <span className="tally-count">{totalThoughts}</span>{' '}
          {totalThoughts === 1 ? 'thought' : 'thoughts'} from{' '}
          <span className="tally-count">{totalPeople}</span>{' '}
          {totalPeople === 1 ? 'person' : 'people'}
        </span>

        {isMobile ? (
          <button
            type="button"
            className={`quiet-action${isSaved ? ' is-active' : ''}`}
            onClick={onToggleSave}
            aria-pressed={isSaved}
            aria-label={isSaved ? 'Remove from saved' : 'Save this thought'}
          >
            <BookmarkIcon filled={isSaved} />
            <span>{isSaved ? 'Saved' : 'Save'}</span>
          </button>
        ) : (
          isLastPage && <span className="entry-badge">Latest</span>
        )}
      </div>

      <article className="prose" aria-label="Shared thought">
        {paragraphs.map((paragraph, idx) => (
          <p key={idx}>{paragraph}</p>
        ))}
      </article>

      <div className="entry-meta-row">
        {isMobile ? (
          <>
            <button
              type="button"
              className="quiet-action"
              onClick={onContinueWriting}
              aria-label="Write your own thought"
            >
              <FeatherIcon />
              <span>Write your own</span>
            </button>
            <p className="page-attribution">{formatAttribution(page.author)}</p>
          </>
        ) : (
          <>
            <p className="page-attribution">{formatAttribution(page.author)}</p>

            <div className="entry-actions" aria-label="Thought actions">
              <button
                type="button"
                className={`quiet-action${isSaved ? ' is-active' : ''}`}
                onClick={onToggleSave}
                aria-pressed={isSaved}
                aria-label={isSaved ? 'Remove from saved' : 'Save this thought'}
              >
                <BookmarkIcon filled={isSaved} />
                <span>{isSaved ? 'Saved' : 'Save'}</span>
              </button>

              <button
                type="button"
                className="quiet-action"
                onClick={onContinueWriting}
                aria-label="Write your own thought"
              >
                <FeatherIcon />
                <span>Write your own</span>
              </button>
            </div>
          </>
        )}
      </div>

      {isMobile && onRandom && (
        <div className="mobile-random-row">
          <button
            type="button"
            className="quiet-action"
            onClick={onRandom}
            disabled={!canRandom}
            aria-label="Read a random thought"
          >
            <ShuffleIcon />
            <span>Random</span>
          </button>
        </div>
      )}

      {isLastPage && (
        <section className="continue-section" aria-label="Add your own thought">
          <hr className="continue-divider" />
          <div className="continue-row">
            <p className="continue-cue">
              Have a line worth leaving behind?
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={onContinueWriting}
            >
              <FeatherIcon />
              <span>Continue writing</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
