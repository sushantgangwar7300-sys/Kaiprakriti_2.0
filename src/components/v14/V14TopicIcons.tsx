import React from 'react';

interface V14TopicIconProps {
  id: 'cbam' | 'brsr' | 'ghg' | 'carbon' | 'academy';
}

export const V14TopicIcon: React.FC<V14TopicIconProps> = ({ id }) => {
  switch (id) {
    case 'cbam':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <path d="M4 12h32M7 14l4 16h19l5-16M12 10V4h14v6M4 35q5-4 10 0t10 0t10 0" />
        </svg>
      );
    case 'brsr':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <path d="M8 3h24v33H8zM14 11h12M14 18h12M14 26l4 4 8-8" />
        </svg>
      );
    case 'ghg':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <path d="M4 34h32M8 30V18h5v12M18 30V6h5v24M28 30V13h5v17" />
        </svg>
      );
    case 'carbon':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <path d="M5 33Q0 6 35 4Q37 35 5 33L26 13M15 23V13M19 19h9" />
        </svg>
      );
    case 'academy':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <path d="M3 12L20 4l17 8-17 9zM10 17v11q10 8 20 0V17M36 13v16" />
        </svg>
      );
  }
};
