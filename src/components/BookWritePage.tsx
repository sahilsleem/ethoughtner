import { useState, type FormEvent } from 'react';
import { ArrowLeftIcon } from './Icons';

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

  const trimmedContent = content.trim();
  const trimmedAuthor = authorName.trim();
  const wordCount = trimmedContent ? trimmedContent.split(/\s+/).length : 0;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!trimmedContent) return;

    if (!isAnonymous && !trimmedAuthor) {
      setShowNameHint(true);
      return;
    }

    setShowNameHint(false);
    onPreview();
  };

  return (
    <div className="entry-shell entry-shell--write">
      <div className="entry-eyebrow">
        <button type="button" className="running-back" onClick={onCancel}>
          <ArrowLeftIcon />
          <span>{backLabel}</span>
        </button>
        <span className="collection-tally">
          Adding to {totalThoughts} {totalThoughts === 1 ? 'thought' : 'thoughts'}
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
              <span className="author-anon-note">
                Posted anonymously · no tracking
              </span>
            ) : (
              <div className="author-input-wrap">
                <input
                  type="text"
                  className="author-input"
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
              {wordCount} {wordCount === 1 ? 'word' : 'words'}
            </span>
            <button
              type="submit"
              className="btn btn-primary"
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
