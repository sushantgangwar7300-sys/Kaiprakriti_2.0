import React, { useEffect } from 'react';
import { V14Footer, V14NavBar } from '../../components/v14/V14Layout';
import { V14CourseInterestForm } from '../../components/v14/V14CourseInterestForm';

interface V14AcademyCbamPageProps {
  onNavigate: (path: string) => void;
}

export const V14AcademyCbamPage: React.FC<V14AcademyCbamPageProps> = ({ onNavigate }) => {
  useEffect(() => {
    if (window.location.hash !== '#cbam-interest') return;
    const frame = requestAnimationFrame(() => {
      const formTarget = document.getElementById('cbam-interest');
      if (formTarget) { formTarget.focus({preventScroll:true}); formTarget.scrollIntoView({block:'start'}); }
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const navLink = (path: string, label: string) => (
    <a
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
    <div className="kp-v14">
      <div className="mast">
        <V14NavBar currentPath="/academy/cbam" onNavigate={onNavigate} />
      </div>

      <main className="inside">
        <div className="learn">
          <div>
            <small>KAI PRAKRITI ACADEMY · COMING SOON</small>
            <h1>
              CBAM for <em>professionals.</em>
            </h1>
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
            {navLink('/insights/cbam-buyer-request', 'Read a free field guide ↗')}
          </div>
          <div id="cbam-interest" tabIndex={-1} style={{scrollMarginTop:24}}><V14CourseInterestForm sourceLabel="Academy CBAM Course Interest" /></div>
        </div>

        <section className="paper">
          <div>
            <small>COURSE PLAN · 23 DEC 2026</small>
            <h2>Working with EU guidance</h2>
            <p>
              Designed for exporters, plant data owners, ESG consultants and compliance
              professionals who need to interpret CBAM requests.
            </p>
            <h3>What you’ll practise</h3>
            <p>
              Consider a buyer asking for emissions information on a cement shipment. Which
              installation made the goods? What period do the records cover? Which official
              guidance applies to this product? The planned course connects questions like these to
              the EU framework.
            </p>
            <h3>How we plan to teach</h3>
            <p>
              We plan to produce original videos, narration and reading materials with AI
              assistance. Subject specialists will check factual content against primary sources
              before release.
            </p>
          </div>
          <div>
            <small>PRIMARY SOURCES · CHECKED 23 DEC 2026</small>
            <h3>Start with the definitive regime</h3>
            <p>
              The definitive period began on 1 January 2026. Earlier transitional training
              materials provide context. Check current legislation and guidance before applying a
              reporting method.
            </p>
            <ul>
              <li>
                <a
                  href="https://taxation-customs.ec.europa.eu/carbon-border-adjustment-mechanism_en"
                  target="_blank"
                  rel="noreferrer"
                >
                  European Commission overview ↗
                </a>
              </li>
              <li>
                <a
                  href="https://taxation-customs.ec.europa.eu/carbon-border-adjustment-mechanism/cbam-legislation-and-guidance_en"
                  target="_blank"
                  rel="noreferrer"
                >
                  Legislation and technical guidance ↗
                </a>
              </li>
              <li>
                <a
                  href="https://taxation-customs.ec.europa.eu/carbon-border-adjustment-mechanism/cbam-sectors_en"
                  target="_blank"
                  rel="noreferrer"
                >
                  Sector resources and learning modules ↗
                </a>
              </li>
              <li>
                <a
                  href="https://taxation-customs.ec.europa.eu/news/webinar-follow-cbam-policy-practice-emissions-calculation-declarations-and-certificates-2026-09-30_en"
                  target="_blank"
                  rel="noreferrer"
                >
                  Commission webinar on CBAM in practice ↗
                </a>
              </li>
            </ul>
          </div>
        </section>

        <div className="tail">
          {navLink('/academy', 'Academy overview ↗')}
          {navLink('/contact?type=academy', 'Course questions ↗')}
        </div>
      </main>

      <V14Footer onNavigate={onNavigate} />
    </div>
  );
};
