// Firebase Cloud Messaging Service Worker
// Handles background notifications when app is not active

importScripts('https://www.gstatic.com/firebasejs/9.17.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.17.1/firebase-messaging-compat.js');

// Initialize Firebase in the service worker
firebase.initializeApp({
    apiKey: "AIzaSyBHwUz-WH8vDjQS7eY_KDvtFpMWYvDUZMw",
    authDomain: "negentropyai.firebaseapp.com",
    projectId: "negentropyai",
    storageBucket: "negentropyai.firebasestorage.app",
    messagingSenderId: "396854913131",
    appId: "1:396854913131:web:87c0b4c6603d71b53f2f89",
    measurementId: "G-KDRE1DQHFS"
});

const messaging = firebase.messaging();

// Handle background messages
messaging.onBackgroundMessage((payload) => {
    console.log('[firebase-messaging-sw.js] Received background message:', payload);

    const notificationTitle = payload.notification?.title || 'Negentropy AI';
    const notificationOptions = {
        body: payload.notification?.body || 'Nueva notificación',
        icon: '/logo192.png',
        badge: '/logo192.png',
        vibrate: [200, 100, 200],
        tag: payload.data?.tag || 'default',
        requireInteraction: payload.data?.priority === 'urgent',
        data: payload.data || {},
        actions: [
            {
                action: 'view',
                title: 'Ver',
            },
            {
                action: 'dismiss',
                title: 'Cerrar',
            }
        ]
    };

    return self.registration.showNotification(notificationTitle, notificationOptions);
});

// Handle notification click
self.addEventListener('notificationclick', (event) => {
    console.log('[firebase-messaging-sw.js] Notification clicked:', event);

    event.notification.close();

    if (event.action === 'view' || !event.action) {
        const urlToOpen = event.notification.data?.route
            ? `${self.location.origin}${event.notification.data.route}`
            : self.location.origin;

        event.waitUntil(
            clients.matchAll({ type: 'window', includeUncontrolled: true })
                .then((clientList) => {
                    // Check if there's already a window/tab open
                    for (const client of clientList) {
                        if (client.url === urlToOpen && 'focus' in client) {
                            return client.focus();
                        }
                    }
                    // If not, open a new window
                    if (clients.openWindow) {
                        return clients.openWindow(urlToOpen);
                    }
                })
        );
    }
});
