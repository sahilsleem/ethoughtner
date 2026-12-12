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
        No names · No likes · Just honest pages
      </p>

      <h1 className="landing-title landing-reveal landing-reveal--2">
        Some thoughts were never meant for a timeline.
      </h1>

      <p className="landing-lead landing-reveal landing-reveal--3">
        The 2 a.m. truths. The quiet realizations you carry alone.
      </p>

      <p className="landing-sub landing-reveal landing-reveal--4">
        <strong>ethoughtner</strong> is a shared notebook in open sand — read
        what strangers left behind, save the lines that stay with you, or leave
        one of your own without signing a name.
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
