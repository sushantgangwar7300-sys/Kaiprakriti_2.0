import React, { useEffect, useState } from 'react';
import { V14_MEDIA } from '../../data/v14Media';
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
    <div className={`kp-v14${motionEnabled ? '' : ' still'}`}>
      <header id="home" className={`kp-hero${motionEnabled ? ' moving' : ''}`}>
        <img
          id="kp-landscape"
          className="kp-landscape"
          src={V14_MEDIA.hills}
          alt=""
          aria-hidden="true"
        />
        <V14NavBar currentPath="/" onNavigate={onNavigate} />
        <main>
          <small>INDIA &nbsp; / &nbsp; ESG CONSULTING &amp; LEARNING</small>
          <h1>
            ESG in practice.
            <br />
            <em>From the ground up.</em>
          </h1>
          <p>
            Learn how to read sustainability data, put it to work in BRSR and CBAM reporting, or
            get advice on your next disclosure.
          </p>
          {navLink('/contact?type=advisory', 'Request a Consultation ↗', 'pill')}{' '}
          {navLink('/academy/cbam', 'Explore the CBAM course ↗', 'link')}
        </main>
      </header>

      <V14ReportingChallenge
        motionEnabled={motionEnabled}
        onNavigate={onNavigate}
      />

      <div className="topics">
        <div>
          <small>EXPLORE BY TOPIC</small>
          <h2>Reporting, projects and learning</h2>
        </div>
        <div className="tiles">
          {V14_HOME_TILES.map((tile) => (
            <a
              key={tile.id}
              href={tile.path}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(tile.path);
              }}
            >
              <img width={600} height={480} loading="lazy" src={tile.image} alt={tile.alt} />
              <V14TopicIcon id={tile.id} />
              <span>{tile.label}</span>
            </a>
          ))}
        </div>
      </div>

      <section className="how">
        <div>
          <small>OUR ENGAGEMENT MODEL</small>
          <h2>How we work</h2>
          <p>
            Kai Prakriti coordinates your ESG engagement. Partner consultants and advisers deliver
            the specialist work on our behalf, matched to your sector and reporting needs.
          </p>
          {navLink('/contact?type=advisory', 'Discuss your brief ↗')}
        </div>
        <ol>
          {V14_ENGAGEMENT_STEPS.map((step) => (
            <li key={step.title}>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="start bright">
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

      <section className="split feature">
        <div>
          <small>FROM THE FIELD &nbsp; / &nbsp; TRADE</small>
          <h2>Preparing emissions data for EU buyers</h2>
          <p>
            A CBAM request can span multiple products and production sites. Start by matching each
            shipment to its installation, reporting period and source records.
          </p>
          {navLink('/insights/cbam-buyer-request', 'Read the field guide ↗')}
        </div>
        <V14ThreadArt />
      </section>

      <div className="learn">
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

      <section className="brief">
        <small>REGULATORY BRIEFING · EUROPEAN COMMISSION</small>
        <h2>Latest updates</h2>
        {V14_NEWS_ITEMS.slice(0, 3).map((item) => (
          <div className="bulletin" key={item.title}>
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

      <section className="start">
        <h2>What do you need to report?</h2>
        <div>
          <p>
            Tell us who is asking, which product or business unit is involved and when you need a
            response. Keep confidential documents out of the first exchange.
          </p>
          {navLink('/contact?type=advisory', 'Discuss your request ↗', 'pill')}
        </div>
      </section>

      <V14Footer
        onNavigate={onNavigate}
        showMotionToggle={true}
        motionEnabled={motionEnabled}
        onToggleMotion={() => setMotionEnabled((prev) => !prev)}
      />
    </div>
  );
};
