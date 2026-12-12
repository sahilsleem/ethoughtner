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
      <p className="landing-statement">
        <span className="landing-line landing-reveal landing-reveal--1">
          <span className="landing-brand">ethoughtner</span> lets you read what
          other people shared
        </span>
        <span className="landing-line landing-reveal landing-reveal--2">
          and leave your own thoughts too.
        </span>
      </p>

      <p className="landing-privacy">
        <span className="landing-line landing-reveal landing-reveal--3">
          Nothing is recorded. No names are revealed,
        </span>
        <span className="landing-line landing-reveal landing-reveal--4">
          not who wrote it, and not where it was written from.
        </span>
      </p>

      <div className="landing-horizon" aria-hidden="true">
        <span className="landing-horizon-line" />
        <span className="landing-horizon-mark">✦</span>
        <span className="landing-horizon-line" />
      </div>

      <div className="landing-actions landing-reveal landing-reveal--5">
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
