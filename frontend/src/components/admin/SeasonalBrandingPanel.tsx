import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Radio,
  RotateCcw,
  Save,
  Sparkles,
} from 'lucide-react';
import aiRobotIcon from '../../assets/ai-robot-only.png';
import {
  ALL_BRAND_PRESET_IDS,
  SEASONAL_BRAND_PRESETS,
  type SeasonalBrandPresetId,
} from '../../config/seasonalBrandingConfig';
import { useSeasonalBranding } from '../../contexts/useSeasonalBranding';
import { EdlJobPortalLogo } from '../common/EdlJobPortalLogo';
import { ChatbotSeasonalOrnament } from '../common/SeasonalOrnaments';

interface SeasonalBrandingPanelProps {
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

export const SeasonalBrandingPanel: React.FC<SeasonalBrandingPanelProps> = ({ onNotify }) => {
  const {
    globalBranding,
    previewOverrides,
    isRealtimeConnected,
    setPreviewOverrides,
    fetchAdminBranding,
    applySeasonalBranding,
    resetSeasonalBranding,
  } = useSeasonalBranding();

  const [selectedPreset, setSelectedPreset] = useState<SeasonalBrandPresetId>(
    globalBranding.activePreset
  );
  const [logoOrnamentEnabled, setLogoOrnamentEnabled] = useState<boolean>(
    globalBranding.logoOrnamentEnabled
  );
  const [chatbotOrnamentEnabled, setChatbotOrnamentEnabled] = useState<boolean>(
    globalBranding.chatbotOrnamentEnabled
  );
  const [greetingPillEnabled, setGreetingPillEnabled] = useState<boolean>(
    globalBranding.greetingPillEnabled
  );
  const [customGreeting, setCustomGreeting] = useState<string>(globalBranding.customGreeting);
  const [updatedByName, setUpdatedByName] = useState<string>('System');
  const [updatedAt, setUpdatedAt] = useState<string>(globalBranding.updatedAt);
  const [isLoadingAdmin, setIsLoadingAdmin] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setIsLoadingAdmin(true);
      try {
        const adminData = await fetchAdminBranding();
        if (!active) return;
        setSelectedPreset(adminData.activePreset);
        setLogoOrnamentEnabled(adminData.logoOrnamentEnabled);
        setChatbotOrnamentEnabled(adminData.chatbotOrnamentEnabled);
        setGreetingPillEnabled(adminData.greetingPillEnabled);
        setCustomGreeting(adminData.customGreeting || '');
        setUpdatedByName(adminData.updatedByName || 'System');
        setUpdatedAt(adminData.updatedAt || '');
      } catch {
        // Keep cached public branding state
      } finally {
        if (active) setIsLoadingAdmin(false);
      }
    };
    void load();

