import React from 'react';
import { V14_MEDIA, mediaSrcSet } from '../../data/v14Media';
import { V14_FAQ_ITEMS } from '../../data/v14Content';
import { V14Footer, V14NavBar } from '../../components/v14/V14Layout';

interface V14FaqsPageProps {
  onNavigate: (path: string) => void;
}

export const V14FaqsPage: React.FC<V14FaqsPageProps> = ({ onNavigate }) => {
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
        <V14NavBar currentPath="/faqs" onNavigate={onNavigate} />
      </div>

      <main className="inside">
        <small>FAQS</small>
        <div className="split faq">
          <div>
            <h1>
              Common
              <br />
              <em>questions.</em>
            </h1>
            {navLink('/contact', 'Ask a question ↗')}
          </div>
          <div>
            {V14_FAQ_ITEMS.map((item) => (
              <details key={item.question}>
                <summary>{item.question}</summary>
                <p>{item.answer}</p>
                {item.sourceUrl && item.sourceLabel && (
                  <a className="cite" href={item.sourceUrl} target="_blank" rel="noreferrer">
                    {item.sourceLabel}
                  </a>
                )}
              </details>
            ))}
          </div>
        </div>

        <section className="paper">
          <div>
            <small>NEXT STEPS</small>
            <h2>Where should I start?</h2>
            <p>Choose the path that fits the decision in front of you.</p>
            <ol>
              <li>
                A customer has sent a product data request.{' '}
                {navLink('/advisory/cbam', 'Review CBAM preparation')}.
              </li>
              <li>
                You need a consistent company inventory.{' '}
                {navLink('/advisory/ghg-accounting', 'Review carbon accounting')}.
              </li>
              <li>
                You want to practise independently.{' '}
                {navLink('/insights', 'Start with a field guide')}.
              </li>
              <li>
                You need training for several data owners.{' '}
                {navLink('/advisory/esg-training', 'Explore team training')}.
              </li>
            </ol>
          </div>
          <img
            width={600}
            height={480}
            loading="lazy"
            src={V14_MEDIA.topic4} srcSet={mediaSrcSet(V14_MEDIA.topic4)} sizes="(max-width: 768px) 100vw, 600px"
            alt="Learner taking notes beside a laptop"
          />
        </section>
      </main>

      <V14Footer onNavigate={onNavigate} />
    </div>
  );
};
