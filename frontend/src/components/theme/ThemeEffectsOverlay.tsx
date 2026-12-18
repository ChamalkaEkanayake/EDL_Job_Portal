import React from 'react';
import { useTheme } from '../../contexts/useTheme';
import { SnowEffect } from './effects/SnowEffect';
import { AvuruduEffect } from './effects/AvuruduEffect';
import { MoonEffect } from './effects/MoonEffect';
import { HeartEffect } from './effects/HeartEffect';
import { HalloweenEffect } from './effects/HalloweenEffect';
import { NewYearEffect } from './effects/NewYearEffect';
import { SummerEffect } from './effects/SummerEffect';
import { RainEffect } from './effects/RainEffect';

/**
 * Renders lightweight, non-interactive decorative animations above the portal background
 * without ever capturing pointer events or interfering with forms, navigation, or modals.
 */
export const ThemeEffectsOverlay: React.FC = () => {
  const { effectiveThemeId, effectiveAnimationsEnabled } = useTheme();

  if (!effectiveAnimationsEnabled) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-40 overflow-hidden pointer-events-none edl-theme-effect-layer"
    >
      {effectiveThemeId === 'CHRISTMAS' && <SnowEffect />}
      {effectiveThemeId === 'AVURUDU' && <AvuruduEffect />}
      {effectiveThemeId === 'EID' && <MoonEffect />}
      {effectiveThemeId === 'VALENTINE' && <HeartEffect />}
      {effectiveThemeId === 'HALLOWEEN' && <HalloweenEffect />}
      {effectiveThemeId === 'NEW_YEAR' && <NewYearEffect />}
      {effectiveThemeId === 'SUMMER' && <SummerEffect />}
      {effectiveThemeId === 'MONSOON' && <RainEffect />}
    </div>
  );
};
