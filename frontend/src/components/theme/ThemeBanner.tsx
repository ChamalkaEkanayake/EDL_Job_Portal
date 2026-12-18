import React from 'react';
import { Eye, Sparkles, X } from 'lucide-react';
import { useTheme } from '../../contexts/useTheme';

/**
 * Renders a slim global seasonal banner when enabled, and/or an Admin live-preview strip
 * so administrators know immediately when previewing locally before clicking Apply globally.
 */
export const ThemeBanner: React.FC<{ isAdmin?: boolean }> = ({ isAdmin = false }) => {
  const {
    themeConfig,
    effectiveBannerEnabled,
    previewTheme,
    setPreviewTheme,
    applyGlobalTheme,
  } = useTheme();

  if (!previewTheme && !effectiveBannerEnabled) {
    return null;
  }

  return (
    <div className="shrink-0 z-20">
      {previewTheme && (
        <div className="bg-slate-900 text-white px-4 sm:px-6 py-2 text-xs flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/40">
          <div className="flex items-center gap-2">
            <Eye className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>
              <strong>Admin Preview Mode:</strong> Viewing{' '}
              <span className="font-bold text-amber-300">{themeConfig.name}</span> locally. Global
              users are not affected yet.
            </span>
          </div>
          <div className="flex items-center gap-2">
            {isAdmin && (
              <button
                type="button"
                onClick={() => void applyGlobalTheme(previewTheme)}
                className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-[11px] transition cursor-pointer"
              >
                Apply Globally
              </button>
            )}
            <button
              type="button"
              onClick={() => setPreviewTheme(null)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-[11px] transition cursor-pointer"
            >
              <X className="w-3 h-3" />
              <span>Exit Preview</span>
            </button>
          </div>
        </div>
      )}

      {effectiveBannerEnabled && themeConfig.hasBanner && (
        <div
          style={{
            background: 'var(--color-banner-bg)',
            color: 'var(--color-banner-text)',
            borderColor: 'var(--color-banner-border)',
          }}
          className="px-4 sm:px-6 py-2 border-b flex items-center justify-center gap-2 text-center shadow-2xs"
        >
          <span className="text-sm shrink-0" aria-hidden="true">
            {themeConfig.icon}
          </span>
          <div className="text-[11px] sm:text-xs flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5">
            <span className="font-bold inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3 shrink-0" />
              {themeConfig.bannerTitle}
            </span>
            <span className="opacity-85 hidden sm:inline">• {themeConfig.bannerSubtitle}</span>
          </div>
        </div>
      )}
    </div>
  );
};
