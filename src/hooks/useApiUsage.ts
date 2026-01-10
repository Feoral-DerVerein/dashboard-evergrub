import { useState, useEffect } from 'react';
import { doc, onSnapshot, updateDoc, increment } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/context/AuthContext';
import { API_CALLS_LIMIT } from '@/types/subscription';

interface ApiUsageData {
    api_calls_today: number;
    last_reset: Date;
    total_calls_month: number;
}

/**
 * useApiUsage - Hook for tracking and limiting API calls
 * 
 * @description
 * Tracks daily API call usage and enforces 30 calls/day limit.
 * Resets counter automatically at midnight.
 * 
 * @example
 * ```tsx
 * const { apiCallsToday, canMakeApiCall, incrementApiCall, percentUsed } = useApiUsage();
 * 
 * if (!canMakeApiCall) {
 *   toast.error('Has alcanzado el límite de 30 consultas diarias');
 *   return;
 * }
 * 
 * await callAI();
 * await incrementApiCall();
 * ```
 */
export function useApiUsage() {
    const { user } = useAuth();
    const [usage, setUsage] = useState<ApiUsageData | null>(null);
    const [loading, setLoading] = useState(true);

    // Subscribe to usage changes
    useEffect(() => {
        if (!user?.uid) {
            setLoading(false);
            return;
        }

        const unsubscribe = onSnapshot(
            doc(db, 'users', user.uid, 'api_usage', 'current'),
            (doc) => {
                if (doc.exists()) {
                    const data = doc.data();

                    // Check if we need to reset (new day)
                    const lastReset = data.last_reset?.toDate() || new Date();
                    const now = new Date();
                    const shouldReset = !isSameDay(lastReset, now);

                    if (shouldReset) {
                        // Reset will be done by backend or next API call
                        setUsage({
                            api_calls_today: 0,
                            last_reset: now,
                            total_calls_month: data.total_calls_month || 0
                        });
                    } else {
                        setUsage({
                            api_calls_today: data.api_calls_today || 0,
                            last_reset: lastReset,
                            total_calls_month: data.total_calls_month || 0
                        });
                    }
                } else {
                    // Initialize usage
                    setUsage({
                        api_calls_today: 0,
                        last_reset: new Date(),
                        total_calls_month: 0
                    });
                }
                setLoading(false);
            },
            (error) => {
                console.error('Error fetching API usage:', error);
                setLoading(false);
            }
        );

        return unsubscribe;
    }, [user?.uid]);

    /**
     * Check if two dates are the same day
     */
    const isSameDay = (date1: Date, date2: Date): boolean => {
        return (
            date1.getDate() === date2.getDate() &&
            date1.getMonth() === date2.getMonth() &&
            date1.getFullYear() === date2.getFullYear()
        );
    };

    /**
     * Check if user can make an API call
     */
    const canMakeApiCall = (): boolean => {
        if (!usage) return false;
        return usage.api_calls_today < API_CALLS_LIMIT;
    };

    /**
     * Increment API call counter
     */
    const incrementApiCall = async (): Promise<void> => {
        if (!user?.uid) return;

        const usageRef = doc(db, 'users', user.uid, 'api_usage', 'current');
        const now = new Date();

        try {
            await updateDoc(usageRef, {
                api_calls_today: increment(1),
                total_calls_month: increment(1),
                last_reset: now,
                updated_at: now
            });
        } catch (error) {
            console.error('Error incrementing API call:', error);
        }
    };

    /**
     * Get remaining API calls for today
     */
    const getRemainingCalls = (): number => {
        if (!usage) return 0;
        return Math.max(0, API_CALLS_LIMIT - usage.api_calls_today);
    };

    /**
     * Get percentage of daily limit used
     */
    const getPercentUsed = (): number => {
        if (!usage) return 0;
        return Math.min(100, (usage.api_calls_today / API_CALLS_LIMIT) * 100);
    };

    /**
     * Get hours until reset
     */
    const getHoursUntilReset = (): number => {
        const now = new Date();
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(0, 0, 0, 0);

        const diff = tomorrow.getTime() - now.getTime();
        return Math.ceil(diff / (1000 * 60 * 60));
    };

    return {
        usage,
        loading,
        apiCallsToday: usage?.api_calls_today || 0,
        totalCallsMonth: usage?.total_calls_month || 0,
        canMakeApiCall: canMakeApiCall(),
        incrementApiCall,
        getRemainingCalls,
        remainingCalls: getRemainingCalls(),
        percentUsed: getPercentUsed(),
        hoursUntilReset: getHoursUntilReset(),
        limit: API_CALLS_LIMIT
    };
}
