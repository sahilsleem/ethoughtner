import { useState, type FormEvent } from 'react';
import { ArrowLeftIcon } from './Icons';
import { AnimatedCheckbox, AnimatedNumber } from './MotionPrimitives';

interface BookWritePageProps {
  totalThoughts: number;
  content: string;
  isAnonymous: boolean;
  authorName: string;
  backLabel?: string;
  onChangeContent: (value: string) => void;
  onChangeAnonymous: (anonymous: boolean) => void;
  onChangeAuthorName: (name: string) => void;
  onCancel: () => void;
  onPreview: () => void;
}

export function BookWritePage({
  totalThoughts,
  content,
  isAnonymous,
  authorName,
  backLabel = 'Back to reading',
  onChangeContent,
  onChangeAnonymous,
  onChangeAuthorName,
  onCancel,
  onPreview,
}: BookWritePageProps) {
  const [showNameHint, setShowNameHint] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  const trimmedContent = content.trim();
  const trimmedAuthor = authorName.trim();
  const wordCount = trimmedContent ? trimmedContent.split(/\s+/).length : 0;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!trimmedContent) return;

    if (!isAnonymous && !trimmedAuthor) {
      setShowNameHint(true);
      setShakeKey((prev) => prev + 1);
      return;
    }

    setShowNameHint(false);
    onPreview();
  };

  return (
    <div className="entry-shell entry-shell--write">
      <div className="entry-eyebrow">
        <button
          type="button"
          className="running-back motion-learn-more motion-learn-more--left"
          onClick={onCancel}
        >
          <ArrowLeftIcon />
          <span className="motion-learn-label">{backLabel}</span>
        </button>
        <span className="collection-tally">
          Adding to <AnimatedNumber value={totalThoughts} className="tally-count" />{' '}
          {totalThoughts === 1 ? 'thought' : 'thoughts'}
        </span>
      </div>

      <form className="write-form" onSubmit={handleSubmit}>
        <label htmlFor="page-draft" hidden>
          Write a thought
        </label>
        <textarea
          id="page-draft"
          className="write-textarea"
          value={content}
          onChange={(e) => onChangeContent(e.target.value)}
          placeholder="Write an observation, a small truth, or something worth keeping—no accounts, no tracking…"
          autoFocus
        />

        <div className="write-colophon">
          <div className="author-row">
            <div className="author-toggle" role="group" aria-label="Attribution">
              <button
                type="button"
                className={`author-toggle-btn${isAnonymous ? ' is-active' : ''}`}
                onClick={() => {
                  onChangeAnonymous(true);
                  setShowNameHint(false);
                }}
              >
                Anonymous
              </button>
              <button
                type="button"
                className={`author-toggle-btn${!isAnonymous ? ' is-active' : ''}`}
                onClick={() => {
                  onChangeAnonymous(false);
                  setShowNameHint(false);
                }}
              >
                Pen name
              </button>
            </div>

            {isAnonymous ? (
              <AnimatedCheckbox
                checked={isAnonymous}
                label="Keep anonymous · no tracking"
                onChange={(next) => {
                  onChangeAnonymous(next);
                  setShowNameHint(false);
                }}
              />
            ) : (
              <div
                key={shakeKey}
                className={`author-input-wrap${showNameHint && shakeKey > 0 ? ' is-error-shake' : ''}`}
              >
                <input
                  type="text"
                  className={`author-input${showNameHint ? ' is-invalid' : ''}`}
                  value={authorName}
                  onChange={(e) => {
                    onChangeAuthorName(e.target.value);
                    if (showNameHint && e.target.value.trim()) {
                      setShowNameHint(false);
                    }
                  }}
                  placeholder="Your name or initials"
                  aria-label="Pen name"
                  maxLength={60}
                />
              </div>
            )}
          </div>

          {showNameHint && (
            <p className="validation-hint" role="alert">
              Enter a pen name, or keep it Anonymous.
            </p>
          )}

          <div className="write-actions">
            <span className="word-count">
              <AnimatedNumber value={wordCount} className="tally-count" />{' '}
              {wordCount === 1 ? 'word' : 'words'}
            </span>
            <button
              type="submit"
              className="btn btn-primary motion-organic-shimmer"
              disabled={!trimmedContent}
            >
              Preview thought
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
