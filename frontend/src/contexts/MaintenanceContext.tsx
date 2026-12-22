import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { API_BASE_URL, apiClient } from '../utils/apiClient';
import { syncMaintenanceModeCache } from '../utils/portalStorage';

export type MaintenanceLifecycleState = 'ONLINE' | 'SCHEDULED' | 'MAINTENANCE';

export interface MaintenanceStatusState {
  state: MaintenanceLifecycleState;
  maintenanceMode: boolean;
  scheduled: boolean;
  showBanner: boolean;
  message: string;
  scheduledStartAt: string | null;
  scheduledEndAt: string | null;
  serverNow: string;
  updatedBy: string;
  updatedAt: string | null;
}

export interface ScheduleMaintenancePayload {
  scheduledStartAt: string;
  scheduledEndAt?: string | null;
  message?: string;
  notifyUsers?: boolean;
  showBanner?: boolean;
}

export interface ActivateMaintenancePayload {
  scheduledEndAt?: string | null;
  message?: string;
  notifyUsers?: boolean;
  showBanner?: boolean;
}

export interface MaintenanceContextValue {
  status: MaintenanceStatusState;
  remainingToStartMs: number | null;
  remainingToEndMs: number | null;
  isLoading: boolean;
  isRealtimeConnected: boolean;
  refreshMaintenance: () => Promise<void>;
  scheduleMaintenance: (payload: ScheduleMaintenancePayload) => Promise<MaintenanceStatusState>;
  activateEmergencyMaintenance: (
    payload?: ActivateMaintenancePayload
  ) => Promise<MaintenanceStatusState>;
  endOrCancelMaintenance: () => Promise<MaintenanceStatusState>;
  setMaintenanceBannerEnabled: (showBanner: boolean) => Promise<MaintenanceStatusState>;
}

export const MAINTENANCE_503_EVENT = 'edl-maintenance-503';

const CACHE_KEY = 'edl_maintenance_status_cache_v1';

const DEFAULT_STATUS: MaintenanceStatusState = {
  state: 'ONLINE',
  maintenanceMode: false,
  scheduled: false,
  showBanner: false,
  message: '',
  scheduledStartAt: null,
  scheduledEndAt: null,
  serverNow: '',
  updatedBy: 'System',
  updatedAt: null,
};

function normalizeState(raw: unknown): MaintenanceLifecycleState {
  if (raw === 'SCHEDULED' || raw === 'MAINTENANCE') {
    return raw;
  }
  return 'ONLINE';
}

function normalizeStatus(incoming: Partial<MaintenanceStatusState>): MaintenanceStatusState {
  const maintenanceMode = Boolean(incoming.maintenanceMode);
  const scheduled = !maintenanceMode && Boolean(incoming.scheduled || incoming.scheduledStartAt);
  const state: MaintenanceLifecycleState = maintenanceMode
    ? 'MAINTENANCE'
    : scheduled
      ? 'SCHEDULED'
      : normalizeState(incoming.state);

  return {
    state,
    maintenanceMode,
    scheduled,
    showBanner: Boolean(incoming.showBanner),
    message: incoming.message || '',
    scheduledStartAt: incoming.scheduledStartAt || null,
    scheduledEndAt: incoming.scheduledEndAt || null,
    serverNow: incoming.serverNow || '',
    updatedBy: incoming.updatedBy || 'System',
    updatedAt: incoming.updatedAt || null,
  };
}

function readCachedStatus(): MaintenanceStatusState {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return DEFAULT_STATUS;
    return normalizeStatus(JSON.parse(raw) as Partial<MaintenanceStatusState>);
  } catch {
    return DEFAULT_STATUS;
  }
}

function writeCachedStatus(status: MaintenanceStatusState): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(status));
  } catch {
    // ignore storage errors
  }
}

function parseMs(iso: string | null): number | null {
  if (!iso) return null;
  const parsed = Date.parse(iso);
  return Number.isFinite(parsed) ? parsed : null;
}

export const MaintenanceContext = createContext<MaintenanceContextValue | undefined>(undefined);

