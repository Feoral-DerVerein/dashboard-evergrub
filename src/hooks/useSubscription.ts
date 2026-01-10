import { useState, useEffect } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/context/AuthContext';
import {
    Subscription,
    Feature,
    PROFESSIONAL_FEATURES,
    PLAN_FEATURES
} from '@/types/subscription';

/**
 * useSubscription - Hook for subscription management
 * 
 * @description
 * Manages user subscription state for Professional plan.
 * Real-time sync with Firestore for instant subscription updates.
 * 
 * @example
 * ```tsx
 * const { subscription, hasFeature, isProfessional, isActive } = useSubscription();
 * 
 * if (!hasFeature('ai_forecasting')) {
 *   return <UpgradePrompt />;
 * }
 * ```
 */
export function useSubscription() {
    const { user } = useAuth();
    const [subscription, setSubscription] = useState<Subscription | null>(null);
    const [loading, setLoading] = useState(true);

    // Subscribe to subscription changes
    useEffect(() => {
        if (!user?.uid) {
            setLoading(false);
            return;
        }

        const unsubscribe = onSnapshot(
            doc(db, 'users', user.uid, 'subscription', 'current'),
            (doc) => {
                if (doc.exists()) {
                    setSubscription(doc.data() as Subscription);
                } else {
                    // No subscription - needs to subscribe
                    setSubscription(null);
                }
                setLoading(false);
            },
            (error) => {
                console.error('Error fetching subscription:', error);
                setSubscription(null);
                setLoading(false);
            }
        );

        return unsubscribe;
    }, [user?.uid]);

    /**
     * Check if user has access to a specific feature
     */
    const hasFeature = (feature: Feature): boolean => {
        if (!subscription) return false;
        return PROFESSIONAL_FEATURES.includes(feature);
    };

    /**
     * Check if subscription is active
     */
    const isActive = (): boolean => {
        if (!subscription) return false;
        return subscription.status === 'active' || subscription.status === 'trialing';
    };

    /**
     * Check if subscription is in trial
     */
    const isTrialing = (): boolean => {
        if (!subscription) return false;
        return subscription.status === 'trialing';
    };

    /**
     * Get days remaining in trial
     */
    const getTrialDaysRemaining = (): number | null => {
        if (!subscription?.trial_end) return null;

        const now = new Date();
        const trialEnd = new Date(subscription.trial_end);
        const diff = trialEnd.getTime() - now.getTime();
        const days = Math.ceil(diff / (1000 * 60 * 60 * 24));

        return Math.max(0, days);
    };

    return {
        subscription,
        loading,
        hasFeature,
        isActive,
        isTrialing,
        getTrialDaysRemaining,
        // Convenience flags
        isProfessional: subscription?.plan === 'professional' && isActive(),
        hasActiveSubscription: isActive(),
        planFeatures: PLAN_FEATURES.professional
    };
}
