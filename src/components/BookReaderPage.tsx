import { useLayoutEffect, useRef, useState } from 'react';
import type { BookPage, TurnDirection } from '../types';
import {
  BookmarkIcon,
  BookmarksShelfIcon,
  FeatherIcon,
  ImageSaveIcon,
  ShuffleIcon,
} from './Icons';

interface BookReaderPageProps {
  page: BookPage;
  previousPage?: BookPage | null;
  nextPage?: BookPage | null;
  isLastPage: boolean;
  isSaved: boolean;
  isMobile?: boolean;
  canRandom?: boolean;
  isExportingImage?: boolean;
  transitionKey?: number;
  transitionDirection?: TurnDirection | null;
  onToggleSave: () => void;
  onContinueWriting: () => void;
  onSelectPrevious?: () => void;
  onSelectNext?: () => void;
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

function getPeekExcerpt(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

export function BookReaderPage({
  page,
  previousPage = null,
  nextPage = null,
  isLastPage,
  isSaved,
  isMobile = false,
  canRandom = true,
  isExportingImage = false,
  transitionKey = 0,
  transitionDirection = null,
  onToggleSave,
  onContinueWriting,
  onSelectPrevious,
  onSelectNext,
  onRandom,
  onExportImage,
  onOpenSaved,
}: BookReaderPageProps) {
  const [likePulseKey, setLikePulseKey] = useState(0);
  const [outgoingCard, setOutgoingCard] = useState<{
    page: BookPage;
    direction: TurnDirection;
    key: number;
  } | null>(null);
  const [activeAnim, setActiveAnim] = useState<{
    direction: TurnDirection;
    key: number;
  } | null>(null);
  const lastRenderedRef = useRef<BookPage>(page);
  const cleanupTimerRef = useRef<number | null>(null);

  useLayoutEffect(() => {
    if (lastRenderedRef.current.id === page.id) return;

    const dir: TurnDirection = transitionDirection ?? 'forward';
    const animKey = transitionKey || Date.now();
    const prevPageSnapshot = lastRenderedRef.current;

    lastRenderedRef.current = page;
    setOutgoingCard({ page: prevPageSnapshot, direction: dir, key: animKey });
    setActiveAnim({ direction: dir, key: animKey });

    if (cleanupTimerRef.current !== null) {
      window.clearTimeout(cleanupTimerRef.current);
    }
    cleanupTimerRef.current = window.setTimeout(() => {
      setOutgoingCard(null);
      cleanupTimerRef.current = null;
    }, 520);
  }, [page, transitionKey, transitionDirection]);

  useLayoutEffect(() => {
    return () => {
      if (cleanupTimerRef.current !== null) {
        window.clearTimeout(cleanupTimerRef.current);
      }
    };
  }, []);

  const paragraphs = splitParagraphs(page.content);

  const handleToggleLike = () => {
    if (!isSaved) {
      setLikePulseKey((prev) => prev + 1);
    }
    onToggleSave();
  };

  const prevPreviewText = previousPage
    ? getPeekExcerpt(previousPage.content)
    : 'Shared quietly without accounts, names, or anything left behind.';
  const prevAttribution = previousPage
    ? formatAttribution(previousPage.author)
    : '— ethoughtner';

  const nextPreviewText = nextPage
    ? getPeekExcerpt(nextPage.content)
    : 'Have a line worth leaving behind? Leave a thought anonymously.';

  const renderPrevPeek = () => {
    const inner = (
      <>
        <p className="deck-peek-blur">{prevPreviewText}</p>
        <span className="deck-peek-sign">{prevAttribution}</span>
      </>
    );

    const peekAnimClass = activeAnim
      ? ` deck-peek-anim--${activeAnim.direction}`
      : '';

    if (previousPage && onSelectPrevious) {
      return (
        <button
          key={`prev-${activeAnim?.key ?? 0}`}
          type="button"
          className={`deck-peek deck-peek--prev is-interactive${peekAnimClass}`}
          onClick={onSelectPrevious}
          aria-label="Read previous thought"
        >
          {inner}
        </button>
      );
    }

    return (
      <div
        key={`prev-${activeAnim?.key ?? 0}`}
        className={`deck-peek deck-peek--prev is-placeholder${peekAnimClass}`}
        aria-hidden="true"
      >
        {inner}
      </div>
    );
  };

  const renderNextPeek = () => {
    const label = nextPage
      ? 'Read next thought'
      : 'Write your own thought';
    const inner = (
      <>
        <span className="deck-wax-seal" aria-hidden="true">
          <span>★</span>
        </span>
        <p className="deck-peek-next-text">{nextPreviewText}</p>
      </>
    );

    const peekAnimClass = activeAnim
      ? ` deck-peek-anim--${activeAnim.direction}`
      : '';

    if (onSelectNext) {
      return (
        <button
          key={`next-${activeAnim?.key ?? 0}`}
          type="button"
          className={`deck-peek deck-peek--next is-interactive${peekAnimClass}`}
          onClick={onSelectNext}
          aria-label={label}
        >
          {inner}
        </button>
      );
    }

    return (
      <div
        key={`next-${activeAnim?.key ?? 0}`}
        className={`deck-peek deck-peek--next${peekAnimClass}`}
        aria-hidden="true"
      >
        {inner}
      </div>
    );
  };

  const activeAnimClass = activeAnim
    ? ` is-entering-${activeAnim.direction}`
    : '';

  return (
    <div className="entry-shell entry-shell--deck">
      <div className="thought-deck">
        {renderPrevPeek()}

        <div className="thought-deck-center">
          {outgoingCard && (
            <div
              key={`out-${outgoingCard.key}`}
              className={`entry-main thought-letter-sheet thought-letter-sheet--deck is-outgoing-${outgoingCard.direction}`}
              aria-hidden="true"
            >
              <div className="entry-eyebrow">
                <span
                  className={isMobile ? 'mobile-quote-mark' : 'desktop-quote-mark'}
                >
                  “
                </span>
              </div>

              <article className="prose">
                {splitParagraphs(outgoingCard.page.content).map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </article>

              <div className="entry-meta-row">
                <p className="page-attribution">
                  {formatAttribution(outgoingCard.page.author)}
                </p>
              </div>
            </div>
          )}

          <div
            key={`active-${activeAnim?.key ?? 0}`}
            className={`entry-main thought-letter-sheet thought-letter-sheet--deck${activeAnimClass}`}
          >
            <div className="entry-eyebrow">
            <span
              className={isMobile ? 'mobile-quote-mark' : 'desktop-quote-mark'}
              aria-hidden="true"
            >
              “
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
              <div className="desktop-eyebrow-actions" aria-label="Thought actions">
                {onExportImage && (
                  <button
                    type="button"
                    className="quiet-action desktop-icon-btn"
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
                  className={`quiet-action desktop-icon-btn motion-like-btn${isSaved ? ' is-active' : ''}`}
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
            )}
          </div>

          <article className="prose" aria-label="Shared thought">
            {paragraphs.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </article>

          <div className="entry-meta-row">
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
          </div>

            {isLastPage && (
              <section className="continue-section" aria-label="Add your own thought">
                <hr className="continue-divider" />
                <div className="continue-row">
                  <button
                    type="button"
                    className="btn btn-primary btn-compact motion-organic-shimmer"
                    onClick={onContinueWriting}
                  >
                    <FeatherIcon />
                    <span>Continue writing</span>
                  </button>
                </div>
              </section>
            )}
          </div>
        </div>

        {renderNextPeek()}
      </div>

      {onRandom && (
        <div className={isMobile ? 'mobile-random-row' : 'desktop-random-row'}>
          <button
            type="button"
            className={`owl-btn owl-btn--outline-soft ${isMobile ? 'mobile-random-pill' : 'desktop-random-pill'}`}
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
