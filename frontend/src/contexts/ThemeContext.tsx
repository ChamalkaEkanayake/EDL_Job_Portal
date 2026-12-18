import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { API_BASE_URL, apiClient } from '../utils/apiClient';
import {
  THEME_CONFIGS,
  applyThemeToDocument,
  normalizeThemeId,
  type PortalThemeDefinition,
  type ThemeId,
} from '../config/themeConfig';

export interface PublicThemeState {
  currentTheme: ThemeId;
  animationsEnabled: boolean;
  festiveBannerEnabled: boolean;
  updatedAt: string;
}

export interface ThemeHistoryItem {
  id: string;
  previousTheme: ThemeId;
  newTheme: ThemeId;
  animationsEnabled: boolean;
  festiveBannerEnabled: boolean;
  changedByName: string;
  changedByEmail: string;
  note: string;
  changedAt: string;
}

export interface AdminThemeState extends PublicThemeState {
  scheduledTheme: ThemeId | null;
  scheduledActivateAt: string | null;
  autoSeasonalEnabled: boolean;
  updatedByName: string;
  history: ThemeHistoryItem[];
}

export interface ThemeContextValue {
  globalTheme: PublicThemeState;
  previewTheme: ThemeId | null;
  effectiveThemeId: ThemeId;
  themeConfig: PortalThemeDefinition;
  effectiveAnimationsEnabled: boolean;
  effectiveBannerEnabled: boolean;
  prefersReducedMotion: boolean;
  isLoading: boolean;
  isRealtimeConnected: boolean;
  error: string | null;
  setPreviewTheme: (theme: ThemeId | null) => void;
  togglePersonalDarkMode: () => void;
  isEffectiveDark: boolean;
  refreshTheme: () => Promise<void>;
  applyGlobalTheme: (
    theme: ThemeId,
    options?: { animationsEnabled?: boolean; festiveBannerEnabled?: boolean; note?: string }
  ) => Promise<AdminThemeState>;
  updateThemeSettings: (payload: {
    animationsEnabled?: boolean;
    festiveBannerEnabled?: boolean;
    autoSeasonalEnabled?: boolean;
    scheduledTheme?: ThemeId | '' | null;
    scheduledActivateAt?: string | null;
  }) => Promise<AdminThemeState>;
  resetGlobalTheme: () => Promise<AdminThemeState>;
  fetchAdminThemeConfig: () => Promise<AdminThemeState>;
}

const THEME_CACHE_KEY = 'edl_global_theme_cache_v1';

const DEFAULT_PUBLIC_THEME: PublicThemeState = {
  currentTheme: 'DEFAULT',
  animationsEnabled: true,
  festiveBannerEnabled: true,
  updatedAt: '',
};

function readCachedTheme(): PublicThemeState {
  try {
    const raw = localStorage.getItem(THEME_CACHE_KEY);
    if (!raw) return DEFAULT_PUBLIC_THEME;
    const parsed = JSON.parse(raw) as Partial<PublicThemeState>;
    return {
      currentTheme: normalizeThemeId(parsed.currentTheme),
      animationsEnabled: parsed.animationsEnabled ?? true,
      festiveBannerEnabled: parsed.festiveBannerEnabled ?? true,
      updatedAt: parsed.updatedAt || '',
    };
  } catch {
    return DEFAULT_PUBLIC_THEME;
  }
}

