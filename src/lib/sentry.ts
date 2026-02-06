import * as Sentry from "@sentry/react";

/**
 * Initialize Sentry for error tracking in production
 * 
 * SETUP INSTRUCTIONS:
 * 1. Create a Sentry account at https://sentry.io/signup/
 * 2. Create a new project (select "React")
 * 3. Copy your DSN (Data Source Name)
 * 4. Add to .env: VITE_SENTRY_DSN=your_dsn_here
 * 5. Set VITE_SENTRY_ENVIRONMENT to "production" or "development"
 */

const SENTRY_DSN = import.meta.env.VITE_SENTRY_DSN;
const ENVIRONMENT = import.meta.env.VITE_SENTRY_ENVIRONMENT || import.meta.env.MODE || 'development';
const IS_PRODUCTION = ENVIRONMENT === 'production';

export function initSentry() {
    // Only initialize if DSN is provided
    if (!SENTRY_DSN) {
        console.warn('⚠️ Sentry DSN not configured. Error tracking disabled.');
        console.info('To enable: Add VITE_SENTRY_DSN to your .env file');
        return;
    }

    Sentry.init({
        dsn: SENTRY_DSN,

        // Environment tracking
        environment: ENVIRONMENT,

        // Enable structured logging
        enableLogs: true,

        // Performance Monitoring
        integrations: [
            Sentry.browserTracingIntegration(),
            Sentry.replayIntegration({
                // Session Replay: capture user sessions for debugging
                // Only capture on errors to save quota
                maskAllText: true,
                blockAllMedia: true,
            }),
            // Console logging integration - automatically captures console.log, warn, error
            Sentry.consoleLoggingIntegration({
                levels: ['log', 'warn', 'error']
            }),
        ],

        // Performance: Sample rate for transactions (1.0 = 100%)
        // Lower in production to reduce quota usage
        tracesSampleRate: IS_PRODUCTION ? 0.1 : 1.0,

        // Session Replay: Sample rate
        // Only capture 10% of sessions, but 100% of error sessions
        replaysSessionSampleRate: IS_PRODUCTION ? 0.1 : 1.0,
        replaysOnErrorSampleRate: 1.0,

        // Release tracking (for version management)
        release: `negentropy-ai@${import.meta.env.VITE_APP_VERSION || 'dev'}`,

        // Custom error filtering
        beforeSend(event, hint) {
            // Don't send errors in development (optional)
            if (!IS_PRODUCTION && import.meta.env.DEV) {
                console.error('Sentry would send:', event, hint);
                return null; // Don't send
            }

            // Filter out specific errors you don't care about
            const error = hint.originalException;
            if (error && typeof error === 'object' && 'message' in error) {
                const message = String(error.message);

                // Ignore network errors from browser extensions
                if (message.includes('Extension context invalidated')) {
                    return null;
                }

                // Ignore Firebase quota errors (you handle these elsewhere)
                if (message.includes('quota exceeded')) {
                    return null;
                }
            }

            return event;
        },

        // Ignore certain errors
        ignoreErrors: [
            // Browser extension errors
            'top.GLOBALS',
            'ResizeObserver loop limit exceeded',
            // Network errors that are expected
            'NetworkError',
            'Failed to fetch',
        ],
    });

    console.log(`✅ Sentry initialized for ${ENVIRONMENT}`);
}

// Export the logger for structured logging throughout the app
export const { logger } = Sentry;

// User context setter (call after authentication)
export function setSentryUser(user: { id: string; email?: string; username?: string }) {
    Sentry.setUser({
        id: user.id,
        email: user.email,
        username: user.username,
    });
}

// Clear user context (call on logout)
export function clearSentryUser() {
    Sentry.setUser(null);
}

// Manual error reporting
export function captureException(error: Error, context?: Record<string, any>) {
    Sentry.captureException(error, {
        extra: context,
    });
}

// Manual message reporting
export function captureMessage(message: string, level: 'info' | 'warning' | 'error' = 'info') {
    Sentry.captureMessage(message, level);
}

// Add breadcrumb (for debugging)
export function addBreadcrumb(message: string, data?: Record<string, any>) {
    Sentry.addBreadcrumb({
        message,
        data,
        level: 'info',
    });
}
