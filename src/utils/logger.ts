/**
 * Conditional Logger for Development/Production
 * 
 * Logs are only displayed in development mode to avoid performance degradation
 * and security risks in production. Errors are always logged for monitoring.
 */

export const logger = {
    /**
     * Log informational messages (only in DEV)
     */
    log: (...args: any[]) => {
        if (import.meta.env.DEV) console.log(...args);
    },

    /**
     * Log warning messages (only in DEV)
     */
    warn: (...args: any[]) => {
        if (import.meta.env.DEV) console.warn(...args);
    },

    /**
     * Log error messages (always shown for monitoring/Sentry)
     */
    error: (...args: any[]) => {
        console.error(...args);
    },

    /**
     * Log debug messages with context (only in DEV)
     */
    debug: (context: string, ...args: any[]) => {
        if (import.meta.env.DEV) console.log(`[DEBUG: ${context}]`, ...args);
    }
};
