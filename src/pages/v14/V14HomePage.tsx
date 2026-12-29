import React, { useEffect, useRef, useState } from 'react';
import { V14_MEDIA, mediaSrcSet } from '../../data/v14Media';
import {
  V14_ENGAGEMENT_STEPS,
  V14_HOME_TILES,
  V14_NEWS_ITEMS,
} from '../../data/v14Content';
import { V14Footer, V14NavBar } from '../../components/v14/V14Layout';
import { V14TopicIcon } from '../../components/v14/V14TopicIcons';
import { V14ThreadArt } from '../../components/v14/V14ThreadArt';
import { V14CourseInterestForm } from '../../components/v14/V14CourseInterestForm';
import { V14ReportingChallenge } from '../../components/v14/V14ReportingChallenge';

interface V14HomePageProps {
  onNavigate: (path: string) => void;
}

export const V14HomePage: React.FC<V14HomePageProps> = ({ onNavigate }) => {
  const pageRef = useRef<HTMLDivElement | null>(null);
  const heroImgRef = useRef<HTMLImageElement | null>(null);

  const [motionEnabled, setMotionEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return true;
    }
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = () => setMotionEnabled(!mq.matches);
    mq.addEventListener?.('change', handleChange);
    return () => mq.removeEventListener?.('change', handleChange);
  }, []);

  // Scroll-reveal motion across homepage sections
  useEffect(() => {
    const root = pageRef.current;
    if (!root) return;
    const targets = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'));

    if (!motionEnabled || typeof IntersectionObserver === 'undefined') {
      targets.forEach((el) => el.classList.add('is-revealed'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [motionEnabled]);

  // Subtle hero parallax while scrolling down
  useEffect(() => {
    const img = heroImgRef.current;
    if (!img) return;
    if (!motionEnabled) {
      img.style.setProperty('--kp-hero-y', '0px');
      return;
    }

    let rafId = 0;
    const updateHero = () => {
      rafId = 0;
      const y = Math.min(window.scrollY || 0, 720);
      img.style.setProperty('--kp-hero-y', `${(y * 0.16).toFixed(1)}px`);
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateHero);
    };

    updateHero();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [motionEnabled]);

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

  return (
    <div ref={pageRef} className={`kp-v14 kp-home-motion${motionEnabled ? '' : ' still'}`}>
      <header id="home" className={`kp-hero${motionEnabled ? ' moving' : ''}`}>
        <img
          ref={heroImgRef}
          id="kp-landscape"
          className="kp-landscape"
          src={V14_MEDIA.hills} srcSet={mediaSrcSet(V14_MEDIA.hills)} sizes="100vw"
          fetchPriority="high"
          loading="eager"
          alt=""
          aria-hidden="true"
        />
        <V14NavBar currentPath="/" onNavigate={onNavigate} />
        <main className="hero-enter">
          <small>INDIA &nbsp; / &nbsp; ESG CONSULTING &amp; LEARNING</small>
          <h1>
            ESG in practice.
            <br />
            <em>From the ground up.</em>
          </h1>
          <p>
            Practical ESG advisory and professional learning for Indian teams. Prepare EU CBAM buyer data, BRSR evidence and Scope 1–3 greenhouse gas inventories.
          </p>
          {navLink('/contact?type=advisory', 'Request a Consultation ↗', 'pill')}{' '}
          {navLink('/academy/cbam', 'Explore the CBAM course ↗', 'link')}
        </main>
      </header>

      <V14ReportingChallenge
        motionEnabled={motionEnabled}
        onNavigate={onNavigate}
      />

      <div className="topics" data-reveal>
        <div>
          <small>EXPLORE BY TOPIC</small>
          <h2>Reporting, projects and learning</h2>
        </div>
        <div className="tiles">
          {V14_HOME_TILES.map((tile, idx) => (
            <a
              key={tile.id}
              href={tile.path}
              style={{ transitionDelay: `${idx * 65}ms` }}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(tile.path);
              }}
            >
              <img width={600} height={480} loading="lazy" src={tile.image} srcSet={mediaSrcSet(tile.image)} sizes="(max-width: 500px) 45vw, (max-width: 900px) 28vw, 240px" alt={tile.alt} />
              <V14TopicIcon id={tile.id} />
              <span>{tile.label}</span>
            </a>
          ))}
        </div>
      </div>

      <section className="how" data-reveal>
        <div>
          <small>OUR ENGAGEMENT MODEL</small>
          <h2>How we work</h2>
          <p>
            Kai Prakriti coordinates your ESG engagement. Partner consultants and advisers deliver
            the specialist work on our behalf, matched to your sector and reporting needs.
          </p>
          {navLink('/contact?type=advisory', 'Discuss your brief ↗')}
        </div>
        <ol className="how-list">
          {V14_ENGAGEMENT_STEPS.map((step, idx) => (
            <li
              key={step.title}
              className="how-step"
              tabIndex={0}
              style={{ transitionDelay: `${idx * 55}ms` }}
            >
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="start bright" data-reveal>
        <div>
          <small>TRY A CALCULATION · ILLUSTRATIVE</small>
          <h2>Did the factory get more efficient?</h2>
          <p>
            Last year the plant used 1,000 units of electricity to produce 100 parts. This year it
            used 1,080 units to make 120 parts.
          </p>
        </div>
        <div>
          <h3>What changed per part?</h3>
          <p>
            Divide electricity used by the number of parts in each year. Then compare your result
            with total consumption.
          </p>
          <details>
            <summary>Check your reasoning</summary>
            <p style={{ marginTop: 12 }}>
              Use fell from 10 to 9 units per part, a 10% improvement. Total use rose 8%. Both
              statements are true. To discuss emissions, you would also need the relevant emissions
              factor.
            </p>
          </details>
          {navLink('/advisory/ghg-accounting', 'Study greenhouse gas accounting ↗')}
        </div>
      </section>

      <section className="split feature field-feature" data-reveal>
        <div>
          <small className="field-kicker">FROM THE FIELD &nbsp; / &nbsp; TRADE</small>
          <h2>Preparing emissions data for EU buyers</h2>
          <p>
            A CBAM request can span multiple products and production sites. Start by matching each
            shipment to its installation, reporting period and source records.
          </p>
          {navLink('/insights/cbam-buyer-request', 'Read the field guide ↗', 'field-guide-link')}
        </div>
        <div className="field-art-wrap">
          <V14ThreadArt />
        </div>
      </section>

      <div className="learn" data-reveal>
        <div>
          <small>KAI PRAKRITI ACADEMY · COMING SOON</small>
          <h2>
            Learn how <em>CBAM works.</em>
          </h2>
          <p>
            Explore the EU Carbon Border Adjustment Mechanism and learn how to use European
            Commission guidance when responding to emissions data requests.
          </p>
          <div className="timing">
            <b>10–12 hours</b> of planned self-paced learning
            <br />
            <b>15–30 days</b> suggested study window
          </div>
          <p>Paid online subscription in development. Launch date and price are unconfirmed.</p>
          {navLink('/academy/cbam', 'Explore the CBAM course ↗', 'pill')}
        </div>
        <V14CourseInterestForm sourceLabel="Home Page CBAM Course Interest" />
      </div>

      <section className="brief" data-reveal>
        <small>REGULATORY BRIEFING · EUROPEAN COMMISSION</small>
        <h2>Latest updates</h2>
        {V14_NEWS_ITEMS.slice(0, 3).map((item, idx) => (
          <div
            className="bulletin"
            key={item.title}
            style={{ transitionDelay: `${idx * 60}ms` }}
          >
            <small>{item.date}</small>
            <h3>{item.title}</h3>
            <div>
              {item.summary}
              <a className="cite" href={item.url} target="_blank" rel="noreferrer">
                {item.homeLinkLabel}
              </a>
            </div>
          </div>
        ))}
        {navLink('/news', 'All regulatory news ↗')}
      </section>

      <section className="start" data-reveal>
        <h2>What do you need to report?</h2>
        <div>
          <p>
            Tell us who is asking, which product or business unit is involved and when you need a
            response. Keep confidential documents out of the first exchange.
          </p>
          {navLink('/contact?type=advisory', 'Discuss your request ↗', 'pill')}
        </div>
      </section>

      <V14Footer onNavigate={onNavigate} />
    </div>
  );
};
