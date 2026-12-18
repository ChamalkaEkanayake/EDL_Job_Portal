import React from 'react';

const EID_FALL_ITEMS = [
  { left: '7%', kind: 'moon', size: 20, duration: '12.5s', delay: '0s' },
  { left: '17%', kind: 'star', size: 15, duration: '14s', delay: '2.2s' },
  { left: '28%', kind: 'lantern', size: 22, duration: '11.5s', delay: '4.4s' },
  { left: '40%', kind: 'moon', size: 18, duration: '13.5s', delay: '1.3s' },
  { left: '52%', kind: 'star', size: 16, duration: '12.2s', delay: '3.9s' },
  { left: '64%', kind: 'lantern', size: 20, duration: '13s', delay: '5.3s' },
  { left: '76%', kind: 'moon', size: 21, duration: '11.8s', delay: '2.6s' },
  { left: '87%', kind: 'star', size: 15, duration: '14.5s', delay: '0.8s' },
  { left: '94%', kind: 'lantern', size: 19, duration: '12.8s', delay: '4.1s' },
] as const;

const CrescentSvg: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
    <path
      d="M21 5.5C16 6.3 12.3 10.6 12.3 15.9c0 5.9 4.8 10.7 10.7 10.7 1.8 0 3.5-.5 5-1.3-2.5 3.3-6.5 5.5-11 5.5-7.6 0-13.8-6.2-13.8-13.8C3.2 9.8 8.7 4 15.8 3.4c1.9-.2 3.8.2 5.2 2.1z"
      fill="#eab308"
    />
  </svg>
);

const LanternSvg: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
    <path d="M16 2v4" stroke="#b45309" strokeWidth="2" strokeLinecap="round" />
    <path d="M11 8h10l2 5-2 11H11L9 13l2-5z" fill="#fef3c7" stroke="#d97706" strokeWidth="1.8" />
    <circle cx="16" cy="15" r="2.6" fill="#f59e0b" />
    <path d="M12 24h8" stroke="#047857" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const MoonEffect: React.FC = () => (
  <>
    {EID_FALL_ITEMS.map((item, idx) => (
      <span
        key={idx}
        style={{
          left: item.left,
          top: '-34px',
          animation: `edl-fall-sway ${item.duration} linear ${item.delay} infinite`,
        }}
        className="absolute select-none opacity-80 will-change-transform"
      >
        {item.kind === 'moon' ? (
          <CrescentSvg size={item.size} />
        ) : item.kind === 'lantern' ? (
          <LanternSvg size={item.size} />
        ) : (
          <span className="text-amber-500 drop-shadow-xs">✦</span>
        )}
      </span>
    ))}
  </>
);
