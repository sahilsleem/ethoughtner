import { useEffect, useRef, useState } from 'react';
import {
  ArrowRightIcon,
  BookmarkIcon,
  EthoughtnerLogo,
  ImageSaveIcon,
  InstagramIcon,
  XIcon,
} from './Icons';
import { TiltCard } from './MotionPrimitives';

interface BookLandingPageProps {
  onStartReading: () => void;
  onStartWriting: () => void;
}

const STATEMENT_WORDS =
  'ethoughtner is a digital gallery for the things you can’t share with other people. Random thoughts left behind, with nothing recorded.'.split(
    ' '
  );

const MARQUEE_PROMPTS = [
  'half of adulthood...',
  'left unsaid at 2 a.m.',
  'nobody warns you',
  'still thinking about',
  'for a stranger to read',
  'quietly letting go',
];

const FAQ_ITEMS = [
  {
    q: 'Are thoughts recorded or tracked?',
    a: 'No. Nothing is recorded. No names are revealed, not who wrote it, and not where it was written from.',
  },
  {
    q: 'Do I need an account to read or write?',
    a: 'No account, no sign-up, and no login. You can open ethoughtner, read through thoughts, or leave your own right away.',
  },
  {
    q: 'Is my name ever shown?',
    a: 'Only if you choose to type one before previewing. By default every thought stays completely anonymous.',
  },
  {
    q: 'Where do my saved thoughts live?',
    a: 'Saved thoughts stay locally in your own browser on your device so you can search and revisit them anytime.',
  },
  {
    q: 'Can I save a thought to share elsewhere?',
    a: 'Yes — use Save image on any thought to download a clean 16:9 artwork card ready to share.',
  },
];

