import React, { useState } from 'react';
import { V14StudyBlock } from '../../data/v14Content';

interface V14StudySectionProps {
  kicker: string;
  blocks: V14StudyBlock[];
  checklist: string[];
  sourcesNote: string;
  sources: { label: string; url: string }[];
  footerLinks: { label: string; path: string }[];
  onNavigate: (path: string) => void;
}

export const V14StudySection: React.FC<V14StudySectionProps> = ({
  kicker,
  blocks,
  checklist,
  sourcesNote,
  sources,
  footerLinks,
  onNavigate,
}) => {
  const [checked, setChecked] = useState<Record<number, boolean>>({});

  return (
    <div className="study">
      <small>{kicker}</small>
      {blocks.map((block, idx) => {
        if (block.type === 'h2') {
          return <h2 key={idx}>{block.text}</h2>;
        }
        if (block.type === 'h3') {
          return <h3 key={idx}>{block.text}</h3>;
        }
        if (block.type === 'p') {
          return <p key={idx}>{block.text}</p>;
        }
        if (block.type === 'example') {
          return (
            <div className="example" key={idx}>
              <h3>{block.heading}</h3>
              {block.paragraphs?.map((para, pIdx) => (
                <p key={pIdx}>{para}</p>
              ))}
            </div>
          );
        }
        if (block.type === 'details') {
          return (
            <details key={idx}>
              <summary>{block.summary}</summary>
              <p>{block.text}</p>
            </details>
          );
        }
        return null;
      })}

      <h2>Working checklist</h2>
      <p>Tick items as you review them. Your selections stay on this page.</p>
      {checklist.map((item, idx) => (
        <label key={idx}>
          <input
            type="checkbox"
            checked={Boolean(checked[idx])}
            onChange={(e) => setChecked((prev) => ({ ...prev, [idx]: e.target.checked }))}
          />
          <span>{item}</span>
        </label>
      ))}

      <div className="notes">
        <strong>Sources and further reading</strong>
        <p>{sourcesNote}</p>
        {sources.map((src, idx) => (
          <a key={idx} href={src.url} target="_blank" rel="noreferrer">
            {src.label}
          </a>
        ))}
        <hr />
        {footerLinks.map((fl, idx) => (
          <a
            key={idx}
            href={fl.path}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(fl.path);
            }}
          >
            {fl.label}
          </a>
        ))}
      </div>
    </div>
  );
};
