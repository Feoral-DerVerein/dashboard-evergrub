import * as Sentry from "@sentry/react";

/**
 * Sentry Utilities for Negentropy AI
 * 
 * This module provides helper functions for:
 * - Creating custom performance spans for UI interactions and API calls
 * - Structured logging with context
 * - Exception tracking
 * 
 * USAGE EXAMPLES:
 * 
 * 1. Track button clicks with performance metrics:
 *    import { trackUserAction } from '@/lib/sentryUtils';
 *    
 *    const handleClick = () => {
 *      trackUserAction('ui.click', 'Add Product Button', () => {
 *        addProduct();
 *      }, { productType: 'food' });
 *    };
 * 
 * 2. Track API calls:
 *    import { trackApiCall } from '@/lib/sentryUtils';
 *    
 *    const fetchData = async (id) => {
 *      return trackApiCall('GET', `/api/products/${id}`, async () => {
 *        const response = await fetch(`/api/products/${id}`);
 *        return response.json();
 *      });
 *    };
 * 
 * 3. Structured logging:
 *    import { logger } from '@/lib/sentry';
 *    
 *    logger.info('User logged in', { userId: user.id, timestamp: Date.now() });
 *    logger.error('Payment failed', { orderId, amount, errorCode });
 */

/**
 * Track a user action with custom span
 * @param operation - The type of operation (e.g., 'ui.click', 'ui.submit')
 * @param spanName - Descriptive name for the span
 * @param action - The action to perform
 * @param attributes - Optional attributes to add to the span
 */
export function trackUserAction<T>(
    operation: string,
    spanName: string,
    action: () => T,
    attributes?: Record<string, any>
): T {
    return Sentry.startSpan(
        {
            op: operation,
            name: spanName,
        },
        (span) => {
            // Add custom attributes to the span
            if (attributes) {
                Object.entries(attributes).forEach(([key, value]) => {
                    span.setAttribute(key, value);
                });
            }

            return action();
        }
    );
}

/**
 * Track an async user action with custom span
 * @param operation - The type of operation (e.g., 'ui.click', 'ui.submit')
 * @param spanName - Descriptive name for the span
 * @param action - The async action to perform
 * @param attributes - Optional attributes to add to the span
 */
export async function trackUserActionAsync<T>(
    operation: string,
    spanName: string,
    action: () => Promise<T>,
    attributes?: Record<string, any>
): Promise<T> {
    return Sentry.startSpan(
        {
            op: operation,
            name: spanName,
        },
        async (span) => {
            // Add custom attributes to the span
            if (attributes) {
                Object.entries(attributes).forEach(([key, value]) => {
                    span.setAttribute(key, value);
                });
            }

            return await action();
        }
    );
}

/**
 * Track an API call with custom span
 * @param method - HTTP method (GET, POST, etc.)
 * @param endpoint - API endpoint
 * @param apiCall - The API call function
 * @param attributes - Optional attributes to add to the span
 */
export async function trackApiCall<T>(
    method: string,
    endpoint: string,
    apiCall: () => Promise<T>,
    attributes?: Record<string, any>
): Promise<T> {
    return Sentry.startSpan(
        {
            op: "http.client",
            name: `${method} ${endpoint}`,
        },
        async (span) => {
            span.setAttribute("http.method", method);
            span.setAttribute("http.url", endpoint);

            // Add custom attributes
            if (attributes) {
                Object.entries(attributes).forEach(([key, value]) => {
                    span.setAttribute(key, value);
                });
            }

            try {
                const result = await apiCall();
                span.setAttribute("http.status_code", 200);
                return result;
            } catch (error) {
                span.setAttribute("http.status_code", 500);
                throw error;
            }
        }
    );
}

/**
 * Track a Firebase operation with custom span
 * @param operation - Type of operation (e.g., 'firestore.read', 'firestore.write')
 * @param collection - Firestore collection name
 * @param action - The Firebase action to perform
 * @param attributes - Optional attributes to add to the span
 */
export async function trackFirebaseOperation<T>(
    operation: string,
    collection: string,
    action: () => Promise<T>,
    attributes?: Record<string, any>
): Promise<T> {
    return Sentry.startSpan(
        {
            op: operation,
            name: `${operation} ${collection}`,
        },
        async (span) => {
            span.setAttribute("db.system", "firestore");
            span.setAttribute("db.collection", collection);

            // Add custom attributes
            if (attributes) {
                Object.entries(attributes).forEach(([key, value]) => {
                    span.setAttribute(key, value);
                });
            }

            try {
                return await action();
            } catch (error) {
                span.setAttribute("error", true);
                throw error;
            }
        }
    );
}

/**
 * Capture an exception with context
 * @param error - The error to capture
 * @param context - Additional context about the error
 * @param level - Severity level (default: 'error')
 */
export function logException(
    error: Error,
    context?: Record<string, any>,
    level: 'fatal' | 'error' | 'warning' = 'error'
) {
    Sentry.captureException(error, {
        level,
        extra: context,
    });
}
