import React, { useEffect, useRef, useState } from 'react';

interface ChallengeQuestion {
  index: string;
  tag: string;
  title: string;
  question: string;
  takeaway: string;
  sourceRecord: string;
  framework: string;
  linkLabel: string;
  path: string;
}

const CHALLENGE_CARDS: ChallengeQuestion[] = [
  {
    index: '01',
    tag: 'EMISSIONS & FINANCE',
    title: 'Three questions. One factory.',
    question:
      'A buyer wants emissions per tonne. A director wants to know whether the company’s footprint fell. A lender asks how a new boiler would change emissions.',
    takeaway:
      'The same fuel invoice can inform all three—what changes is the boundary, reporting period and baseline you compare against.',
    sourceRecord: 'One fuel invoice',
    framework: 'GHG Protocol · EU CBAM · Lender appraisal',
    linkLabel: 'ESG basics guide',
    path: '/advisory/esg',
  },
  {
    index: '02',
    tag: 'POWER & SCOPE 2',
    title: 'Two footprints. One power bill.',
    question:
      'Operations reviews kilowatt-hours consumed. Your annual disclosure tracks grid-average emissions. A global buyer asks for proof of renewable electricity contracts.',
    takeaway:
      'Location-based and market-based figures are both valid—provided each uses verified meter data and the matching emission factor.',
    sourceRecord: 'One utility statement',
    framework: 'GHG Protocol Scope 2 · CEA grid baseline',
    linkLabel: 'GHG accounting',
    path: '/advisory/ghg-accounting',
  },
  {
    index: '03',
    tag: 'EXPORTS & TRADE',
    title: 'Two borders. One shipment.',
    question:
      'Logistics confirms the CN product code. An EU importer asks for embedded emissions per tonne. Production must tie fuel and power directly to that batch.',
    takeaway:
      'Default values can trigger higher compliance costs; product-level installation records keep cross-border declarations defensible.',
    sourceRecord: 'One export dispatch',
    framework: 'Regulation (EU) 2023/956 · Impl. Reg. 2023/1773',
    linkLabel: 'CBAM advisory',
    path: '/advisory/cbam',
  },
  {
    index: '04',
    tag: 'VALUE CHAIN & ASSURANCE',
    title: 'Four requests. One supplier.',
    question:
      'A listed customer asks for BRSR Core metrics, upstream freight data, workforce safety records and source evidence an external auditor can verify.',
    takeaway:
      'Structuring one traceable evidence folder saves teams from rebuilding spreadsheets every time a new questionnaire arrives.',
    sourceRecord: 'One plant ledger',
    framework: 'SEBI BRSR Core · ISO 14064-1',
    linkLabel: 'BRSR advisory',
    path: '/advisory/brsr',
  },
];

interface V14ReportingChallengeProps {
  motionEnabled: boolean;
  onNavigate: (path: string) => void;
}