    return () => {
      active = false;
      setPreviewOverrides(null);
    };
  }, [fetchAdminBranding, setPreviewOverrides]);

  const isPreviewing = previewOverrides !== null;

  const updatePreviewIfActive = (
    next: Partial<{
      activePreset: SeasonalBrandPresetId;
      logoOrnamentEnabled: boolean;
      chatbotOrnamentEnabled: boolean;
      greetingPillEnabled: boolean;
      customGreeting: string;
    }>
  ) => {
    if (!previewOverrides) return;
    setPreviewOverrides({
      activePreset: next.activePreset ?? selectedPreset,
      logoOrnamentEnabled: next.logoOrnamentEnabled ?? logoOrnamentEnabled,
      chatbotOrnamentEnabled: next.chatbotOrnamentEnabled ?? chatbotOrnamentEnabled,
      greetingPillEnabled: next.greetingPillEnabled ?? greetingPillEnabled,
      customGreeting: next.customGreeting ?? customGreeting,
    });
  };

  const handleTogglePreview = (presetId?: SeasonalBrandPresetId) => {
    const targetPreset = presetId ?? selectedPreset;
    if (presetId) {
      setSelectedPreset(presetId);
    }

    if (
      previewOverrides &&
      previewOverrides.activePreset === targetPreset &&
      presetId === undefined
    ) {
      setPreviewOverrides(null);
      return;
    }

    if (
      previewOverrides &&
      presetId !== undefined &&
      previewOverrides.activePreset === presetId
    ) {
      setPreviewOverrides(null);
      return;
    }

    setPreviewOverrides({
      activePreset: targetPreset,
      logoOrnamentEnabled,
      chatbotOrnamentEnabled,
      greetingPillEnabled,
      customGreeting,
    });
  };

  const handleApplyGlobally = async () => {
    setIsSaving(true);
    try {
      const saved = await applySeasonalBranding({
        activePreset: selectedPreset,
        logoOrnamentEnabled,
        chatbotOrnamentEnabled,
        greetingPillEnabled,
        customGreeting,
      });
      setSelectedPreset(saved.activePreset);
      setLogoOrnamentEnabled(saved.logoOrnamentEnabled);
      setChatbotOrnamentEnabled(saved.chatbotOrnamentEnabled);
      setGreetingPillEnabled(saved.greetingPillEnabled);
      setCustomGreeting(saved.customGreeting || '');
      setUpdatedByName(saved.updatedByName || 'Admin');
      setUpdatedAt(saved.updatedAt || '');
      onNotify(
        `Applied "${SEASONAL_BRAND_PRESETS[saved.activePreset].name}" across all portals.`,
        'success'
      );
    } catch {
      onNotify('Failed to publish seasonal branding update.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = async () => {
    setIsSaving(true);
    try {
      const saved = await resetSeasonalBranding();
      setSelectedPreset(saved.activePreset);
      setLogoOrnamentEnabled(saved.logoOrnamentEnabled);
      setChatbotOrnamentEnabled(saved.chatbotOrnamentEnabled);
      setGreetingPillEnabled(saved.greetingPillEnabled);
      setCustomGreeting('');
      setUpdatedByName(saved.updatedByName || 'Admin');
      setUpdatedAt(saved.updatedAt || '');
      onNotify('Restored official EDL standard corporate branding.', 'success');
    } catch {
      onNotify('Failed to reset seasonal branding.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const draftDefinition = SEASONAL_BRAND_PRESETS[selectedPreset];
  const liveDefinition = SEASONAL_BRAND_PRESETS[globalBranding.activePreset];

  return (
    <div className="space-y-6">
      {/* Summary & Global Actions Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-sky-600" />
                <span>Enterprise Seasonal Branding &amp; Logo Ornaments</span>
              </h2>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                  isRealtimeConnected
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                <Radio className="w-3 h-3" />
                <span>{isRealtimeConnected ? 'Live Sync Active' : 'Polling Fallback'}</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Deploy dignified holiday ornaments onto the official EDL Logo and AI Assistant mascot
              across Public, Applicant, HR, Director Board, and Admin portals in real time.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleTogglePreview()}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                isPreviewing
                  ? 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {isPreviewing ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{isPreviewing ? 'Exit Preview' : 'Preview Locally'}</span>
            </button>

            <button
              type="button"
              disabled={isSaving}
              onClick={() => void handleReset()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset to Standard</span>
            </button>

            <button
              type="button"
              disabled={isSaving}
              onClick={() => void handleApplyGlobally()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-2xs transition cursor-pointer disabled:opacity-60"
            >
              {isSaving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>Apply Globally</span>
            </button>
          </div>
        </div>

        {/* Status Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-slate-500 font-medium">Currently Deployed:</span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${liveDefinition.badgeBgClass} ${liveDefinition.badgeTextClass} ${liveDefinition.badgeBorderClass}`}
            >
              <span>{liveDefinition.badgeEmoji}</span>
              <span>{liveDefinition.name}</span>
            </span>
            {isPreviewing && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                Local Preview: {draftDefinition.name}
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-500">
            {isLoadingAdmin ? (
              <span>Syncing branding metadata...</span>
            ) : (
              <span>
                Last updated by <strong className="text-slate-700">{updatedByName}</strong>
                {updatedAt ? ` • ${updatedAt.replace('T', ' ').slice(0, 16)}` : ''}
              </span>
            )}
          </div>
        </div>

        {/* Preset Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {ALL_BRAND_PRESET_IDS.map((presetId) => {
            const preset = SEASONAL_BRAND_PRESETS[presetId];
            const isSelected = selectedPreset === presetId;
            const isLive = globalBranding.activePreset === presetId;
            const isPreviewedCard = previewOverrides?.activePreset === presetId;

            return (
              <div
                key={presetId}
                onClick={() => {
                  setSelectedPreset(presetId);
                  updatePreviewIfActive({ activePreset: presetId });
                }}
                className={`rounded-2xl border p-4 transition cursor-pointer flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'border-sky-500 bg-sky-50/40 ring-2 ring-sky-200/70'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-lg shrink-0" aria-hidden="true">
                        {preset.badgeEmoji}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-xs font-bold text-slate-900 truncate">{preset.name}</h3>
                        <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
                          {preset.shortDescription}
                        </p>
                      </div>
                    </div>

                    {isLive && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Live</span>
                      </span>
                    )}
                  </div>

                  {/* Live Miniature Preview of BOTH EDL Logo & AI Robot */}
                  <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-3 flex items-center justify-between gap-3 overflow-visible">
                    <div className="min-w-0 pt-1">
                      <EdlJobPortalLogo size="sm" presetOverride={presetId} />
                    </div>

                    <div
                      className="relative w-11 h-11 rounded-xl bg-[#004165] flex items-center justify-center shrink-0 p-1.5 shadow-xs"
                      title={preset.chatbotDetail}
                    >
                      <img
                        src={aiRobotIcon}
                        alt="Chatbot ornament preview"
                        className="w-full h-full object-contain"
                      />
                      {presetId !== 'DEFAULT' && <ChatbotSeasonalOrnament preset={presetId} />}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 text-[11px]">
                  <span className="text-slate-500 truncate">{preset.logoDetail}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleTogglePreview(presetId);
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold border transition cursor-pointer shrink-0 ${
                      isPreviewedCard
                        ? 'bg-amber-100 border-amber-300 text-amber-800'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Eye className="w-3 h-3" />
                    <span>{isPreviewedCard ? 'Previewing' : 'Preview'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Fine-Grained Controls & Optional Greeting Pill */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-2">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(
              [
                {
                  key: 'logo',
                  label: 'EDL Logo Ornament',
                  desc: 'Show crest on main portal logo',
                  value: logoOrnamentEnabled,
                  onToggle: () => {
                    const next = !logoOrnamentEnabled;
                    setLogoOrnamentEnabled(next);
                    updatePreviewIfActive({ logoOrnamentEnabled: next });
                  },
                },
                {
                  key: 'chatbot',
                  label: 'AI Chatbot Hat / Crest',
                  desc: 'Show ornament on hopping robot',
                  value: chatbotOrnamentEnabled,
                  onToggle: () => {
                    const next = !chatbotOrnamentEnabled;
                    setChatbotOrnamentEnabled(next);
                    updatePreviewIfActive({ chatbotOrnamentEnabled: next });
                  },
                },
                {
                  key: 'pill',
                  label: 'Header Greeting Badge',
                  desc: 'Subtle festive pill in top bar',
                  value: greetingPillEnabled,
                  onToggle: () => {
                    const next = !greetingPillEnabled;
                    setGreetingPillEnabled(next);
                    updatePreviewIfActive({ greetingPillEnabled: next });
                  },
                },
              ] as const
            ).map((item) => (
              <div
                key={item.key}
                className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900">{item.label}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{item.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={item.onToggle}
                  aria-pressed={item.value}
                  aria-label={`Toggle ${item.label}`}
                  className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
                    item.value ? 'bg-sky-600' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-xs transform transition ${
                      item.value ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>

          <div className="lg:col-span-5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
            <label className="block text-xs font-bold text-slate-800">
              Header Greeting Label <span className="font-normal text-slate-500">(Optional)</span>
            </label>
            <input
              type="text"
              maxLength={80}
              value={customGreeting}
              onChange={(e) => {
                setCustomGreeting(e.target.value);
                updatePreviewIfActive({ customGreeting: e.target.value });
              }}
              placeholder={
                draftDefinition.defaultGreeting || 'e.g. Season’s Greetings • Happy Holidays'
              }
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
            />
            <p className="text-[10px] text-slate-500">
              Leave empty to use the official default greeting for the selected holiday.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
