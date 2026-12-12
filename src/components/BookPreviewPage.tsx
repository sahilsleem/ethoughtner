import { formatAttribution, splitParagraphs } from './BookReaderPage';

interface BookPreviewPageProps {
  content: string;
  author: string | null;
  onEdit: () => void;
  onPublish: () => void;
}

export function BookPreviewPage({
  content,
  author,
  onEdit,
  onPublish,
}: BookPreviewPageProps) {
  const paragraphs = splitParagraphs(content);

  return (
    <div className="entry-shell">
      <div className="thought-letter-stage">
        <div className="thought-letter-underlay" aria-hidden="true" />

        <div className="entry-main thought-letter-sheet">
          <div className="entry-eyebrow">
            <span className="preview-banner shimmer-text">✦ Preview</span>
            <span className="thought-stamp-mini" aria-hidden="true">
              NO NAMES · NO TRACKING
            </span>
          </div>

          <article className="prose" aria-label="Preview of your thought">
            {paragraphs.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </article>

          <div className="entry-meta-row">
            <p className="page-attribution">{formatAttribution(author)}</p>
          </div>

          <div className="preview-actions">
            <button type="button" className="btn btn-secondary" onClick={onEdit}>
              Back to edit
            </button>
            <button
              type="button"
              className="btn btn-primary motion-organic-shimmer"
              onClick={onPublish}
            >
              Share thought
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