export const V14ReportingChallenge: React.FC<V14ReportingChallengeProps> = ({
  motionEnabled,
  onNavigate,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const trackWrapperRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);
  const [paused, setPaused] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [stepPx, setStepPx] = useState(364);

  // Sequential one-by-one spotlight pulse across the 4 obsidian cards
  useEffect(() => {
    if (!motionEnabled || paused) return;
    const timer = window.setInterval(() => {
      setSpotlightIndex((prev) => {
        const next = (prev + 1) % CHALLENGE_CARDS.length;
        setActiveSlide(next);
        return next;
      });
    }, 2600);
    return () => window.clearInterval(timer);
  }, [motionEnabled, paused]);

  // Measure actual card stride (width + gap) for exact Prev/Next stepping
  useEffect(() => {
    const measure = () => {
      const track = trackRef.current;
      if (!track) return;
      const firstCard = track.querySelector<HTMLElement>('.challenge-card');
      if (!firstCard) return;
      const gap = parseFloat(window.getComputedStyle(track).columnGap || '20') || 20;
      setStepPx(firstCard.getBoundingClientRect().width + gap);
    };
    measure();
    window.addEventListener('resize', measure, { passive: true });
    return () => window.removeEventListener('resize', measure);
  }, []);

  // Reveal animation when section scrolls into view
  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
        }
      },
      { threshold: 0.14 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Scroll-linked subtle horizontal parallax on the running cards deck
  useEffect(() => {
    const section = sectionRef.current;
    const wrapper = trackWrapperRef.current;
    if (!section || !wrapper) return;

    if (!motionEnabled) {
      wrapper.style.setProperty('--kp-scroll-x', '0px');
      return;
    }

    let rafId = 0;
    const updateScrollShift = () => {
      rafId = 0;
      const rect = section.getBoundingClientRect();
      const viewportH = window.innerHeight || 900;
      const progress = Math.max(-1, Math.min(1, (viewportH * 0.5 - (rect.top + rect.height * 0.5)) / (viewportH * 0.85)));
      const shiftPx = (progress * -28).toFixed(1);
      wrapper.style.setProperty('--kp-scroll-x', `${shiftPx}px`);
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateScrollShift);
      }
    };

    updateScrollShift();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [motionEnabled]);

  const resumeTimerRef = useRef<number | null>(null);

  const handleStep = (delta: number) => {
    setPaused(true);
    setActiveSlide((prev) => {
      const next = (prev + delta + CHALLENGE_CARDS.length) % CHALLENGE_CARDS.length;
      setSpotlightIndex(next);
      return next;
    });
    if (resumeTimerRef.current) window.clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = window.setTimeout(() => {
      setPaused(false);
    }, 4500);
  };

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current) window.clearTimeout(resumeTimerRef.current);
    };
  }, []);

  const navLink = (path: string, label: string, className?: string) => (
    <a
      className={className}
      href={path}
      onClick={(e) => {
        e.preventDefault();
        onNavigate(path);
      }}
    >
      {label}
    </a>
  );

  // Duplicate cards once for seamless infinite running track
  const loopCards = [...CHALLENGE_CARDS, ...CHALLENGE_CARDS];
  const isRunning = motionEnabled && !paused;

  return (
    <section
      ref={sectionRef}
      className={`challenge-band${inView ? ' is-in-view' : ''}`}
      aria-labelledby="challenge-heading"
    >
      <div className="challenge-intro">
        <div>
          <small>THE REPORTING CHALLENGE</small>
          <h2 id="challenge-heading">
            Three questions.
            <br />
            One factory.
          </h2>
        </div>
        <div>
          <p>
            A buyer wants emissions per tonne. A director wants to know whether the company’s
            footprint fell. A lender asks how a new boiler would change emissions.
          </p>
          <p>
            The same fuel invoice could help answer all three. The difference is what you count,
            which period you cover and what you compare it with.
          </p>
          <div className="challenge-intro-row">
            {navLink('/advisory/esg', 'Start with environmental, social and governance basics ↗')}
          </div>
        </div>
      </div>

      <div className="challenge-controls" role="region" aria-label="Reporting scenario controls">
        <span className="challenge-count">
          <b>{String(activeSlide + 1).padStart(2, '0')}</b> / 0{CHALLENGE_CARDS.length} &nbsp;·&nbsp; REAL REPORTING SCENARIOS
        </span>
        <div className="challenge-actions">
          <button
            type="button"
            className="challenge-btn"
            aria-label="Previous reporting scenario"
            onClick={() => handleStep(-1)}
          >
            ←
          </button>
          <button
            type="button"
            className="challenge-btn"
            aria-label="Next reporting scenario"
            onClick={() => handleStep(1)}
          >
            →
          </button>
        </div>
      </div>

      <div
        className="challenge-viewport"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={() => setPaused(false)}
      >
        <div ref={trackWrapperRef} className="challenge-scroll-shift">
          <div
            ref={trackRef}
            className={`challenge-track${isRunning ? ' running' : ' paused'}`}
            style={
              !isRunning
                ? { transform: `translate3d(${activeSlide * -stepPx}px, 0, 0)` }
                : undefined
            }
          >
            {loopCards.map((card, i) => {
              const isDuplicate = i >= CHALLENGE_CARDS.length;
              const isSpotlight = i % CHALLENGE_CARDS.length === spotlightIndex;
              return (
                <article
                  key={`${card.index}-${isDuplicate ? 'dup' : 'orig'}`}
                  className={`challenge-card${isSpotlight ? ' is-spotlight' : ''}`}
                  aria-hidden={isDuplicate ? true : undefined}
                >
                  <div className="challenge-card-beam" aria-hidden="true" />
                  <div className="challenge-card-top">
                    <span className="challenge-card-idx">{card.index}</span>
                    <small>{card.tag}</small>
                  </div>
                  <h3>{card.title}</h3>
                  <p className="challenge-q">{card.question}</p>
                  <p className="challenge-a">{card.takeaway}</p>
                  <div className="challenge-meta">
                    <div>
                      <span>SOURCE RECORD</span>
                      <strong>{card.sourceRecord}</strong>
                    </div>
                    <div>
                      <span>REFERENCE BASIS</span>
                      <strong>{card.framework}</strong>
                    </div>
                  </div>
                  <a
                    className="challenge-card-link"
                    href={card.path}
                    tabIndex={isDuplicate ? -1 : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(card.path);
                    }}
                  >
                    {card.linkLabel} ↗
                  </a>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
