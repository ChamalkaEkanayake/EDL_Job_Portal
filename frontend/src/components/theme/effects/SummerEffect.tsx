import React from 'react';

const SUMMER_ITEMS = [
  { left: '8%', glyph: '☀️', size: 17, duration: '12.5s', delay: '0s' },
  { left: '20%', glyph: '🌺', size: 16, duration: '14s', delay: '2.2s' },
  { left: '33%', glyph: '🌴', size: 16, duration: '13s', delay: '4.5s' },
  { left: '46%', glyph: '✨', size: 15, duration: '11.5s', delay: '1.3s' },
  { left: '59%', glyph: '🍋', size: 15, duration: '13.8s', delay: '3.4s' },
  { left: '72%', glyph: '🌺', size: 17, duration: '12.2s', delay: '5.1s' },
  { left: '84%', glyph: '☀️', size: 16, duration: '14.4s', delay: '2.7s' },
  { left: '93%', glyph: '✨', size: 15, duration: '11.8s', delay: '0.9s' },
];

export const SummerEffect: React.FC = () => (
  <>
    {SUMMER_ITEMS.map((item, idx) => (
      <span
        key={idx}
        style={{
          left: item.left,
          top: '-32px',
          fontSize: `${item.size}px`,
          opacity: 0.72,
          animation: `edl-fall-sway ${item.duration} linear ${item.delay} infinite`,
        }}
        className="absolute select-none will-change-transform"
      >
        {item.glyph}
      </span>
    ))}
  </>
);
