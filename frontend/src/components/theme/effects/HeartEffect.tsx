import React from 'react';

const HEARTS = [
  { left: '6%', glyph: '♥', color: '#e11d48', size: 16, duration: '11.5s', delay: '0s', opacity: 0.56 },
  { left: '15%', glyph: '💖', color: '#ec4899', size: 14, duration: '14s', delay: '2.9s', opacity: 0.52 },
  { left: '25%', glyph: '♥', color: '#f43f5e', size: 18, duration: '11.2s', delay: '1.4s', opacity: 0.58 },
  { left: '36%', glyph: '💗', color: '#db2777', size: 14, duration: '13.5s', delay: '4.5s', opacity: 0.52 },
  { left: '48%', glyph: '♥', color: '#e11d48', size: 17, duration: '12.2s', delay: '2.1s', opacity: 0.56 },
  { left: '60%', glyph: '♥', color: '#ec4899', size: 14, duration: '14.6s', delay: '5.3s', opacity: 0.5 },
  { left: '72%', glyph: '💖', color: '#f43f5e', size: 16, duration: '11.8s', delay: '0.8s', opacity: 0.58 },
  { left: '83%', glyph: '♥', color: '#be123c', size: 15, duration: '13.2s', delay: '3.7s', opacity: 0.54 },
  { left: '92%', glyph: '♥', color: '#e11d48', size: 16, duration: '12.5s', delay: '1.9s', opacity: 0.55 },
];

export const HeartEffect: React.FC = () => (
  <>
    {HEARTS.map((heart, idx) => (
      <span
        key={idx}
        style={{
          left: heart.left,
          top: '-30px',
          fontSize: `${heart.size}px`,
          color: heart.color,
          opacity: heart.opacity,
          animation: `edl-fall-sway ${heart.duration} linear ${heart.delay} infinite`,
        }}
        className="absolute select-none will-change-transform"
      >
        {heart.glyph}
      </span>
    ))}
  </>
);
