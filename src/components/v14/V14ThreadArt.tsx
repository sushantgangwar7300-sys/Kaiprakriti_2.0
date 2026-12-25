import React, { useId } from 'react';

const THREAD_PATHS = Array.from({ length: 44 }, (_, i) => {
  const y1 = 188 + i * 3;
  const c1y = -160 + i * 8;
  const c2y = 552 - i * 10;
  const y2 = 40 + i * 6;
  return `M5 ${y1} C180 ${c1y} 305 ${c2y} 535 ${y2}`;
});

export const V14ThreadArt: React.FC = () => {
  const gradientId = useId();
  return (
    <svg className="art" viewBox="0 0 540 380" aria-hidden="true">
      <defs>
        <linearGradient id={gradientId}>
          <stop stopColor="#64ded4" />
          <stop offset=".68" stopColor="#cfff85" />
          <stop offset="1" stopColor="#99fffa" stopOpacity=".1" />
        </linearGradient>
      </defs>
      <g fill="none" stroke={`url(#${gradientId})`} strokeWidth="1.1">
        {THREAD_PATHS.map((d, idx) => (
          <path key={idx} d={d} />
        ))}
      </g>
    </svg>
  );
};
