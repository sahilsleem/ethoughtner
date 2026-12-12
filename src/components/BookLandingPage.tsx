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
      <p className="landing-statement landing-reveal landing-reveal--1">
        <span className="landing-brand">ethoughtner</span> lets you read what
        other people shared and leave your own thoughts too.
      </p>

      <p className="landing-privacy landing-reveal landing-reveal--2">
        Nothing is recorded. No names are revealed, not who wrote it, and not
        where it was written from.
      </p>

      <div className="landing-horizon landing-reveal--rule" aria-hidden="true">
        <span className="landing-horizon-line" />
        <span className="landing-horizon-mark">✦</span>
        <span className="landing-horizon-line" />
      </div>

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
          className="quiet-action"
          onClick={onStartWriting}
        >
          <FeatherIcon />
          <span>Write your own</span>
        </button>
      </div>
    </div>
  );
}
