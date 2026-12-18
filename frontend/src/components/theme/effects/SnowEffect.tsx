import React from 'react';

const SNOW_OBJECTS = [
  { left: '4%', glyph: '❄', size: 15, duration: '11s', delay: '0s', opacity: 0.72 },
  { left: '12%', glyph: '❄', size: 11, duration: '14s', delay: '2.1s', opacity: 0.58 },
  { left: '20%', glyph: '🎄', size: 16, duration: '12.5s', delay: '4.4s', opacity: 0.76 },
  { left: '28%', glyph: '❄', size: 12, duration: '13.5s', delay: '1.2s', opacity: 0.65 },
  { left: '36%', glyph: '🔔', size: 14, duration: '11.8s', delay: '3.6s', opacity: 0.72 },
  { left: '44%', glyph: '❄', size: 11, duration: '15s', delay: '0.5s', opacity: 0.55 },
  { left: '52%', glyph: '❄', size: 15, duration: '11.5s', delay: '5.1s', opacity: 0.7 },
  { left: '61%', glyph: '🎁', size: 15, duration: '13s', delay: '2.7s', opacity: 0.72 },
  { left: '70%', glyph: '❄', size: 17, duration: '10.8s', delay: '6.2s', opacity: 0.78 },
  { left: '79%', glyph: '❄', size: 12, duration: '14.2s', delay: '1.9s', opacity: 0.6 },
  { left: '87%', glyph: '⭐', size: 14, duration: '12s', delay: '3.8s', opacity: 0.74 },
  { left: '94%', glyph: '❄', size: 14, duration: '13.8s', delay: '4.9s', opacity: 0.72 },
];

export const SnowEffect: React.FC = () => (
  <>
    {SNOW_OBJECTS.map((item, idx) => (
      <span
        key={idx}
        style={{
          left: item.left,
          top: '-32px',
          fontSize: `${item.size}px`,
          opacity: item.opacity,
          animation: `edl-fall-sway ${item.duration} linear ${item.delay} infinite`,
        }}
        className="absolute select-none text-sky-700/80 drop-shadow-xs will-change-transform"
      >
        {item.glyph}
      </span>
    ))}
  </>
);
