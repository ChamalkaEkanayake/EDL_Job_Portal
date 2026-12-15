import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAnalytics,
  isSupported as isAnalyticsSupported,
  type Analytics,
} from 'firebase/analytics';
import {
  getMessaging,
  getToken,
  onMessage,
  isSupported,
  type Messaging,
  type MessagePayload,
} from 'firebase/messaging';

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'
).replace(/\/+$/, '');

const FCM_TOKEN_STORAGE_KEY = 'edl_fcm_browser_token';
const FCM_TOKEN_EMAIL_KEY = 'edl_fcm_browser_email';
const FCM_DISABLED_KEY = 'edl_fcm_disabled';
export const FCM_STATUS_UPDATED_EVENT = 'edl-fcm-status-updated';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || '',
};

const VAPID_KEY = (import.meta.env.VITE_FIREBASE_VAPID_KEY || '').trim();

let cachedApp: FirebaseApp | null = null;
let cachedMessaging: Messaging | null = null;
let cachedAnalytics: Analytics | null = null;

export function hasFirebaseWebConfig(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.projectId &&
      firebaseConfig.messagingSenderId &&
      firebaseConfig.appId
  );
}

export function hasVapidKey(): boolean {
  return VAPID_KEY.length > 0;
}

export function getStoredFcmToken(): string | null {
  try {
    return localStorage.getItem(FCM_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function getBrowserNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

function getOrInitFirebaseApp(): FirebaseApp | null {
  if (!hasFirebaseWebConfig()) return null;
  if (cachedApp) return cachedApp;
  const existing = getApps();
  cachedApp = existing.length > 0 ? existing[0] : initializeApp(firebaseConfig);
  return cachedApp;
}

export async function initFirebaseAnalytics(): Promise<Analytics | null> {
  if (cachedAnalytics) return cachedAnalytics;
  if (!firebaseConfig.measurementId) return null;
  const supported = await isAnalyticsSupported().catch(() => false);
  if (!supported) return null;
  const app = getOrInitFirebaseApp();
  if (!app) return null;
  cachedAnalytics = getAnalytics(app);
  return cachedAnalytics;
}

async function getOrInitMessaging(): Promise<Messaging | null> {
  if (cachedMessaging) return cachedMessaging;
  const supported = await isSupported().catch(() => false);
  if (!supported) return null;
  const app = getOrInitFirebaseApp();
  if (!app) return null;
  cachedMessaging = getMessaging(app);
  return cachedMessaging;
}

export interface FcmRegisterResult {
  ok: boolean;
  token?: string;
  message: string;
}

export async function registerBrowserForFcmPush(
  userEmail: string,
  userRole: string
): Promise<FcmRegisterResult> {
  if (typeof window === 'undefined' || !('Notification' in window) || !('serviceWorker' in navigator)) {
    return {
      ok: false,
      message: 'This browser does not support Web Push notifications.',
    };
  }

  if (!hasFirebaseWebConfig()) {
    return {
      ok: false,
      message: 'Firebase web configuration is missing in .env.local.',
    };
  }

  if (!hasVapidKey()) {
    return {
      ok: false,
      message: 'VITE_FIREBASE_VAPID_KEY is missing in frontend/.env.local.',
    };
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      return {
        ok: false,
        message:
          permission === 'denied'
            ? 'Browser notification permission is blocked. Enable it in site settings.'
            : 'Notification permission prompt was dismissed.',
      };
    }

    const messaging = await getOrInitMessaging();
    if (!messaging) {
      return {
        ok: false,
        message: 'Firebase Cloud Messaging is not supported in this browser context.',
      };
    }

    let token: string;
    try {
      const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
      await navigator.serviceWorker.ready;

      token = await getToken(messaging, {
        vapidKey: VAPID_KEY,
        serviceWorkerRegistration: registration,
      });
    } catch (fcmErr) {
      const detail = fcmErr instanceof Error ? fcmErr.message : String(fcmErr);
      const isNetworkIssue = /fetch|network|offline|messaging/i.test(detail);
      return {
        ok: false,
        message: isNetworkIssue
          ? `Could not connect to Firebase Push (${detail}). Check internet access, disable ad-blockers/Shields, and restart Vite if .env.local changed.`
          : `Could not obtain browser FCM token: ${detail}`,
      };
    }

    if (!token) {
      return {
        ok: false,
        message: 'Could not obtain a browser FCM token. Check your VAPID key.',
      };
    }

    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}/api/push/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userEmail,
          userRole,
          token,
          deviceLabel: navigator.userAgent.slice(0, 120),
        }),
      });
    } catch {
      return {
        ok: false,
        token,
        message: `Browser token obtained, but cannot reach Spring Boot backend at ${API_BASE_URL}. Start backend on port 8080 and use http://localhost:5173.`,
      };
    }

    if (!response.ok) {
      return {
        ok: false,
        token,
        message: `Browser token obtained, but backend registration returned HTTP ${response.status}. Ensure Spring Boot is running on ${API_BASE_URL}.`,
      };
    }

    localStorage.removeItem(FCM_DISABLED_KEY);
    localStorage.setItem(FCM_TOKEN_STORAGE_KEY, token);
    localStorage.setItem(FCM_TOKEN_EMAIL_KEY, userEmail.trim().toLowerCase());
    window.dispatchEvent(new Event(FCM_STATUS_UPDATED_EVENT));

    return {
      ok: true,
      token,
      message: 'Browser push notifications enabled and linked to your account.',
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Failed to enable FCM push notifications.',
    };
  }
}

