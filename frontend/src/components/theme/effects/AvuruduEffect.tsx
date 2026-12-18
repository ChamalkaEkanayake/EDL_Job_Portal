import React from 'react';

const AVURUDU_ITEMS = [
  { left: '6%', kind: 'kokis', size: 22, duration: '12.5s', delay: '0s' },
  { left: '15%', kind: 'kavum', size: 20, duration: '14s', delay: '2.5s' },
  { left: '25%', kind: 'kokis', size: 24, duration: '11.5s', delay: '4.8s' },
  { left: '37%', kind: 'kavum', size: 19, duration: '13.5s', delay: '1.3s' },
  { left: '49%', kind: 'sun', size: 18, duration: '15s', delay: '3.9s' },
  { left: '61%', kind: 'kokis', size: 23, duration: '12s', delay: '5.5s' },
  { left: '72%', kind: 'kavum', size: 21, duration: '14.5s', delay: '2.0s' },
  { left: '83%', kind: 'kokis', size: 22, duration: '11.8s', delay: '0.7s' },
  { left: '92%', kind: 'kavum', size: 20, duration: '13.2s', delay: '4.1s' },
] as const;

const KokisSvg: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
    <circle cx="16" cy="16" r="13" stroke="#d97706" strokeWidth="2.4" fill="#fef3c7" fillOpacity="0.82" />
    <circle cx="16" cy="16" r="4.5" stroke="#b45309" strokeWidth="2" />
    <path d="M16 3v26M3 16h26M6.8 6.8l18.4 18.4M25.2 6.8L6.8 25.2" stroke="#d97706" strokeWidth="1.8" />
  </svg>
);

const KavumSvg: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
    <path
      d="M16 4c1.6 3.6 3.2 5.2 3.2 6.8 0 1.4-1.4 2.2-3.2 2.2s-3.2-.8-3.2-2.2C12.8 9.2 14.4 7.6 16 4z"
      fill="#b45309"
    />
    <ellipse cx="16" cy="20" rx="11" ry="8" fill="#92400e" stroke="#f59e0b" strokeWidth="1.8" />
    <ellipse cx="16" cy="18" rx="6.5" ry="4" fill="#b45309" fillOpacity="0.7" />
  </svg>
);

export const AvuruduEffect: React.FC = () => (
  <>
    {AVURUDU_ITEMS.map((item, idx) => (
      <span
        key={idx}
        style={{
          left: item.left,
          top: '-34px',
          animation: `edl-fall-sway ${item.duration} linear ${item.delay} infinite`,
        }}
        className="absolute select-none opacity-80 will-change-transform"
      >
        {item.kind === 'kokis' ? (
          <KokisSvg size={item.size} />
        ) : item.kind === 'kavum' ? (
          <KavumSvg size={item.size} />
        ) : (
          <span className="text-amber-500 text-lg">☀</span>
        )}
      </span>
    ))}
  </>
);
