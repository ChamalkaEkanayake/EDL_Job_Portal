import React from 'react';

const HALLOWEEN_SPRITES = [
  { left: '7%', glyph: '🎃', size: 19, duration: '12.5s', delay: '0s' },
  { left: '18%', glyph: '🦇', size: 16, duration: '14s', delay: '2.3s' },
  { left: '30%', glyph: '👻', size: 18, duration: '11.5s', delay: '4.1s' },
  { left: '43%', glyph: '🎃', size: 17, duration: '13.5s', delay: '1.2s' },
  { left: '56%', glyph: '🕷️', size: 15, duration: '12.2s', delay: '3.6s' },
  { left: '68%', glyph: '👻', size: 18, duration: '14.2s', delay: '0.7s' },
  { left: '80%', glyph: '🎃', size: 19, duration: '11.8s', delay: '2.9s' },
  { left: '91%', glyph: '🦇', size: 16, duration: '13s', delay: '4.8s' },
];

export const HalloweenEffect: React.FC = () => (
  <>
    {HALLOWEEN_SPRITES.map((item, idx) => (
      <span
        key={idx}
        style={{
          left: item.left,
          top: '-32px',
          fontSize: `${item.size}px`,
          opacity: 0.78,
          animation: `edl-fall-sway ${item.duration} linear ${item.delay} infinite`,
        }}
        className="absolute select-none drop-shadow-xs will-change-transform"
      >
        {item.glyph}
      </span>
    ))}
  </>
);
