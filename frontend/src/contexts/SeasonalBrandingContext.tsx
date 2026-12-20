import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { API_BASE_URL, apiClient } from '../utils/apiClient';
import {
  SEASONAL_BRAND_PRESETS,
  normalizeBrandPresetId,
  type SeasonalBrandPresetDefinition,
  type SeasonalBrandPresetId,
} from '../config/seasonalBrandingConfig';

export interface PublicSeasonalBrandingState {
  activePreset: SeasonalBrandPresetId;
  logoOrnamentEnabled: boolean;
  chatbotOrnamentEnabled: boolean;
  greetingPillEnabled: boolean;
  customGreeting: string;
  updatedAt: string;
}

export interface AdminSeasonalBrandingState extends PublicSeasonalBrandingState {
  updatedByName: string;
}

export interface SeasonalBrandingPreviewOverrides {
  activePreset: SeasonalBrandPresetId;
  logoOrnamentEnabled: boolean;
  chatbotOrnamentEnabled: boolean;
  greetingPillEnabled: boolean;
  customGreeting: string;
}

export interface SeasonalBrandingContextValue {
  globalBranding: PublicSeasonalBrandingState;
  previewOverrides: SeasonalBrandingPreviewOverrides | null;
  effectivePreset: SeasonalBrandPresetId;
  effectiveLogoOrnamentEnabled: boolean;
  effectiveChatbotOrnamentEnabled: boolean;
  effectiveGreetingPillEnabled: boolean;
  effectiveGreetingText: string;
  presetConfig: SeasonalBrandPresetDefinition;
  isLoading: boolean;
  isRealtimeConnected: boolean;
  setPreviewOverrides: (preview: SeasonalBrandingPreviewOverrides | null) => void;
  refreshBranding: () => Promise<void>;
  fetchAdminBranding: () => Promise<AdminSeasonalBrandingState>;
  applySeasonalBranding: (payload: {
    activePreset: SeasonalBrandPresetId;
    logoOrnamentEnabled: boolean;
    chatbotOrnamentEnabled: boolean;
    greetingPillEnabled: boolean;
    customGreeting: string;
  }) => Promise<AdminSeasonalBrandingState>;
  resetSeasonalBranding: () => Promise<AdminSeasonalBrandingState>;
}

const CACHE_KEY = 'edl_seasonal_branding_cache_v1';

const DEFAULT_BRANDING: PublicSeasonalBrandingState = {
  activePreset: 'DEFAULT',
  logoOrnamentEnabled: true,
  chatbotOrnamentEnabled: true,
  greetingPillEnabled: true,
  customGreeting: '',
  updatedAt: '',
};

function readCachedBranding(): PublicSeasonalBrandingState {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return DEFAULT_BRANDING;
    const parsed = JSON.parse(raw) as Partial<PublicSeasonalBrandingState>;
    return {
      activePreset: normalizeBrandPresetId(parsed.activePreset),
      logoOrnamentEnabled: parsed.logoOrnamentEnabled ?? true,
      chatbotOrnamentEnabled: parsed.chatbotOrnamentEnabled ?? true,
      greetingPillEnabled: parsed.greetingPillEnabled ?? true,
      customGreeting: parsed.customGreeting || '',
      updatedAt: parsed.updatedAt || '',
    };
  } catch {
    return DEFAULT_BRANDING;
  }
}

function writeCachedBranding(state: PublicSeasonalBrandingState): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export const SeasonalBrandingContext = createContext<SeasonalBrandingContextValue | undefined>(
  undefined
);

