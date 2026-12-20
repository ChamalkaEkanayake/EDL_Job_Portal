import React from 'react';
import logoImg from '../../assets/edl-job-portal-logo.svg';
import type { SeasonalBrandPresetId } from '../../config/seasonalBrandingConfig';
import { useSeasonalBranding } from '../../contexts/useSeasonalBranding';
import { LogoSeasonalOrnament } from './SeasonalOrnaments';

interface EdlJobPortalLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  presetOverride?: SeasonalBrandPresetId;
  disableOrnament?: boolean;
}

export const EdlJobPortalLogo: React.FC<EdlJobPortalLogoProps> = ({
  className = '',
  size = 'md',
  presetOverride,
  disableOrnament = false,
}) => {
  const { effectivePreset, effectiveLogoOrnamentEnabled } = useSeasonalBranding();

  const heightClasses = {
    sm: 'h-10 sm:h-12',
    md: 'h-14 sm:h-16',
    lg: 'h-18 sm:h-20',
    xl: 'h-24 sm:h-28',
  };

  const activePreset = presetOverride ?? effectivePreset;
  const showOrnament =
    !disableOrnament &&
    activePreset !== 'DEFAULT' &&
    (presetOverride !== undefined || effectiveLogoOrnamentEnabled);

  return (
    <div
      className={`inline-flex items-center select-none dark:bg-slate-100/95 dark:px-2.5 dark:py-1 dark:rounded-xl dark:shadow-xs transition-colors ${className}`}
    >
      <div className="relative inline-flex items-center">
        <img
          src={logoImg}
          alt="EDL Job Portal - Build Your Career with EDL"
          className={`${heightClasses[size]} w-auto object-contain transition-all`}
        />
        {showOrnament && <LogoSeasonalOrnament preset={activePreset} />}
      </div>
    </div>
  );
};