export async function unregisterBrowserFcmPush(): Promise<void> {
  const token = getStoredFcmToken();
  try {
    if (token) {
      await fetch(`${API_BASE_URL}/api/push/unregister`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
    }
  } catch {
    // Ignore offline backend errors on local disconnect
  } finally {
    localStorage.setItem(FCM_DISABLED_KEY, 'true');
    localStorage.removeItem(FCM_TOKEN_STORAGE_KEY);
    localStorage.removeItem(FCM_TOKEN_EMAIL_KEY);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(FCM_STATUS_UPDATED_EVENT));
    }
  }
}

export async function syncFcmTokenSilentlyIfPermitted(
  userEmail?: string,
  userRole?: string
): Promise<void> {
  if (!userEmail || typeof window === 'undefined') return;
  if (localStorage.getItem(FCM_DISABLED_KEY) === 'true') return;
  if (getBrowserNotificationPermission() !== 'granted') return;
  if (!hasFirebaseWebConfig() || !hasVapidKey()) return;

  const cleanEmail = userEmail.trim().toLowerCase();
  const storedEmail = localStorage.getItem(FCM_TOKEN_EMAIL_KEY);
  const storedToken = getStoredFcmToken();
  if (storedToken && storedEmail === cleanEmail) return;

  await registerBrowserForFcmPush(userEmail, userRole || 'APPLICANT');
}

export async function sendTestPushNotification(
  targetEmail: string,
  targetRole: string
): Promise<{ ok: boolean; message: string }> {
  const postTest = async () => {
    const params = new URLSearchParams();
    if (targetEmail) params.set('targetEmail', targetEmail);
    if (targetRole) params.set('targetRole', targetRole);
    const res = await fetch(`${API_BASE_URL}/api/push/test?${params.toString()}`, {
      method: 'POST',
    });
    const data = (await res.json().catch(() => null)) as {
      delivered?: number;
      attempted?: number;
      message?: string;
    } | null;
    return { res, data };
  };

  try {
    let { res, data } = await postTest();

    // Auto-heal if DB has no matching token yet (e.g. switched account or restarted DB)
    if (res.ok && (data?.attempted ?? 0) === 0 && targetEmail) {
      const reg = await registerBrowserForFcmPush(targetEmail, targetRole || 'APPLICANT');
      if (reg.ok) {
        ({ res, data } = await postTest());
      } else {
        return { ok: false, message: reg.message };
      }
    }

    if (!res.ok) {
      return { ok: false, message: data?.message || `HTTP ${res.status}` };
    }
    return {
      ok: (data?.delivered ?? 0) > 0,
      message: data?.message || 'Test push request processed.',
    };
  } catch {
    return {
      ok: false,
      message: `Cannot reach Spring Boot backend at ${API_BASE_URL}. Start backend first.`,
    };
  }
}

export function triggerBackendPush(payload: {
  targetEmail?: string;
  targetRole?: string;
  title: string;
  body: string;
  actionPath?: string;
}): void {
  if (typeof window === 'undefined' || !getStoredFcmToken()) return;
  void fetch(`${API_BASE_URL}/api/push/send`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }).catch(() => {
    // Non-blocking: local portal notification modal still works when backend is offline
  });
}

export interface ForegroundPushMessage {
  title: string;
  body: string;
  actionPath: string;
}

export function subscribeForegroundFcmMessages(
  onReceive: (msg: ForegroundPushMessage) => void
): () => void {
  let unsubscribeFn: (() => void) | null = null;
  let cancelled = false;

  void getOrInitMessaging().then((messaging) => {
    if (!messaging || cancelled) return;
    unsubscribeFn = onMessage(messaging, (payload: MessagePayload) => {
      const title =
        payload.notification?.title || payload.data?.title || 'EDL Job Portal Notification';
      const body = payload.notification?.body || payload.data?.body || '';
      const actionPath = payload.data?.actionPath || '/applicant/dashboard';
      onReceive({ title, body, actionPath });
    });
  });

  return () => {
    cancelled = true;
    if (unsubscribeFn) {
      unsubscribeFn();
    }
  };
}
