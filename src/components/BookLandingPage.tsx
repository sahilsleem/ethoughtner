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
      <div className="entry-main landing-main">
        <p className="landing-kicker">
          <span className="tally-mark" aria-hidden="true">
            ✦
          </span>
          No accounts · No likes · Just honest pages
        </p>

        <h1 className="landing-title">
          A quiet place for the thoughts you never post.
        </h1>

        <div className="landing-copy">
          <p>
            Some things are too honest for a timeline, and too good to keep locked
            inside your head — the late-night realizations, the small truths you’d
            only tell a stranger.
          </p>
          <p>
            <strong>ethoughtner</strong> is an open notebook passed across quiet
            sand. Read what others left behind, save the lines that stay with you,
            or leave your own without signing a name.
          </p>
        </div>

        <div className="landing-actions">
          <button
            type="button"
            className="btn btn-primary"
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
    </div>
  );
}
