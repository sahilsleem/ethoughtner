import { ArrowRightIcon, FeatherIcon } from './Icons';

interface BookLandingPageProps {
  onStartReading: () => void;
  onStartWriting: () => void;
}

export function BookLandingPage({
  onStartReading,
  onStartWriting,
}: BookLandingPageProps) {
  return (
    <div className="entry-shell landing-shell">
      <div className="landing-editorial">
        <div className="landing-rule landing-rule--top" aria-hidden="true" />

        <div className="landing-text-group">
          <p className="landing-copy-block landing-reveal landing-reveal--1">
            <span className="landing-line">
              ethoughtner lets you read what other people shared
            </span>{' '}
            <span className="landing-line">
              and leave your own thoughts too.
            </span>
          </p>

          <p className="landing-copy-block landing-reveal landing-reveal--2">
            <span className="landing-line">
              Nothing is recorded. No names are revealed,
            </span>{' '}
            <span className="landing-line">
              not who wrote it, and not where it was written from.
            </span>
          </p>
        </div>

        <div className="landing-rule landing-rule--bottom" aria-hidden="true" />

        <div className="landing-actions landing-reveal landing-reveal--3">
          <button
            type="button"
            className="landing-enter"
            onClick={onStartReading}
          >
            <span>Start reading</span>
            <ArrowRightIcon />
          </button>

          <button
            type="button"
            className="quiet-action landing-write"
            onClick={onStartWriting}
          >
            <FeatherIcon />
            <span>Write your own</span>
          </button>
        </div>
      </div>
    </div>
  );
}
