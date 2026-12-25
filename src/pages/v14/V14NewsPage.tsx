import React from 'react';
import { V14_NEWS_ITEMS } from '../../data/v14Content';
import { V14Footer, V14NavBar } from '../../components/v14/V14Layout';

interface V14NewsPageProps {
  onNavigate: (path: string) => void;
}

export const V14NewsPage: React.FC<V14NewsPageProps> = ({ onNavigate }) => {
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
        <V14NavBar currentPath="/news" onNavigate={onNavigate} />
      </div>

      <main className="inside">
        <small>NEWS / POLICY WATCH</small>
        <h1>
          Regulatory <em>briefing.</em>
        </h1>
        <p>
          Updates for Indian exporters and sustainability teams. Check the original notice before
          making a reporting decision.
        </p>

        <div className="paperList">
          <h2>Latest news</h2>
          <p>Dates below refer to publication. Follow the source links for the full notices.</p>
          {V14_NEWS_ITEMS.map((item) => (
            <div className="bulletin" key={item.title}>
              <small>{item.date}</small>
              <h3>{item.title}</h3>
              <div>
                {item.summary}
                <a className="cite" href={item.url} target="_blank" rel="noreferrer">
                  {item.newsLinkLabel}
                </a>
              </div>
            </div>
          ))}
        </div>

        <div className="tail">
          {navLink('/insights', 'Practical guides ↗')}
          {navLink('/faqs', 'Common questions ↗')}
        </div>
      </main>

      <V14Footer onNavigate={onNavigate} />
    </div>
  );
};