export function BookLandingPage({
  onStartReading,
  onStartWriting,
}: BookLandingPageProps) {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [statementVisible, setStatementVisible] = useState(false);
  const [stepsVisible, setStepsVisible] = useState(false);
  const [envelopeFanned, setEnvelopeFanned] = useState(false);

  const statementRef = useRef<HTMLElement | null>(null);
  const stepsRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setEnvelopeFanned(true), 260);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') {
      setStatementVisible(true);
      setStepsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          if (entry.target === statementRef.current) {
            setStatementVisible(true);
          } else if (entry.target === stepsRef.current) {
            setStepsVisible(true);
          }
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.14 }
    );

    if (statementRef.current) observer.observe(statementRef.current);
    if (stepsRef.current) observer.observe(stepsRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="owl-landing">
      {/* 1. Hero Section inside dreamy framed sky backdrop */}
      <section className="owl-hero-outer" aria-label="Introduction">
        <div className="owl-hero-frame">
          <div className="owl-hero-sky" aria-hidden="true" />

          <div className="owl-hero-content">
            <h1 className="owl-hero-title">
              <span className="owl-reveal-mask">
                <span className="owl-hero-line1 owl-reveal owl-reveal--1">
                  honest thoughts for
                </span>
              </span>
              <span className="owl-reveal-mask owl-reveal-mask--serif">
                <span className="owl-hero-line2 owl-reveal owl-reveal--2">
                  every moment
                </span>
              </span>
            </h1>

            <p className="owl-hero-subtitle owl-reveal owl-reveal--3">
              ethoughtner lets you read what other people shared and leave your
              own thoughts too. Nothing is recorded.
            </p>

            <div className="owl-hero-actions owl-reveal owl-reveal--3">
              <button
                type="button"
                className="owl-btn owl-btn--primary motion-organic-shimmer"
                onClick={onStartReading}
              >
                <span>Start reading</span>
              </button>

              <button
                type="button"
                className="owl-btn owl-btn--outline"
                onClick={onStartWriting}
              >
                <span>Write your own</span>
              </button>
            </div>
          </div>

          {/* Interactive layered kraft envelope + lined thought paper */}
          <div
            className={`owl-envelope-stage${envelopeFanned ? ' is-fanned' : ''}`}
            onClick={onStartReading}
            role="button"
            tabIndex={0}
            aria-label="Open the thoughts gallery"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onStartReading();
              }
            }}
          >
            {/* Floating desert star seal */}
            <div className="owl-sticker owl-sticker--star" aria-hidden="true">
              <span>✦</span>
            </div>

            {/* Tilted mini instant-photo card */}
            <div className="owl-sticker owl-sticker--photo" aria-hidden="true">
              <div className="owl-mini-polaroid">
                <div className="owl-mini-dune-art" />
                <span>dicky dondarian</span>
              </div>
            </div>

            {/* Lined thought card emerging from envelope */}
            <div className="owl-hero-letter">
              <div className="owl-letter-lines" aria-hidden="true" />
              <p className="owl-letter-quote">
                “Sometimes a whole chapter of your life ends on a random Tuesday
                and you don’t even notice it was the last time until years
                later.”
              </p>
              <span className="owl-letter-sign">— Anonymous</span>
            </div>

            {/* Kraft envelope back & pocket fold */}
            <div className="owl-envelope-back" aria-hidden="true" />
            <div className="owl-envelope-front" aria-hidden="true">
              <span className="owl-envelope-stamp">NO NAMES · NO TRACKING</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Word-by-word Editorial Statement Section */}
      <section
        ref={statementRef}
        className={`owl-statement-section${statementVisible ? ' is-visible' : ''}`}
        aria-labelledby="owl-what-heading"
      >
        <h2 id="owl-what-heading" className="owl-eyebrow">
          WHAT IS ETHOUGHTNER?
        </h2>

        <p className="owl-statement-quote">
          {STATEMENT_WORDS.map((word, idx) => (
            <span
              key={idx}
              className="owl-word"
              style={{ transitionDelay: `${Math.min(idx * 42, 900)}ms` }}
            >
              {word}{' '}
            </span>
          ))}
        </p>
      </section>

      {/* 3. How It Works — 3 Scenic Atmospheric Cards */}
      <section
        ref={stepsRef}
        className={`owl-steps-section${stepsVisible ? ' is-visible' : ''}`}
        aria-labelledby="owl-how-heading"
      >
        <h2 id="owl-how-heading" className="owl-eyebrow">
          HOW IT WORKS
        </h2>

        <div className="owl-steps-grid">
          {/* Step 1: Sunset clouds + scrolling envelopes */}
          <TiltCard className="owl-step-card owl-step-card--1">
            <div className="owl-step-bg owl-step-bg--sunset" aria-hidden="true" />
            <div className="owl-step-scrim" aria-hidden="true" />

            <div className="owl-step-head">
              <span className="owl-step-pill motion-organic-shimmer">STEP 1</span>
              <h3 className="owl-step-title">read random thoughts</h3>
              <p className="owl-step-desc">
                a quiet gallery of honest lines left by strangers
              </p>
            </div>

            <div className="owl-step-visual owl-step-visual--marquee motion-skeleton-reveal" aria-hidden="true">
              <div className="owl-marquee-track">
                {[...MARQUEE_PROMPTS, ...MARQUEE_PROMPTS].map((prompt, idx) => (
                  <div key={idx} className="owl-marquee-envelope">
                    <span className="owl-marquee-flap" />
                    <span className="owl-marquee-label">{prompt}</span>
                  </div>
                ))}
              </div>
            </div>
          </TiltCard>

          {/* Step 2: Night sky + save & image card collage */}
          <TiltCard className="owl-step-card owl-step-card--2">
            <div className="owl-step-bg owl-step-bg--night" aria-hidden="true" />
            <div className="owl-step-scrim" aria-hidden="true" />

            <div className="owl-step-head">
              <span className="owl-step-pill motion-organic-shimmer">STEP 2</span>
              <h3 className="owl-step-title">save what hits close</h3>
              <p className="owl-step-desc">
                keep favorites on your device or export clean artwork cards
              </p>
            </div>

            <div className="owl-step-visual owl-step-visual--collage motion-skeleton-reveal" aria-hidden="true">
              <div className="owl-collage-note">
                <p>
                  “The night feels weirdly honest. At 3 AM it’s just you and your
                  actual life sitting across from each other.”
                </p>
                <span>— m.</span>
              </div>
              <div className="owl-collage-chip owl-collage-chip--save">
                <BookmarkIcon filled />
                <span>Saved</span>
              </div>
              <div className="owl-collage-chip owl-collage-chip--img">
                <ImageSaveIcon />
                <span>Save image</span>
              </div>
            </div>
          </TiltCard>

          {/* Step 3: Dawn meadow + anonymous blank page */}
          <TiltCard className="owl-step-card owl-step-card--3">
            <div className="owl-step-bg owl-step-bg--dawn" aria-hidden="true" />
            <div className="owl-step-scrim" aria-hidden="true" />

            <div className="owl-step-head">
              <span className="owl-step-pill motion-organic-shimmer">STEP 3</span>
              <h3 className="owl-step-title">leave yours, nameless</h3>
              <p className="owl-step-desc">
                no names revealed, no tracking, nothing recorded about you
              </p>
            </div>

            <div className="owl-step-visual owl-step-visual--privacy motion-skeleton-reveal" aria-hidden="true">
              <div className="owl-chat-bubble">
                some things are easier to say when nobody knows it’s you.
              </div>
              <div className="owl-privacy-card">
                <span className="owl-privacy-badge shimmer-text">✦ ANONYMOUS PAGE</span>
                <strong>Zero names or locations recorded.</strong>
                <span>Preview first, then leave it behind.</span>
              </div>
            </div>
          </TiltCard>
        </div>

        <div className="owl-steps-cta">
          <button
            type="button"
            className="owl-btn owl-btn--outline-soft motion-learn-more"
            onClick={onStartReading}
          >
            <span className="motion-learn-label">Open gallery</span>
            <ArrowRightIcon />
          </button>
        </div>
      </section>

      {/* 4. FAQ Accordion Section */}
      <section className="owl-faq-section" aria-labelledby="owl-faq-heading">
        <h2 id="owl-faq-heading" className="owl-eyebrow">
          FREQUENTLY ASKED QUESTIONS
        </h2>

        <div className="owl-faq-list">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div
                key={item.q}
                className={`owl-faq-item${isOpen ? ' is-open' : ''}`}
              >
                <button
                  type="button"
                  className="owl-faq-trigger"
                  aria-expanded={isOpen}
                  onClick={() =>
                    setOpenFaqIndex((prev) => (prev === idx ? null : idx))
                  }
                >
                  <span>{item.q}</span>
                  <svg
                    className="owl-faq-chevron"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M6 9l6 6 6-6"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
                {isOpen && <p className="owl-faq-answer">{item.a}</p>}
              </div>
            );
          })}
        </div>

        <div className="owl-faq-actions">
          <button
            type="button"
            className="owl-btn owl-btn--primary owl-btn--wide motion-organic-shimmer motion-learn-more"
            onClick={onStartReading}
          >
            <span>Start reading</span>
            <ArrowRightIcon />
          </button>
        </div>
      </section>

      {/* 5. Landing Footer */}
      <footer className="owl-footer">
        <button
          type="button"
          className="owl-footer-wordmark"
          aria-label="ethoughtner"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          <EthoughtnerLogo />
        </button>

        <div className="stage-credit-bar">
          <span className="stage-credit-text">made by sahil saleem</span>
          <span className="stage-credit-icons">
            <a
              href="https://x.com/sahilsleem"
              target="_blank"
              rel="noopener noreferrer"
              className="stage-credit-link"
              aria-label="X"
              title="X"
            >
              <XIcon />
            </a>
            <a
              href="https://instagram.com/sahilsleem"
              target="_blank"
              rel="noopener noreferrer"
              className="stage-credit-link"
              aria-label="Instagram"
              title="Instagram"
            >
              <InstagramIcon />
            </a>
          </span>
        </div>

        <div className="owl-footer-links">
          <button type="button" onClick={onStartReading}>
            Read thoughts
          </button>
          <span aria-hidden="true">·</span>
          <button type="button" onClick={onStartWriting}>
            Write your own
          </button>
        </div>
      </footer>
    </div>
  );
}