export const MaintenanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [status, setStatus] = useState<MaintenanceStatusState>(() => readCachedStatus());
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [nowTickMs, setNowTickMs] = useState(() => Date.now());
  const [isLoading, setIsLoading] = useState(true);
  const [isRealtimeConnected, setIsRealtimeConnected] = useState(false);

  const acceptStatus = useCallback((incoming: Partial<MaintenanceStatusState>) => {
    const next = normalizeStatus(incoming);
    if (next.serverNow) {
      const serverMs = Date.parse(next.serverNow);
      if (Number.isFinite(serverMs)) {
        setClockOffsetMs(serverMs - Date.now());
      }
    }
    setNowTickMs(Date.now());
    setStatus(next);
    writeCachedStatus(next);
    syncMaintenanceModeCache(next.maintenanceMode);
  }, []);

  const refreshMaintenance = useCallback(async () => {
    try {
      const res = await apiClient.get<MaintenanceStatusState>('/api/maintenance');
      acceptStatus(res.data);
    } catch {
      // preserve last known status when temporarily unreachable
    } finally {
      setIsLoading(false);
    }
  }, [acceptStatus]);

  useEffect(() => {
    let closed = false;
    let source: EventSource | null = null;
    let retryTimer: number | undefined;
    let retryDelayMs = 2500;

    const loadInitial = async () => {
      try {
        const res = await apiClient.get<MaintenanceStatusState>('/api/maintenance');
        if (!closed) {
          acceptStatus(res.data);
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

      const nextSource = new EventSource(`${API_BASE_URL}/api/maintenance/events`);
      source = nextSource;

      nextSource.addEventListener('open', () => {
        if (closed || source !== nextSource) return;
        setIsRealtimeConnected(true);
        retryDelayMs = 2500;
      });

      nextSource.addEventListener('maintenance-update', (evt) => {
        if (closed || source !== nextSource) return;
        try {
          const payload = JSON.parse(
            (evt as MessageEvent<string>).data
          ) as MaintenanceStatusState;
          acceptStatus(payload);
          setIsLoading(false);
        } catch {
          // ignore malformed event payload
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
      if (!closed) void refreshMaintenance();
    };
    const onVisibilityChange = () => {
      if (!closed && document.visibilityState === 'visible') {
        void refreshMaintenance();
      }
    };
    const on503 = () => {
      if (!closed) void refreshMaintenance();
    };

    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener(MAINTENANCE_503_EVENT, on503);

    return () => {
      closed = true;
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener(MAINTENANCE_503_EVENT, on503);
      if (retryTimer) window.clearTimeout(retryTimer);
      if (source) {
        source.close();
        source = null;
      }
    };
  }, [acceptStatus, refreshMaintenance]);

  const hasActiveCountdown =
    status.state === 'SCHEDULED' ||
    (status.state === 'MAINTENANCE' && Boolean(status.scheduledEndAt));

  useEffect(() => {
    if (!hasActiveCountdown) return;
    const intervalId = window.setInterval(() => {
      setNowTickMs(Date.now());
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [hasActiveCountdown]);

  const scheduleMaintenance = useCallback(
    async (payload: ScheduleMaintenancePayload) => {
      const res = await apiClient.post<MaintenanceStatusState>(
        '/api/admin/maintenance/schedule',
        payload
      );
      acceptStatus(res.data);
      return normalizeStatus(res.data);
    },
    [acceptStatus]
  );

  const activateEmergencyMaintenance = useCallback(
    async (payload?: ActivateMaintenancePayload) => {
      const res = await apiClient.post<MaintenanceStatusState>(
        '/api/admin/maintenance/activate',
        payload ?? {}
      );
      acceptStatus(res.data);
      return normalizeStatus(res.data);
    },
    [acceptStatus]
  );

  const endOrCancelMaintenance = useCallback(async () => {
    const res = await apiClient.post<MaintenanceStatusState>('/api/admin/maintenance/end');
    acceptStatus(res.data);
    return normalizeStatus(res.data);
  }, [acceptStatus]);

  const setMaintenanceBannerEnabled = useCallback(
    async (showBanner: boolean) => {
      const res = await apiClient.patch<MaintenanceStatusState>('/api/admin/maintenance/banner', {
        showBanner,
      });
      acceptStatus(res.data);
      return normalizeStatus(res.data);
    },
    [acceptStatus]
  );

  const effectiveServerNowMs = nowTickMs + clockOffsetMs;
  const startMs = parseMs(status.scheduledStartAt);
  const endMs = parseMs(status.scheduledEndAt);

  const remainingToStartMs =
    status.state === 'SCHEDULED' && startMs !== null
      ? Math.max(0, startMs - effectiveServerNowMs)
      : null;

  const remainingToEndMs =
    endMs !== null && (status.state === 'SCHEDULED' || status.state === 'MAINTENANCE')
      ? Math.max(0, endMs - effectiveServerNowMs)
      : null;

  const value = useMemo<MaintenanceContextValue>(
    () => ({
      status,
      remainingToStartMs,
      remainingToEndMs,
      isLoading,
      isRealtimeConnected,
      refreshMaintenance,
      scheduleMaintenance,
      activateEmergencyMaintenance,
      endOrCancelMaintenance,
      setMaintenanceBannerEnabled,
    }),
    [
      status,
      remainingToStartMs,
      remainingToEndMs,
      isLoading,
      isRealtimeConnected,
      refreshMaintenance,
      scheduleMaintenance,
      activateEmergencyMaintenance,
      endOrCancelMaintenance,
      setMaintenanceBannerEnabled,
    ]
  );

  return <MaintenanceContext.Provider value={value}>{children}</MaintenanceContext.Provider>;
};
