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
    {/* Subtle storm flash wash across sky during thunder strikes */}
    <div
      style={{ animation: 'edl-lightning-flash 7.5s ease-in-out 1.2s infinite' }}
      className="absolute inset-0 bg-sky-100 opacity-0"
    />

    {/* Top dark storm cloud gradient */}
    <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-slate-950/55 via-slate-900/20 to-transparent" />

    {/* Jagged lightning bolt #1 (left-center) */}
    <svg
      viewBox="0 0 80 180"
      fill="none"
      style={{
        left: '20%',
        top: '4%',
        animation: 'edl-lightning-bolt 7.5s ease-out 1.2s infinite',
      }}
      className="absolute w-16 sm:w-20 h-40 sm:h-48 opacity-0 drop-shadow-[0_0_16px_rgba(125,211,252,0.9)]"
    >
      <path
        d="M44 4L22 68h18L26 122h16L20 176l42-66H44l18-48H44L56 4H44z"
        fill="#e0f2fe"
        stroke="#7dd3fc"
        strokeWidth="1.5"
      />
    </svg>

    {/* Jagged lightning bolt #2 (right-center, staggered interval) */}
    <svg
      viewBox="0 0 80 180"
      fill="none"
      style={{
        right: '18%',
        top: '7%',
        animation: 'edl-lightning-bolt 11.2s ease-out 5.4s infinite',
      }}
      className="absolute w-14 sm:w-16 h-36 sm:h-44 opacity-0 drop-shadow-[0_0_14px_rgba(186,230,253,0.85)]"
    >
      <path
        d="M36 6L52 62H36L48 114H34L54 174 16 106h16L20 56h18L24 6h12z"
        fill="#f0f9ff"
        stroke="#38bdf8"
        strokeWidth="1.5"
      />
    </svg>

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
