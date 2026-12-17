/* eslint-disable no-undef */
importScripts('https://www.gstatic.com/firebasejs/13.4.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/13.4.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'AIzaSyBQoi4gdKshLS-LVZCtKLMksFgS3qMl7Bk',
  authDomain: 'edl-job-portal-11565.firebaseapp.com',
  projectId: 'edl-job-portal-11565',
  storageBucket: 'edl-job-portal-11565.firebasestorage.app',
  messagingSenderId: '769734570401',
  appId: '1:769734570401:web:f9c1421ca3d4b2f1865be0',
  measurementId: 'G-0Q7JG8BLT6',
});

const messaging = firebase.messaging();

// Data-only messages are rendered here so every push is branded "EDL Job Portal" with the logo.
messaging.onBackgroundMessage((payload) => {
  const data = payload.data || {};
  const heading = data.title || payload.notification?.title || 'New notification';
  const detail = data.body || payload.notification?.body || '';
  const actionPath = data.actionPath || '/applicant/dashboard';

  self.registration.showNotification('EDL Job Portal', {
    body: detail ? `${heading}\n${detail}` : heading,
    icon: '/push-icon.png',
    badge: '/push-badge.png',
    tag: `edl-${actionPath}-${heading}`.slice(0, 120),
    renotify: true,
    timestamp: Date.now(),
    lang: 'en',
    data: { actionPath },
  });
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const actionPath =
    event.notification?.data?.actionPath ||
    event.notification?.data?.FCM_MSG?.data?.actionPath ||
    '/applicant/dashboard';

  const targetUrl = new URL(actionPath, self.location.origin).href;

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.startsWith(self.location.origin) && 'focus' in client) {
          return client.focus().then((focused) => {
            if (focused && 'navigate' in focused) {
              return focused.navigate(targetUrl);
            }
            return focused;
          });
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
