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

// Handle data-only background messages; notification-payload messages are shown automatically by FCM
messaging.onBackgroundMessage((payload) => {
  if (payload.notification) return;

  const title = payload.data?.title || 'EDL Job Portal';
  const body = payload.data?.body || 'You have a new recruitment notification.';
  const actionPath = payload.data?.actionPath || '/applicant/dashboard';

  self.registration.showNotification(title, {
    body,
    icon: '/favicon.svg',
    badge: '/favicon.svg',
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
