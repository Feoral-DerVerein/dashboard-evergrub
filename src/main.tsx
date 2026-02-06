import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import './i18n';
import { initSentry } from './lib/sentry';

// Initialize Sentry BEFORE anything else
initSentry();

// Register Firebase Cloud Messaging Service Worker
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/firebase-messaging-sw.js')
        .then((registration) => {
            console.log('✅ Service Worker registered:', registration.scope);
        })
        .catch((error) => {
            console.error('❌ Service Worker registration failed:', error);
        });
}

createRoot(document.getElementById("root")!).render(<App />);