export const SeasonalBrandingProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [globalBranding, setGlobalBranding] = useState<PublicSeasonalBrandingState>(() =>
    readCachedBranding()
  );
  const [previewOverrides, setPreviewOverrides] =
    useState<SeasonalBrandingPreviewOverrides | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRealtimeConnected, setIsRealtimeConnected] = useState(false);

  const acceptAuthoritative = useCallback((incoming: Partial<PublicSeasonalBrandingState>) => {
    const next: PublicSeasonalBrandingState = {
      activePreset: normalizeBrandPresetId(incoming.activePreset),
      logoOrnamentEnabled: Boolean(incoming.logoOrnamentEnabled ?? true),
      chatbotOrnamentEnabled: Boolean(incoming.chatbotOrnamentEnabled ?? true),
      greetingPillEnabled: Boolean(incoming.greetingPillEnabled ?? true),
      customGreeting: incoming.customGreeting || '',
      updatedAt: incoming.updatedAt || '',
    };
    setGlobalBranding(next);
    writeCachedBranding(next);
  }, []);

  const refreshBranding = useCallback(async () => {
    try {
      const res = await apiClient.get<PublicSeasonalBrandingState>('/api/branding');
      acceptAuthoritative(res.data);
    } catch {
      // keep cached fallback if server is temporarily unreachable
    } finally {
      setIsLoading(false);
    }
  }, [acceptAuthoritative]);

  useEffect(() => {
    let closed = false;
    let source: EventSource | null = null;
    let retryTimer: number | undefined;
    let retryDelayMs = 2500;

    const loadInitial = async () => {
      try {
        const res = await apiClient.get<PublicSeasonalBrandingState>('/api/branding');
        if (!closed) {
          acceptAuthoritative(res.data);
        }
      } catch {
        // non-blocking
      } finally {
        if (!closed) setIsLoading(false);
      }
    };

    void loadInitial();

    const connectSse = () => {
      if (closed || typeof window === 'undefined' || typeof EventSource === 'undefined') return;
      if (source) {
        source.close();
        source = null;
      }

      const nextSource = new EventSource(`${API_BASE_URL}/api/branding/events`);
      source = nextSource;

      nextSource.addEventListener('open', () => {
        if (closed || source !== nextSource) return;
        setIsRealtimeConnected(true);
        retryDelayMs = 2500;
      });

      nextSource.addEventListener('branding-update', (evt) => {
        if (closed || source !== nextSource) return;
        try {
          const payload = JSON.parse(
            (evt as MessageEvent<string>).data
          ) as PublicSeasonalBrandingState;
          acceptAuthoritative(payload);
          setIsLoading(false);
        } catch {
          // ignore malformed SSE payload
        }
      });

      nextSource.onerror = () => {
        if (closed || source !== nextSource) return;
        setIsRealtimeConnected(false);
        nextSource.close();
        source = null;
        if (retryTimer) window.clearTimeout(retryTimer);
        retryTimer = window.setTimeout(() => {
          retryDelayMs = Math.min(retryDelayMs * 2, 30000);
          connectSse();
        }, retryDelayMs);
      };
    };

    connectSse();

    const onFocus = () => {
      if (!closed) void refreshBranding();
    };
    window.addEventListener('focus', onFocus);

    return () => {
      closed = true;
      window.removeEventListener('focus', onFocus);
      if (retryTimer) window.clearTimeout(retryTimer);
      if (source) {
        source.close();
        source = null;
      }
    };
  }, [acceptAuthoritative, refreshBranding]);

  const fetchAdminBranding = useCallback(async () => {
    const res = await apiClient.get<AdminSeasonalBrandingState>('/api/admin/branding');
    acceptAuthoritative(res.data);
    return {
      ...res.data,
      activePreset: normalizeBrandPresetId(res.data.activePreset),
    };
  }, [acceptAuthoritative]);

  const applySeasonalBranding = useCallback(
    async (payload: {
      activePreset: SeasonalBrandPresetId;
      logoOrnamentEnabled: boolean;
      chatbotOrnamentEnabled: boolean;
      greetingPillEnabled: boolean;
      customGreeting: string;
    }) => {
      const res = await apiClient.put<AdminSeasonalBrandingState>('/api/admin/branding', payload);
      setPreviewOverrides(null);
      acceptAuthoritative(res.data);
      return {
        ...res.data,
        activePreset: normalizeBrandPresetId(res.data.activePreset),
      };
    },
    [acceptAuthoritative]
  );

  const resetSeasonalBranding = useCallback(async () => {
    const res = await apiClient.post<AdminSeasonalBrandingState>('/api/admin/branding/reset');
    setPreviewOverrides(null);
    acceptAuthoritative(res.data);
    return {
      ...res.data,
      activePreset: normalizeBrandPresetId(res.data.activePreset),
    };
  }, [acceptAuthoritative]);

  const activeSource = previewOverrides ?? globalBranding;
  const effectivePreset = activeSource.activePreset;
  const presetConfig = SEASONAL_BRAND_PRESETS[effectivePreset] ?? SEASONAL_BRAND_PRESETS.DEFAULT;
  const effectiveLogoOrnamentEnabled =
    effectivePreset !== 'DEFAULT' && activeSource.logoOrnamentEnabled;
  const effectiveChatbotOrnamentEnabled =
    effectivePreset !== 'DEFAULT' && activeSource.chatbotOrnamentEnabled;
  const effectiveGreetingPillEnabled =
    effectivePreset !== 'DEFAULT' && activeSource.greetingPillEnabled;
  const effectiveGreetingText =
    effectivePreset === 'DEFAULT'
      ? ''
      : activeSource.customGreeting?.trim() || presetConfig.defaultGreeting;

  const value = useMemo<SeasonalBrandingContextValue>(
    () => ({
      globalBranding,
      previewOverrides,
      effectivePreset,
      effectiveLogoOrnamentEnabled,
      effectiveChatbotOrnamentEnabled,
      effectiveGreetingPillEnabled,
      effectiveGreetingText,
      presetConfig,
      isLoading,
      isRealtimeConnected,
      setPreviewOverrides,
      refreshBranding,
      fetchAdminBranding,
      applySeasonalBranding,
      resetSeasonalBranding,
    }),
    [
      globalBranding,
      previewOverrides,
      effectivePreset,
      effectiveLogoOrnamentEnabled,
      effectiveChatbotOrnamentEnabled,
      effectiveGreetingPillEnabled,
      effectiveGreetingText,
      presetConfig,
      isLoading,
      isRealtimeConnected,
      refreshBranding,
      fetchAdminBranding,
      applySeasonalBranding,
      resetSeasonalBranding,
    ]
  );

  return (
    <SeasonalBrandingContext.Provider value={value}>
      {children}
    </SeasonalBrandingContext.Provider>
  );
};
