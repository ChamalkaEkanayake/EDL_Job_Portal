import React from 'react';
import {
  SEASONAL_BRAND_PRESETS,
  type SeasonalBrandPresetId,
} from '../../config/seasonalBrandingConfig';
import { useSeasonalBranding } from '../../contexts/useSeasonalBranding';

interface OrnamentProps {
  preset: SeasonalBrandPresetId;
  className?: string;
}

/**
 * Pixel-aligned seasonal ornaments matching the 980x220 EDL Job Portal logo SVG coordinate space,
 * anchored to the circular thunderbolt orb centered at (84, 110) with radius 62.
 */
export const LogoSeasonalOrnament: React.FC<OrnamentProps> = ({ preset, className = '' }) => {
  if (preset === 'DEFAULT') return null;

  return (
    <svg
      viewBox="0 0 980 220"
      className={`absolute inset-0 w-full h-full pointer-events-none select-none overflow-visible ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="edlHatRed" x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="55%" stopColor="#dc2626" />
          <stop offset="100%" stopColor="#991b1b" />
        </linearGradient>
        <linearGradient id="edlGoldOrnament" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="60%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
        <linearGradient id="edlFlameGrad" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="45%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#ea580c" />
        </linearGradient>
      </defs>

      {preset === 'CHRISTMAS' && (
        <g transform="translate(84 52) rotate(-14)">
          {/* Subtle holly berry accent at brim corner */}
          <circle cx="-46" cy="14" r="7" fill="#15803d" />
          <circle cx="-39" cy="18" r="6" fill="#166534" />
          <circle cx="-41" cy="14" r="3.4" fill="#ef4444" />

          {/* Santa hat body curving gently to right */}
          <path
            d="M -46,6 C -42,-30 -12,-56 26,-52 C 44,-50 56,-34 50,-16 C 45,-28 28,-30 16,-16 L 44,6 Z"
            fill="url(#edlHatRed)"
            stroke="#7f1d1d"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Subtle highlight fold */}
          <path
            d="M -32,-4 C -24,-28 -4,-42 22,-42"
            fill="none"
            stroke="#fca5a5"
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.5"
          />
          {/* White pom-pom */}
          <circle cx="52" cy="-16" r="12.5" fill="#ffffff" stroke="#e2e8f0" strokeWidth="2.5" />
          {/* Fluffy white brim hugging orb */}
          <rect
            x="-52"
            y="0"
            width="104"
            height="20"
            rx="10"
            fill="#ffffff"
            stroke="#e2e8f0"
            strokeWidth="2.5"
          />
        </g>
      )}

      {preset === 'AVURUDU' && (
        <g transform="translate(132 146)">
          {/* Warm soft glow behind flame */}
          <circle
            cx="0"
            cy="-16"
            r="22"
            fill="#fde047"
            opacity="0.32"
            className="edl-brand-flicker"
          />
          {/* Traditional Clay Oil Lamp (Pahana) */}
          <ellipse cx="0" cy="14" rx="22" ry="7" fill="#b45309" stroke="#78350f" strokeWidth="2" />
          <path
            d="M -22,12 C -22,22 22,22 22,12 L 15,24 C 10,29 -10,29 -15,24 Z"
            fill="#d97706"
            stroke="#78350f"
            strokeWidth="2"
          />
          <ellipse cx="0" cy="13" rx="15" ry="4" fill="#fbbf24" opacity="0.55" />
          {/* Flame */}
          <path
            d="M 0,-28 C 9,-16 11,-4 0,6 C -11,-4 -9,-16 0,-28 Z"
            fill="url(#edlFlameGrad)"
            className="edl-brand-flicker"
          />
          <path d="M 0,-18 C 4,-11 5,-3 0,3 C -5,-3 -4,-11 0,-18 Z" fill="#fffbeb" />
        </g>
      )}

      {preset === 'VESAK' && (
        <g transform="translate(136 52)">
          {/* Hanging cord */}
          <line x1="0" y1="-34" x2="0" y2="-16" stroke="#ca8a04" strokeWidth="2.5" />
          {/* Soft lantern glow */}
          <circle cx="0" cy="4" r="26" fill="#fef08a" opacity="0.32" className="edl-brand-flicker" />
          {/* Tassels */}
          <line x1="-10" y1="22" x2="-12" y2="38" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="0" y1="24" x2="0" y2="42" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="10" y1="22" x2="12" y2="38" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" />
          {/* Octagonal Vesak Lantern (Kooduwa) */}
          <polygon
            points="-10,-16 10,-16 20,-4 20,12 10,24 -10,24 -20,12 -20,-4"
            fill="#fef9c3"
            stroke="#d97706"
            strokeWidth="2.8"
          />
          <polygon
            points="0,-14 14,4 0,22 -14,4"
            fill="#fde047"
            stroke="#b45309"
            strokeWidth="1.8"
          />
          <circle cx="0" cy="4" r="4.5" fill="#fffbeb" />
        </g>
      )}

      {preset === 'EID' && (
        <g transform="translate(128 48)">
          {/* Subtle emerald-gold glow */}
          <circle cx="0" cy="0" r="26" fill="#fde047" opacity="0.22" />
          {/* Crescent Moon */}
          <path
            d="M 8,-22 A 22,22 0 1 0 22,12 A 17,17 0 1 1 8,-22 Z"
            fill="url(#edlGoldOrnament)"
            stroke="#b45309"
            strokeWidth="1.8"
          />
          {/* Companion Star */}
          <polygon
            points="16,-14 18.5,-7.5 25,-7.5 19.8,-3.5 21.8,3 16,-1 10.2,3 12.2,-3.5 7,-7.5 13.5,-7.5"
            fill="#fef08a"
            stroke="#d97706"
            strokeWidth="1.4"
            className="edl-brand-twinkle"
          />
        </g>
      )}

      {preset === 'INDEPENDENCE' && (
        <g transform="translate(132 148)">
          {/* National tri-tone ribbon tails */}
          <path d="M -10,6 L -18,34 L -6,28 L 0,34 L 2,8 Z" fill="#7f1d1d" stroke="#ffffff" strokeWidth="1.5" />
          <path d="M 2,8 L 4,34 L 12,28 L 20,34 L 12,6 Z" fill="#15803d" stroke="#ffffff" strokeWidth="1.5" />
          {/* Rosette medallion */}
          <circle cx="1" cy="2" r="16" fill="#7f1d1d" stroke="#ffffff" strokeWidth="2.5" />
          <circle cx="1" cy="2" r="10.5" fill="none" stroke="#fbbf24" strokeWidth="3.2" />
          <circle cx="1" cy="2" r="5" fill="#ea580c" />
        </g>
      )}

      {preset === 'NEW_YEAR' && (
        <g>
          {/* Celebration sparkle cluster around orb top */}
          <path
            d="M 32,26 L 36,38 L 48,42 L 36,46 L 32,58 L 28,46 L 16,42 L 28,38 Z"
            fill="url(#edlGoldOrnament)"
            stroke="#ffffff"
            strokeWidth="1.8"
            className="edl-brand-twinkle"
          />
          <path
            d="M 134,20 L 137.5,30 L 147.5,33.5 L 137.5,37 L 134,47 L 130.5,37 L 120.5,33.5 L 130.5,30 Z"
            fill="#fde047"
            stroke="#ffffff"
            strokeWidth="1.5"
            className="edl-brand-twinkle-delayed"
          />
          <circle cx="112" cy="20" r="4" fill="#38bdf8" className="edl-brand-twinkle" />
          <circle cx="54" cy="22" r="3.5" fill="#fbbf24" className="edl-brand-twinkle-delayed" />
        </g>
      )}
    </svg>
  );
};

/**
 * Compact headwear/crest SVG designed to sit directly atop the EDL AI Robot mascot.
 */
export const ChatbotSeasonalOrnament: React.FC<OrnamentProps & { compact?: boolean }> = ({
  preset,
  compact = false,
  className = '',
}) => {
  if (preset === 'DEFAULT') return null;

  return (
    <svg
      viewBox="0 0 64 64"
      className={`absolute inset-0 w-full h-full pointer-events-none select-none overflow-visible ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="botHatRed" x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="60%" stopColor="#dc2626" />
          <stop offset="100%" stopColor="#991b1b" />
        </linearGradient>
      </defs>

      {preset === 'CHRISTMAS' && (
        <g transform="translate(32 10) rotate(-10)">
          {/* Cute tilted Santa Hat sitting cleanly on the robot dome between antennas */}
          <path
            d="M -16,4 C -13,-14 0,-22 14,-18 C 21,-16 25,-9 22,-2 C 19,-7 13,-7 8,-2 L 16,4 Z"
            fill="url(#botHatRed)"
            stroke="#7f1d1d"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="23" cy="-2" r="4.6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.3" />
          <rect
            x="-18"
            y="1"
            width="36"
            height="7.5"
            rx="3.75"
            fill="#ffffff"
            stroke="#cbd5e1"
            strokeWidth="1.3"
          />
        </g>
      )}

      {preset === 'AVURUDU' && (
        <g transform={compact ? 'translate(50 8)' : 'translate(51 6)'}>
          <circle cx="0" cy="-2" r="9" fill="#fde047" opacity="0.35" className="edl-brand-flicker" />
          <path
            d="M 0,-11 C 4,-6 5,-1 0,3 C -5,-1 -4,-6 0,-11 Z"
            fill="#facc15"
            stroke="#ea580c"
            strokeWidth="1"
            className="edl-brand-flicker"
          />
          <path
            d="M -9,3 C -9,8 9,8 9,3 L 6,9 L -6,9 Z"
            fill="#d97706"
            stroke="#78350f"
            strokeWidth="1.2"
          />
        </g>
      )}

      {preset === 'VESAK' && (
        <g transform={compact ? 'translate(50 8)' : 'translate(52 8)'}>
          <circle cx="0" cy="0" r="10" fill="#fef08a" opacity="0.38" className="edl-brand-flicker" />
          <polygon
            points="-5,-8 5,-8 9,-1 9,6 5,11 -5,11 -9,6 -9,-1"
            fill="#fef9c3"
            stroke="#d97706"
            strokeWidth="1.5"
          />
          <polygon points="0,-6 6,1 0,9 -6,1" fill="#fde047" />
          <line x1="0" y1="11" x2="0" y2="17" stroke="#ef4444" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}

      {preset === 'EID' && (
        <g transform="translate(49 6)">
          <path
            d="M 3,-9 A 9,9 0 1 0 9,5 A 7,7 0 1 1 3,-9 Z"
            fill="#fbbf24"
            stroke="#92400e"
            strokeWidth="1.1"
          />
          <polygon
            points="7,-5 8.2,-2.2 11,-2.2 8.7,-0.4 9.6,2.4 7,0.7 4.4,2.4 5.3,-0.4 3,-2.2 5.8,-2.2"
            fill="#fef08a"
            className="edl-brand-twinkle"
          />
        </g>
      )}

      {preset === 'INDEPENDENCE' && (
        <g transform="translate(50 48)">
          <path d="M -4,3 L -7,14 L -1,11 L 2,14 L 1,3 Z" fill="#7f1d1d" stroke="#ffffff" strokeWidth="0.9" />
          <path d="M 1,3 L 2,14 L 6,11 L 9,14 L 5,3 Z" fill="#15803d" stroke="#ffffff" strokeWidth="0.9" />
          <circle cx="1" cy="1" r="6.5" fill="#7f1d1d" stroke="#ffffff" strokeWidth="1.3" />
          <circle cx="1" cy="1" r="4" fill="none" stroke="#fbbf24" strokeWidth="1.6" />
        </g>
      )}

      {preset === 'NEW_YEAR' && (
        <g transform="translate(32 2)">
          <path
            d="M 0,-7 L 2.2,-1.8 L 7.5,0 L 2.2,1.8 L 0,7 L -2.2,1.8 L -7.5,0 L -2.2,-1.8 Z"
            fill="#fbbf24"
            stroke="#ffffff"
            strokeWidth="1"
            className="edl-brand-twinkle"
          />
          <path
            d="M 16,2 L 17.4,5.5 L 21,6.8 L 17.4,8.1 L 16,11.5 L 14.6,8.1 L 11,6.8 L 14.6,5.5 Z"
            fill="#fde047"
            className="edl-brand-twinkle-delayed"
          />
        </g>
      )}
    </svg>
  );
};

/**
 * Small, dignified seasonal greeting badge displayed beside the header branding when enabled.
 */
export const SeasonalGreetingPill: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { effectivePreset, effectiveGreetingPillEnabled, effectiveGreetingText } =
    useSeasonalBranding();

  if (effectivePreset === 'DEFAULT' || !effectiveGreetingPillEnabled || !effectiveGreetingText) {
    return null;
  }

  const preset = SEASONAL_BRAND_PRESETS[effectivePreset];

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border shadow-2xs select-none ${preset.badgeBgClass} ${preset.badgeTextClass} ${preset.badgeBorderClass} ${className}`}
    >
      <span aria-hidden="true">{preset.badgeEmoji}</span>
      <span>{effectiveGreetingText}</span>
    </span>
  );
};
