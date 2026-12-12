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
      <p className="landing-kicker landing-reveal landing-reveal--1">
        <span className="tally-mark landing-star" aria-hidden="true">
          ✦
        </span>
        No names · No tracking · Nothing recorded
      </p>

      <h1 className="landing-title landing-reveal landing-reveal--2">
        A digital gallery for the things you can’t share with other people.
      </h1>

      <p className="landing-lead landing-reveal landing-reveal--3">
        Just random thoughts you want to let out without anyone knowing it was you.
      </p>

      <p className="landing-sub landing-reveal landing-reveal--4">
        ethoughtner lets you read what other people shared and leave your own
        thoughts too. Nothing is recorded. No names are revealed, not who wrote
        it, and not where it was written from.
      </p>

      <div className="landing-horizon landing-reveal--rule" aria-hidden="true">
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
