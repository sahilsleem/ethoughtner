import { useState, type FormEvent } from 'react';
import { ArrowLeftIcon } from './Icons';
import { TextSwap } from './MotionPrimitives';

interface BookWritePageProps {
  content: string;
  isAnonymous: boolean;
  authorName: string;
  backLabel?: string;
  isPublishing?: boolean;
  onChangeContent: (value: string) => void;
  onChangeAnonymous: (anonymous: boolean) => void;
  onChangeAuthorName: (name: string) => void;
  onCancel: () => void;
  onPublish: () => void;
}

export function BookWritePage({
  content,
  isAnonymous,
  authorName,
  backLabel = 'Back',
  isPublishing = false,
  onChangeContent,
  onChangeAnonymous,
  onChangeAuthorName,
  onCancel,
  onPublish,
}: BookWritePageProps) {
  const [showNameHint, setShowNameHint] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  const trimmedContent = content.trim();
  const trimmedAuthor = authorName.trim();

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!trimmedContent) return;

    if (!isAnonymous && !trimmedAuthor) {
      setShowNameHint(true);
      setShakeKey((prev) => prev + 1);
      return;
    }

    setShowNameHint(false);
    onPublish();
  };

  return (
    <div className="entry-shell entry-shell--write">
      <div className="thought-letter-stage">
        <div className="thought-letter-underlay" aria-hidden="true" />

        <div className="entry-main thought-letter-sheet thought-letter-sheet--write">
          <form className="write-form" onSubmit={handleSubmit}>
            <label htmlFor="page-draft" hidden>
              Write a thought
            </label>
            <textarea
              id="page-draft"
              className="write-textarea"
              value={content}
              onChange={(e) => onChangeContent(e.target.value)}
              placeholder="Say whatever’s on your mind…"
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

                {!isAnonymous && (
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
                <button
                  type="button"
                  className="running-back motion-learn-more motion-learn-more--left"
                  onClick={onCancel}
                >
                  <ArrowLeftIcon />
                  <span className="motion-learn-label">{backLabel}</span>
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-compact motion-organic-shimmer"
                  disabled={!trimmedContent || isPublishing}
                >
                  <TextSwap
                    text={isPublishing ? 'Sharing…' : 'Share your thought'}
                    className={isPublishing ? 'shimmer-text' : ''}
                  />
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
