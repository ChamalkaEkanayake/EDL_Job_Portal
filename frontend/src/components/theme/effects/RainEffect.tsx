import React from 'react';

const RAINDROPS = [
  { left: '3%', duration: '1.15s', delay: '0s', height: 22 },
  { left: '9%', duration: '1.45s', delay: '0.35s', height: 18 },
  { left: '15%', duration: '1.1s', delay: '0.8s', height: 24 },
  { left: '21%', duration: '1.35s', delay: '0.15s', height: 20 },
  { left: '27%', duration: '1.25s', delay: '0.95s', height: 22 },
  { left: '33%', duration: '1.5s', delay: '0.5s', height: 17 },
  { left: '39%', duration: '1.2s', delay: '0.7s', height: 23 },
  { left: '45%', duration: '1.4s', delay: '0.1s', height: 19 },
  { left: '52%', duration: '1.15s', delay: '0.6s', height: 22 },
  { left: '58%', duration: '1.45s', delay: '0.25s', height: 18 },
  { left: '64%', duration: '1.2s', delay: '0.85s', height: 24 },
  { left: '70%', duration: '1.35s', delay: '0.4s', height: 20 },
  { left: '76%', duration: '1.5s', delay: '0.9s', height: 18 },
  { left: '82%', duration: '1.25s', delay: '0.2s', height: 21 },
  { left: '88%', duration: '1.4s', delay: '0.55s', height: 19 },
  { left: '94%', duration: '1.18s', delay: '0.75s', height: 23 },
];

export const RainEffect: React.FC = () => (
  <>
    {/* Subtle misty dark sky cloud gradient */}
    <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-slate-950/50 via-slate-900/15 to-transparent" />

    {/* Continuous diagonal monsoon rainfall */}
    {RAINDROPS.map((drop, idx) => (
      <span
        key={idx}
        style={{
          left: drop.left,
          top: '-28px',
          height: `${drop.height}px`,
          animation: `edl-rain-drop ${drop.duration} linear ${drop.delay} infinite`,
        }}
        className="absolute w-[1.5px] rounded-full bg-gradient-to-b from-sky-300/0 via-sky-300/60 to-sky-100/80 rotate-[12deg] will-change-transform"
      />
    ))}
  </>
);
