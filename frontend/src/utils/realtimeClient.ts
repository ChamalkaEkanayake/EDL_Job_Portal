import { API_BASE_URL, JWT_TOKEN_STORAGE_KEY } from './apiClient';
import { hydratePortalFromBackend } from './portalStorage';

/**
 * Real-time portal sync over Server-Sent Events.
 *
 * Uses fetch() streaming (instead of EventSource) so the JWT can be sent in the
 * Authorization header. Whenever the backend signals a "portal-update", the whole
 * portal store is re-synced, which refreshes notifications, applications, vacancies, etc.
 */

const MIN_RETRY_MS = 2000;
const MAX_RETRY_MS = 30000;
const FALLBACK_POLL_MS = 60000;
const SYNC_DEBOUNCE_MS = 400;

export function startPortalRealtime(): () => void {
  let stopped = false;
  let connected = false;
  let retryMs = MIN_RETRY_MS;
  let abort: AbortController | null = null;
  let syncTimer: number | undefined;
  let retryTimer: number | undefined;

  const scheduleSync = () => {
    if (syncTimer) window.clearTimeout(syncTimer);
    syncTimer = window.setTimeout(() => {
      void hydratePortalFromBackend(true).catch(() => {});
    }, SYNC_DEBOUNCE_MS);
  };

  const handleEvent = (rawEvent: string) => {
    let name = 'message';
    for (const line of rawEvent.split('\n')) {
      if (line.startsWith('event:')) name = line.slice(6).trim();
    }
    if (name === 'portal-update') {
      scheduleSync();
    } else if (name === 'connected') {
      // Catch up on anything missed while the stream was down.
      scheduleSync();
    }
  };

  const connect = async () => {
    if (stopped) return;
    const token = localStorage.getItem(JWT_TOKEN_STORAGE_KEY);
    if (!token) return;

    abort = new AbortController();
    try {
      const res = await fetch(`${API_BASE_URL}/api/realtime/stream`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'text/event-stream' },
        signal: abort.signal,
      });
      if (!res.ok || !res.body) throw new Error(`Stream failed (${res.status})`);

      connected = true;
      retryMs = MIN_RETRY_MS;

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (!stopped) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
        let idx: number;
        while ((idx = buffer.indexOf('\n\n')) >= 0) {
          handleEvent(buffer.slice(0, idx));
          buffer = buffer.slice(idx + 2);
        }
      }
    } catch {
      // fall through to retry
    } finally {
      connected = false;
    }

    if (!stopped) {
      retryTimer = window.setTimeout(() => void connect(), retryMs);
      retryMs = Math.min(retryMs * 2, MAX_RETRY_MS);
    }
  };

  // Fallback: only poll while the live stream is not connected.
  const pollTimer = window.setInterval(() => {
    if (!connected && !document.hidden) scheduleSync();
  }, FALLBACK_POLL_MS);

  const onVisible = () => {
    if (!document.hidden) scheduleSync();
  };
  document.addEventListener('visibilitychange', onVisible);

  void connect();

  return () => {
    stopped = true;
    abort?.abort();
    if (syncTimer) window.clearTimeout(syncTimer);
    if (retryTimer) window.clearTimeout(retryTimer);
    window.clearInterval(pollTimer);
    document.removeEventListener('visibilitychange', onVisible);
  };
}
