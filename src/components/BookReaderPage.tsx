import { useState } from 'react';
import type { BookPage } from '../types';
import {
  BookmarkIcon,
  BookmarksShelfIcon,
  FeatherIcon,
  ImageSaveIcon,
  ShuffleIcon,
} from './Icons';
import { AnimatedNumber, TextSwap } from './MotionPrimitives';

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
  const [likePulseKey, setLikePulseKey] = useState(0);
  const paragraphs = splitParagraphs(page.content);

  const handleToggleLike = () => {
    if (!isSaved) {
      setLikePulseKey((prev) => prev + 1);
    }
    onToggleSave();
  };

  return (
    <div className="entry-shell">
      <div className="entry-main">
        <div className="entry-eyebrow">
          {isMobile ? (
            <span className="mobile-quote-mark" aria-hidden="true">
              “
            </span>
          ) : (
            <span className="collection-tally">
              <span className="tally-mark" aria-hidden="true">
                ✦
              </span>
              <AnimatedNumber value={totalThoughts} className="tally-count" />{' '}
              {totalThoughts === 1 ? 'thought' : 'thoughts'} from{' '}
              <AnimatedNumber value={totalPeople} className="tally-count" />{' '}
              {totalPeople === 1 ? 'person' : 'people'}
            </span>
          )}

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
                className={`quiet-action mobile-icon-btn motion-like-btn${isSaved ? ' is-active' : ''}`}
                onClick={handleToggleLike}
                aria-pressed={isSaved}
                aria-label={isSaved ? 'Remove from saved' : 'Save this thought'}
                title={isSaved ? 'Saved' : 'Save'}
              >
                <span className="motion-like-icon-wrap">
                  <BookmarkIcon filled={isSaved} />
                  {likePulseKey > 0 && isSaved && (
                    <span
                      key={likePulseKey}
                      className="motion-like-burst"
                      aria-hidden="true"
                    />
                  )}
                </span>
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
                className="quiet-action motion-learn-more"
                onClick={onContinueWriting}
                aria-label="Write your own thought"
              >
                <FeatherIcon />
                <span className="motion-learn-label">Write your own</span>
              </button>
              <p className="page-attribution">{formatAttribution(page.author)}</p>
            </>
          ) : (
            <>
              <p className="page-attribution">{formatAttribution(page.author)}</p>

              <div className="entry-actions" aria-label="Thought actions">
                <button
                  type="button"
                  className={`quiet-action motion-like-btn${isSaved ? ' is-active' : ''}`}
                  onClick={handleToggleLike}
                  aria-pressed={isSaved}
                  aria-label={isSaved ? 'Remove from saved' : 'Save this thought'}
                >
                  <span className="motion-like-icon-wrap">
                    <BookmarkIcon filled={isSaved} />
                    {likePulseKey > 0 && isSaved && (
                      <span
                        key={likePulseKey}
                        className="motion-like-burst"
                        aria-hidden="true"
                      />
                    )}
                  </span>
                  <TextSwap text={isSaved ? 'Saved' : 'Save'} />
                </button>

                <button
                  type="button"
                  className="quiet-action motion-learn-more"
                  onClick={onContinueWriting}
                  aria-label="Write your own thought"
                >
                  <FeatherIcon />
                  <span className="motion-learn-label">Write your own</span>
                </button>
              </div>
            </>
          )}
        </div>

        {isLastPage && (
          <section className="continue-section" aria-label="Add your own thought">
            <hr className="continue-divider" />
            <div className="continue-row">
              <p className="continue-cue">
                Have a line worth leaving behind?
              </p>
              <button
                type="button"
                className="btn btn-primary motion-organic-shimmer"
                onClick={onContinueWriting}
              >
                <FeatherIcon />
                <span>Continue writing</span>
              </button>
            </div>
          </section>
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
    </div>
  );
}
