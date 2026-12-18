import React from 'react';

const NEW_YEAR_ITEMS = [
  { left: '6%', kind: 'confetti', color: '#f59e0b', delay: '0s', duration: '11s' },
  { left: '15%', kind: 'spark', glyph: '✨', delay: '2.1s', duration: '13s' },
  { left: '25%', kind: 'confetti', color: '#0284c7', delay: '4.2s', duration: '12s' },
  { left: '36%', kind: 'spark', glyph: '🎆', delay: '1.1s', duration: '14s' },
  { left: '47%', kind: 'confetti', color: '#ec4899', delay: '3.4s', duration: '11.5s' },
  { left: '58%', kind: 'spark', glyph: '🎉', delay: '0.6s', duration: '13.2s' },
  { left: '69%', kind: 'confetti', color: '#10b981', delay: '2.7s', duration: '12.4s' },
  { left: '80%', kind: 'spark', glyph: '✨', delay: '4.8s', duration: '11.8s' },
  { left: '91%', kind: 'confetti', color: '#f59e0b', delay: '1.7s', duration: '13.6s' },
] as const;

export const NewYearEffect: React.FC = () => (
  <>
    {NEW_YEAR_ITEMS.map((item, idx) =>
      item.kind === 'confetti' ? (
        <span
          key={idx}
          style={{
            left: item.left,
            top: '-28px',
            backgroundColor: item.color,
            animation: `edl-fall-sway ${item.duration} linear ${item.delay} infinite`,
          }}
          className="absolute w-2.5 h-3.5 rounded-xs opacity-80 will-change-transform"
        />
      ) : (
        <span
          key={idx}
          style={{
            left: item.left,
            top: '-32px',
            fontSize: '16px',
            opacity: 0.82,
            animation: `edl-fall-sway ${item.duration} linear ${item.delay} infinite`,
          }}
          className="absolute select-none will-change-transform"
        >
          {item.glyph}
        </span>
      )
    )}
  </>
);
