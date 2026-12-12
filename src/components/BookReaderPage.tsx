import type { BookPage } from '../types';
import {
  BookmarkIcon,
  BookmarksShelfIcon,
  FeatherIcon,
  ImageSaveIcon,
  ShuffleIcon,
} from './Icons';

interface BookReaderPageProps {
  page: BookPage;
  pageIndex?: number;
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
  onJumpToPage?: (index: number) => void;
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
  pageIndex = 0,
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
  onJumpToPage,
}: BookReaderPageProps) {
  const paragraphs = splitParagraphs(page.content);

  return (
    <div className="entry-shell">
      <div className="entry-main">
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
            <div className="mobile-eyebrow-actions" aria-label="Thought actions">
              {onOpenSaved && (
                <button
                  type="button"
                  className="quiet-action mobile-icon-btn"
                  onClick={onOpenSaved}
                  aria-label="Open saved thoughts"
                  title="Saved"
                >
                  <BookmarksShelfIcon />
                </button>
              )}

              {onExportImage && (
                <button
                  type="button"
                  className="quiet-action mobile-icon-btn"
                  onClick={onExportImage}
                  disabled={isExportingImage}
                  aria-label="Save thought as image"
                  title="Save image"
                >
                  <ImageSaveIcon />
                </button>
              )}

              <button
                type="button"
                className={`quiet-action mobile-icon-btn${isSaved ? ' is-active' : ''}`}
                onClick={onToggleSave}
                aria-pressed={isSaved}
                aria-label={isSaved ? 'Remove from saved' : 'Save this thought'}
                title={isSaved ? 'Saved' : 'Save'}
              >
                <BookmarkIcon filled={isSaved} />
              </button>
            </div>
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

      {isMobile && onJumpToPage && totalThoughts > 1 && (
        <div className="mobile-bottom-trail" aria-label="Scroll navigation">
          <div className="mobile-progress-dots" role="tablist" aria-label="Jump to thought">
            {Array.from({ length: totalThoughts }, (_, dotIdx) => (
              <button
                key={dotIdx}
                type="button"
                role="tab"
                aria-selected={dotIdx === pageIndex}
                aria-label={`Thought ${dotIdx + 1} of ${totalThoughts}`}
                className={`mobile-progress-dot${dotIdx === pageIndex ? ' is-active' : ''}`}
                onClick={() => onJumpToPage(dotIdx)}
              />
            ))}
          </div>

          <div className="mobile-trail-nav">
            {pageIndex > 0 ? (
              <button
                type="button"
                className="quiet-action mobile-trail-cue"
                onClick={() => onJumpToPage(pageIndex - 1)}
              >
                <span>↑ Earlier</span>
              </button>
            ) : (
              <span />
            )}

            {!isLastPage && (
              <button
                type="button"
                className="quiet-action mobile-trail-cue"
                onClick={() => onJumpToPage(pageIndex + 1)}
              >
                <span>Next thought ↓</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