function writeCachedTheme(state: PublicThemeState): void {
  try {
    localStorage.setItem(THEME_CACHE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues
  }
}

export const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [globalTheme, setGlobalTheme] = useState<PublicThemeState>(() => readCachedTheme());
  const [previewTheme, setPreviewTheme] = useState<ThemeId | null>(null);
  const [personalDarkOverride, setPersonalDarkOverride] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRealtimeConnected, setIsRealtimeConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const acceptAuthoritativeTheme = useCallback(
    (incoming: {
      currentTheme?: string;
      animationsEnabled?: boolean;
      festiveBannerEnabled?: boolean;
      updatedAt?: string;
    }) => {
      const normalized: PublicThemeState = {
        currentTheme: normalizeThemeId(incoming.currentTheme),
        animationsEnabled: Boolean(incoming.animationsEnabled ?? true),
        festiveBannerEnabled: Boolean(incoming.festiveBannerEnabled ?? true),
        updatedAt: incoming.updatedAt || '',
      };
      setGlobalTheme(normalized);
      // Authoritative backend updates always override any temporary local contrast toggle
      setPersonalDarkOverride(null);
      writeCachedTheme(normalized);
      setError(null);
    },
    []
  );

  const refreshTheme = useCallback(async () => {
    try {
      const res = await apiClient.get<PublicThemeState>('/api/theme');
      acceptAuthoritativeTheme(res.data);
    } catch {
      setError('Could not load global theme from server.');
    } finally {
      setIsLoading(false);
    }
  }, [acceptAuthoritativeTheme]);

  // Watch OS / browser reduced motion preference
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Fetch initial authoritative global theme & subscribe to public SSE theme events
  useEffect(() => {
    let closed = false;
    let sseOpen = false;
    let source: EventSource | null = null;
    let retryTimer: number | undefined;
    let retryDelayMs = 2500;

    const loadInitial = async () => {
      try {
        const res = await apiClient.get<PublicThemeState>('/api/theme');
        if (!closed) {
          acceptAuthoritativeTheme(res.data);
        }
      } catch {
        if (!closed) setError('Could not load global theme from server.');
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

      const nextSource = new EventSource(`${API_BASE_URL}/api/theme/events`);
      source = nextSource;

      nextSource.addEventListener('open', () => {
        if (closed || source !== nextSource) return;
        sseOpen = true;
        setIsRealtimeConnected(true);
        retryDelayMs = 2500;
      });

      nextSource.addEventListener('theme-update', (evt) => {
        if (closed || source !== nextSource) return;
        try {
          const payload = JSON.parse((evt as MessageEvent<string>).data) as PublicThemeState;
          acceptAuthoritativeTheme(payload);
          setIsLoading(false);
        } catch {
          // Ignore malformed event
        }
      });

      nextSource.onerror = () => {
        if (closed || source !== nextSource) return;
        sseOpen = false;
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

    // Fallback check when tab regains visibility or SSE is temporarily disconnected
    const pollTimer = window.setInterval(() => {
      if (!document.hidden && !sseOpen) {
        void loadInitial();
      }
    }, 60000);

    const onVisibility = () => {
      if (!document.hidden && !sseOpen) {
        void loadInitial();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      closed = true;
      sseOpen = false;
      source?.close();
      source = null;
      if (retryTimer) window.clearTimeout(retryTimer);
      window.clearInterval(pollTimer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [acceptAuthoritativeTheme]);

  const effectiveThemeId: ThemeId = useMemo(() => {
    if (previewTheme) return previewTheme;
    if (personalDarkOverride !== null) {
      if (personalDarkOverride && globalTheme.currentTheme === 'DEFAULT') return 'DARK';
      if (!personalDarkOverride && globalTheme.currentTheme === 'DARK') return 'DEFAULT';
    }
    return globalTheme.currentTheme;
  }, [previewTheme, personalDarkOverride, globalTheme.currentTheme]);

  const themeConfig = THEME_CONFIGS[effectiveThemeId] ?? THEME_CONFIGS.DEFAULT;

  useEffect(() => {
    applyThemeToDocument(effectiveThemeId);
  }, [effectiveThemeId]);

  const fetchAdminThemeConfig = useCallback(async (): Promise<AdminThemeState> => {
    const res = await apiClient.get<AdminThemeState>('/api/admin/theme');
    acceptAuthoritativeTheme(res.data);
    return res.data;
  }, [acceptAuthoritativeTheme]);

  const applyGlobalTheme = useCallback(
    async (
      theme: ThemeId,
      options?: { animationsEnabled?: boolean; festiveBannerEnabled?: boolean; note?: string }
    ): Promise<AdminThemeState> => {
      const res = await apiClient.post<AdminThemeState>('/api/admin/theme', {
        theme,
        animationsEnabled: options?.animationsEnabled,
        festiveBannerEnabled: options?.festiveBannerEnabled,
        note: options?.note,
      });
      setPreviewTheme(null);
      acceptAuthoritativeTheme(res.data);
      return res.data;
    },
    [acceptAuthoritativeTheme]
  );

  const updateThemeSettings = useCallback(
    async (payload: {
      animationsEnabled?: boolean;
      festiveBannerEnabled?: boolean;
      autoSeasonalEnabled?: boolean;
      scheduledTheme?: ThemeId | '' | null;
      scheduledActivateAt?: string | null;
    }): Promise<AdminThemeState> => {
      const res = await apiClient.patch<AdminThemeState>('/api/admin/theme/settings', payload);
      acceptAuthoritativeTheme(res.data);
      return res.data;
    },
    [acceptAuthoritativeTheme]
  );

  const resetGlobalTheme = useCallback(async (): Promise<AdminThemeState> => {
    const res = await apiClient.post<AdminThemeState>('/api/admin/theme/reset');
    setPreviewTheme(null);
    acceptAuthoritativeTheme(res.data);
    return res.data;
  }, [acceptAuthoritativeTheme]);

  const togglePersonalDarkMode = useCallback(() => {
    setPersonalDarkOverride((prev) => {
      const currentlyDark = prev !== null ? prev : themeConfig.isDark;
      return !currentlyDark;
    });
  }, [themeConfig.isDark]);

  const value: ThemeContextValue = {
    globalTheme,
    previewTheme,
    effectiveThemeId,
    themeConfig,
    effectiveAnimationsEnabled:
      globalTheme.animationsEnabled && !prefersReducedMotion && themeConfig.hasAnimation,
    effectiveBannerEnabled:
      globalTheme.festiveBannerEnabled && themeConfig.hasBanner,
    prefersReducedMotion,
    isLoading,
    isRealtimeConnected,
    error,
    setPreviewTheme,
    togglePersonalDarkMode,
    isEffectiveDark: themeConfig.isDark,
    refreshTheme,
    applyGlobalTheme,
    updateThemeSettings,
    resetGlobalTheme,
    fetchAdminThemeConfig,
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};
