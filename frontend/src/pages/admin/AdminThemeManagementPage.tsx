import React, { useEffect, useState } from 'react';
import axios from 'axios';
import {
  CalendarClock,
  CheckCircle2,
  Eye,
  History,
  Palette,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Wand2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  ALL_THEME_IDS,
  THEME_CONFIGS,
  type ThemeCategory,
  type ThemeId,
} from '../../config/themeConfig';
import { type AdminThemeState } from '../../contexts/ThemeContext';
import { useTheme } from '../../contexts/useTheme';

const CATEGORY_TABS: Array<'ALL' | ThemeCategory> = ['ALL', 'Core', 'Cultural', 'Seasonal'];

export const AdminThemeManagementPage: React.FC = () => {
  const {
    globalTheme,
    previewTheme,
    prefersReducedMotion,
    isRealtimeConnected,
    setPreviewTheme,
    fetchAdminThemeConfig,
    applyGlobalTheme,
    updateThemeSettings,
    resetGlobalTheme,
  } = useTheme();

  const [adminState, setAdminState] = useState<AdminThemeState | null>(null);
  const [selectedTheme, setSelectedTheme] = useState<ThemeId>(globalTheme.currentTheme);
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | ThemeCategory>('ALL');
  const [changeNote, setChangeNote] = useState('');
  const [scheduledTheme, setScheduledTheme] = useState<ThemeId | ''>('');
  const [scheduledActivateAt, setScheduledActivateAt] = useState('');
  const [isLoadingConfig, setIsLoadingConfig] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    window.setTimeout(() => {
      setToast((prev) => (prev?.msg === msg ? null : prev));
    }, 4500);
  };

  const extractErr = (err: unknown, fallback: string) => {
    if (axios.isAxiosError(err)) {
      const serverMsg = (err.response?.data as { message?: string } | undefined)?.message;
      if (serverMsg) return serverMsg;
    }
    return fallback;
  };

  const applyAdminPayload = React.useCallback((data: AdminThemeState) => {
    setAdminState(data);
    setSelectedTheme(data.currentTheme);
    setScheduledTheme(data.scheduledTheme || '');
    setScheduledActivateAt(
      data.scheduledActivateAt ? data.scheduledActivateAt.slice(0, 16) : ''
    );
  }, []);

  const refreshAdminConfig = async () => {
    setIsLoadingConfig(true);
    try {
      const data = await fetchAdminThemeConfig();
      applyAdminPayload(data);
    } catch (err) {
      showToast(extractErr(err, 'Failed to load theme configuration.'), 'error');
    } finally {
      setIsLoadingConfig(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      try {
        const data = await fetchAdminThemeConfig();
        if (!cancelled) applyAdminPayload(data);
      } catch (err) {
        if (!cancelled) {
          showToast(extractErr(err, 'Failed to load theme configuration.'), 'error');
        }
      } finally {
        if (!cancelled) setIsLoadingConfig(false);
      }
    };
    void init();
    return () => {
      cancelled = true;
    };
  }, [fetchAdminThemeConfig, applyAdminPayload]);

  const handleApplyTheme = async (themeToApply: ThemeId) => {
    setIsSaving(true);
    try {
      const updated = await applyGlobalTheme(themeToApply, {
        animationsEnabled: adminState?.animationsEnabled ?? globalTheme.animationsEnabled,
        festiveBannerEnabled: adminState?.festiveBannerEnabled ?? globalTheme.festiveBannerEnabled,
        note: changeNote.trim() || undefined,
      });
      setAdminState(updated);
      setSelectedTheme(updated.currentTheme);
      setScheduledTheme(updated.scheduledTheme || '');
      setScheduledActivateAt('');
      setChangeNote('');
      showToast(
        `${THEME_CONFIGS[updated.currentTheme].name} applied globally to all connected users.`
      );
    } catch (err) {
      showToast(extractErr(err, 'Failed to apply global theme.'), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleOption = async (
    patch: {
      animationsEnabled?: boolean;
      festiveBannerEnabled?: boolean;
      autoSeasonalEnabled?: boolean;
    },
    successMsg: string
  ) => {
    setIsSaving(true);
    try {
      const updated = await updateThemeSettings(patch);
      setAdminState(updated);
      showToast(successMsg);
    } catch (err) {
      showToast(extractErr(err, 'Could not update theme setting.'), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduledTheme || !scheduledActivateAt) {
      showToast('Select both a target theme and activation date/time.', 'error');
      return;
    }
    setIsSaving(true);
    try {
      const updated = await updateThemeSettings({
        scheduledTheme,
        scheduledActivateAt,
      });
      setAdminState(updated);
      showToast(
        `Scheduled ${THEME_CONFIGS[scheduledTheme].name} for ${scheduledActivateAt.replace('T', ' ')}.`
      );
    } catch (err) {
      showToast(extractErr(err, 'Could not save theme schedule.'), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleClearSchedule = async () => {
    setIsSaving(true);
    try {
      const updated = await updateThemeSettings({
        scheduledTheme: '',
        scheduledActivateAt: '',
      });
      setAdminState(updated);
      setScheduledTheme('');
      setScheduledActivateAt('');
      showToast('Scheduled theme activation cleared.');
    } catch (err) {
      showToast(extractErr(err, 'Could not clear schedule.'), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetDefault = async () => {
    setIsSaving(true);
    try {
      const updated = await resetGlobalTheme();
      setAdminState(updated);
      setSelectedTheme(updated.currentTheme);
      setScheduledTheme('');
      setScheduledActivateAt('');
      setChangeNote('');
      showToast('Global portal restored to Default Theme.');
    } catch (err) {
      showToast(extractErr(err, 'Failed to reset global theme.'), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const visibleThemes = ALL_THEME_IDS.map((id) => THEME_CONFIGS[id]).filter(
    (item) => categoryFilter === 'ALL' || item.category === categoryFilter
  );

  const activeConfig = THEME_CONFIGS[globalTheme.currentTheme];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <Palette className="w-6 h-6 text-sky-600" />
            <span>Global Dynamic Theme Management</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Control the active visual theme, festive animations, and scheduled rollouts across all
            EDL Job Portal workspaces in real time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold ${
              isRealtimeConnected
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-amber-50 border-amber-200 text-amber-700'
            }`}
          >
            {isRealtimeConnected ? (
              <Wifi className="w-3.5 h-3.5" />
            ) : (
              <WifiOff className="w-3.5 h-3.5" />
            )}
            <span>{isRealtimeConnected ? 'Live SSE Broadcast Active' : 'SSE Reconnecting...'}</span>
          </span>

          <button
            type="button"
            disabled={isSaving}
            onClick={() => void handleResetDefault()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-bold shadow-2xs transition cursor-pointer disabled:opacity-60"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Default Theme</span>
          </button>
        </div>
      </div>

      {/* Toast Feedback */}
      {toast && (
        <div
          className={`px-4 py-3 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-2 shadow-2xs ${
            toast.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {toast.msg}
          </span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="p-1 rounded-lg hover:bg-white/60 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Active Global Status + Controls Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Current Global Theme Summary & Controls */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-sky-50 border border-sky-200 text-2xl flex items-center justify-center shrink-0">
                {activeConfig.icon}
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Active Global Theme (PostgreSQL)
                </span>
                <h2 className="text-lg font-bold text-slate-900">{activeConfig.name}</h2>
                <p className="text-xs text-slate-500">
                  Last updated by <strong>{adminState?.updatedByName || 'System'}</strong>
                  {adminState?.updatedAt ? ` • ${adminState.updatedAt}` : ''}
                </p>
              </div>
            </div>

            {previewTheme && (
              <button
                type="button"
                onClick={() => setPreviewTheme(null)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Exit Preview ({THEME_CONFIGS[previewTheme].name})</span>
              </button>
            )}
          </div>

          {/* Toggle Switches */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <p className="text-xs font-bold text-slate-800">Global Animations</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Falling objects, Monsoon Rain &amp; Lightning
                </p>
              </div>
              <input
                type="checkbox"
                checked={globalTheme.animationsEnabled}
                disabled={isSaving}
                onChange={(e) =>
                  void handleToggleOption(
                    { animationsEnabled: e.target.checked },
                    `Global animations ${e.target.checked ? 'enabled' : 'disabled'}.`
                  )
                }
                className="w-4 h-4 rounded text-sky-600 focus:ring-sky-500"
              />
            </label>

            <label className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <p className="text-xs font-bold text-slate-800">Festive Header Banner</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Greeting strip on seasonal themes
                </p>
              </div>
              <input
                type="checkbox"
                checked={globalTheme.festiveBannerEnabled}
                disabled={isSaving}
                onChange={(e) =>
                  void handleToggleOption(
                    { festiveBannerEnabled: e.target.checked },
                    `Festive banner ${e.target.checked ? 'enabled' : 'hidden'}.`
                  )
                }
                className="w-4 h-4 rounded text-sky-600 focus:ring-sky-500"
              />
            </label>
          </div>

          {prefersReducedMotion && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
              Your OS / browser currently has <strong>prefers-reduced-motion</strong> enabled, so
              background decorative animations are automatically paused on this device.
            </div>
          )}

          {/* Selected Theme Apply Bar */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs">
                <span className="text-slate-500">Selected Theme:</span>{' '}
                <strong className="text-slate-900">
                  {THEME_CONFIGS[selectedTheme].icon} {THEME_CONFIGS[selectedTheme].name}
                </strong>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setPreviewTheme(previewTheme === selectedTheme ? null : selectedTheme)
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{previewTheme === selectedTheme ? 'Stop Preview' : 'Live Preview'}</span>
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => void handleApplyTheme(selectedTheme)}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-60"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>Apply Theme Globally</span>
                </button>
              </div>
            </div>

            <input
              type="text"
              value={changeNote}
              onChange={(e) => setChangeNote(e.target.value)}
              placeholder="Optional change note (e.g., Avurudu Recruitment Campaign 2027)..."
              className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
            />
          </div>
        </div>

        {/* Right: Scheduled Theme Activation */}
        <form
          onSubmit={(e) => void handleSaveSchedule(e)}
          className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 flex flex-col justify-between space-y-4"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-sky-600" />
                <span>Scheduled Theme Rollout</span>
              </h3>
              {adminState?.scheduledTheme && (
                <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-[10px] font-bold text-amber-700">
                  Scheduled
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Optionally schedule any theme to activate automatically at a future date and time.
              Manual Apply immediately overrides pending schedules.
            </p>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Target Theme
              </label>
              <select
                value={scheduledTheme}
                onChange={(e) => setScheduledTheme((e.target.value as ThemeId) || '')}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
              >
                <option value="">-- Select theme to schedule --</option>
                {ALL_THEME_IDS.map((id) => (
                  <option key={id} value={id}>
                    {THEME_CONFIGS[id].icon} {THEME_CONFIGS[id].name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Activation Date &amp; Time
              </label>
              <input
                type="datetime-local"
                value={scheduledActivateAt}
                onChange={(e) => setScheduledActivateAt(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
              />
            </div>

            {adminState?.scheduledTheme && adminState.scheduledActivateAt && (
              <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900">
                Pending: <strong>{THEME_CONFIGS[adminState.scheduledTheme].name}</strong> at{' '}
                <span className="font-mono">
                  {adminState.scheduledActivateAt.replace('T', ' ').slice(0, 16)}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            {adminState?.scheduledTheme && (
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void handleClearSchedule()}
                className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer disabled:opacity-60"
            >
              Save Schedule
            </button>
          </div>
        </form>
      </div>

      {/* Category Filter + 10 Theme Cards */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-sky-600" />
            <span>Available Portal Themes ({ALL_THEME_IDS.length})</span>
          </h3>

          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORY_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setCategoryFilter(tab)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                  categoryFilter === tab
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {tab === 'ALL' ? 'All Themes (10)' : tab}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visibleThemes.map((theme) => {
            const isActiveGlobal = globalTheme.currentTheme === theme.id;
            const isPreviewing = previewTheme === theme.id;
            const isSelected = selectedTheme === theme.id;

            return (
              <div
                key={theme.id}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                onClick={() => setSelectedTheme(theme.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedTheme(theme.id);
                  }
                }}
                className={`rounded-2xl border p-4 bg-white transition-all cursor-pointer flex flex-col justify-between gap-4 focus:outline-none focus:ring-2 focus:ring-sky-500 ${
                  isActiveGlobal
                    ? 'border-emerald-400 ring-2 ring-emerald-500/20 shadow-sm'
                    : isSelected
                    ? 'border-sky-400 ring-2 ring-sky-500/20 shadow-sm'
                    : 'border-slate-200/90 hover:border-sky-300 shadow-2xs'
                }`}
              >
                <div className="space-y-3">
                  {/* Mini Live UI Swatch Preview */}
                  <div
                    style={{ backgroundColor: theme.cssVars['--color-background'] }}
                    className="h-24 rounded-xl p-2.5 border flex flex-col justify-between overflow-hidden"
                  >
                    <div
                      style={{
                        backgroundColor: theme.cssVars['--color-navbar'],
                        borderColor: theme.cssVars['--color-border'],
                      }}
                      className="h-5 rounded-md border px-2 flex items-center justify-between"
                    >
                      <span
                        style={{ backgroundColor: theme.cssVars['--color-primary'] }}
                        className="w-8 h-2 rounded-full"
                      />
                      <span
                        style={{ backgroundColor: theme.cssVars['--color-accent'] }}
                        className="w-3 h-2 rounded-full"
                      />
                    </div>
                    <div className="flex gap-2 flex-1 mt-1.5">
                      <div
                        style={{ backgroundColor: theme.cssVars['--color-sidebar'] }}
                        className="w-10 rounded-md"
                      />
                      <div
                        style={{
                          backgroundColor: theme.cssVars['--color-surface'],
                          borderColor: theme.cssVars['--color-border'],
                        }}
                        className="flex-1 rounded-md border p-1.5 flex items-end justify-between"
                      >
                        <span
                          style={{ color: theme.cssVars['--color-text'] }}
                          className="text-[10px] font-bold"
                        >
                          {theme.icon} Aa
                        </span>
                        <span
                          style={{ backgroundColor: theme.cssVars['--color-primary'] }}
                          className="w-9 h-2.5 rounded"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Title, Badges, Description */}
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-lg shrink-0">{theme.icon}</span>
                        <h4 className="text-sm font-bold text-slate-900 truncate">{theme.name}</h4>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {isActiveGlobal && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                            Active
                          </span>
                        )}
                        {isPreviewing && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[10px] font-bold">
                            Preview
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                      {theme.shortDescription}
                    </p>
                  </div>

                  {/* Color Dots */}
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <div className="flex items-center gap-1.5">
                      {theme.previewSwatches.map((hex) => (
                        <span
                          key={hex}
                          style={{ backgroundColor: hex }}
                          className="w-3.5 h-3.5 rounded-full border border-slate-300/80"
                          title={hex}
                        />
                      ))}
                    </div>
                    <span>
                      {theme.category}
                      {theme.hasAnimation ? ' • Animated' : ''}
                    </span>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedTheme(theme.id);
                      setPreviewTheme(isPreviewing ? null : theme.id);
                    }}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                      isPreviewing
                        ? 'bg-amber-50 border-amber-300 text-amber-800'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{isPreviewing ? 'Exit Preview' : 'Preview'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isSaving || (isActiveGlobal && !previewTheme)}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedTheme(theme.id);
                      void handleApplyTheme(theme.id);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{isActiveGlobal ? 'Applied' : 'Apply Theme'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Theme Change History Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <History className="w-4 h-4 text-sky-600" />
              <span>Theme Change History (PostgreSQL Audit)</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Immutable administrative trail of global theme activations and option updates.
            </p>
          </div>
          <button
            type="button"
            disabled={isLoadingConfig}
            onClick={() => void refreshAdminConfig()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingConfig ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Transition</th>
                <th className="py-3 px-4">Options</th>
                <th className="py-3 px-4">Administrator</th>
                <th className="py-3 px-4">Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {!adminState || adminState.history.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400">
                    No global theme changes recorded yet.
                  </td>
                </tr>
              ) : (
                adminState.history.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                      {item.changedAt}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="text-slate-500">{THEME_CONFIGS[item.previousTheme].name}</span>{' '}
                      <span className="text-slate-400">→</span>{' '}
                      <span className="font-bold text-slate-900">
                        {THEME_CONFIGS[item.newTheme].icon} {THEME_CONFIGS[item.newTheme].name}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-[11px] text-slate-600">
                      {item.animationsEnabled ? 'Anim ON' : 'Anim OFF'} •{' '}
                      {item.festiveBannerEnabled ? 'Banner ON' : 'Banner OFF'}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-800">{item.changedByName}</span>
                      <span className="block text-[11px] text-slate-400">{item.changedByEmail}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs truncate">{item.note}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
