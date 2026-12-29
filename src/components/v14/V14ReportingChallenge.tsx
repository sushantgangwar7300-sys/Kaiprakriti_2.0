import React, { useRef, useState } from 'react';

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
    linkLabel: 'BRSR preparation for smaller teams',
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
      'For imports from 1 January 2026, use the applicable definitive-period rules. Assess reporting boundaries and data with the importer; the methodology is not the transitional-period rule.',
    sourceRecord: 'One export dispatch',
    framework: 'Definitive period: Regulation (EU) 2023/956 as amended by 2025/2083; Implementing Regulation (EU) 2025/2547',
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
  const cards=useRef<HTMLDivElement>(null);
  const [active,setActive]=useState(0);
  const step=(delta:number)=>{
    const next=(active+delta+CHALLENGE_CARDS.length)%CHALLENGE_CARDS.length;
    setActive(next);
    cards.current?.children[next]?.scrollIntoView({behavior:motionEnabled?'smooth':'auto',block:'nearest',inline:'nearest'});
  };
  return <section className="challenge-band capa-challenge" aria-labelledby="challenge-heading">
    <div className="challenge-intro"><div><small>THE REPORTING CHALLENGE</small><h2 id="challenge-heading">Three questions.<br/>One factory.</h2></div><div><p>A buyer wants emissions per tonne. A director wants to know whether the company’s footprint fell. A lender asks how a new boiler would change emissions.</p><p>The same fuel invoice could help answer all three. The difference is the boundary, period and baseline.</p><a href="/advisory/esg" onClick={e=>{e.preventDefault();onNavigate('/advisory/esg');}}>Start with practical ESG reporting for smaller teams ↗</a></div></div>
    <div className="challenge-controls"><span aria-live="polite">Scenario {active+1} of 4</span><div className="challenge-actions"><button type="button" className="challenge-btn" aria-label="Previous reporting scenario" onClick={()=>step(-1)}>←</button><button type="button" className="challenge-btn" aria-label="Next reporting scenario" onClick={()=>step(1)}>→</button></div></div>
    <div className="capa-challenge-grid" ref={cards} aria-label="Four reporting scenarios" onScroll={e=>{const root=e.currentTarget, children=Array.from(root.children);const current=children.findIndex(x=>x.getBoundingClientRect().left>=root.getBoundingClientRect().left-4);if(root.scrollWidth>root.clientWidth&&current>=0)setActive(current);}}>
      {CHALLENGE_CARDS.map((card,i)=><article className="challenge-card" key={card.index} aria-label={'Scenario '+(i+1)}><div className="challenge-card-top"><span className="challenge-card-idx">{card.index}</span><small>{card.tag}</small></div><h3>{card.title}</h3><p className="challenge-q">{card.question}</p><p className="challenge-a">{card.takeaway}</p><div className="challenge-meta"><div><span>SOURCE RECORD</span><strong>{card.sourceRecord}</strong></div><div><span>REFERENCE BASIS</span><strong>{card.framework}</strong>{card.index==='03'&&<p><a href="https://taxation-customs.ec.europa.eu/carbon-border-adjustment-mechanism/cbam-legislation-and-guidance_en" target="_blank" rel="noreferrer">Official Commission register · checked 27 December 2026 ↗</a></p>}</div></div><a className="challenge-card-link" href={card.path} onClick={e=>{e.preventDefault();onNavigate(card.path);}}>{card.linkLabel} ↗</a></article>)}
    </div>
  </section>;
};
