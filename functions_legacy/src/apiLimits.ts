import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

/**
 * checkApiLimit - Middleware to check API call limits
 * 
 * @description
 * Checks if user has remaining API calls for the day.
 * Throws error if limit exceeded.
 * Auto-resets counter if new day.
 */
export async function checkApiLimit(userId: string): Promise<void> {
    const usageRef = admin.firestore()
        .collection('users').doc(userId)
        .collection('api_usage').doc('current');

    const usageDoc = await usageRef.get();
    const now = new Date();
    const API_LIMIT = 30;

    if (!usageDoc.exists) {
        // Initialize usage tracking
        await usageRef.set({
            api_calls_today: 0,
            last_reset: admin.firestore.Timestamp.now(),
            total_calls_month: 0,
            created_at: admin.firestore.Timestamp.now()
        });
        return;
    }

    const data = usageDoc.data();
    const lastReset = data?.last_reset?.toDate() || new Date(0);
    const apiCallsToday = data?.api_calls_today || 0;

    // Check if we need to reset (new day)
    const shouldReset = !isSameDay(lastReset, now);

    if (shouldReset) {
        // Reset for new day
        await usageRef.update({
            api_calls_today: 0,
            last_reset: admin.firestore.Timestamp.now()
        });
        return; // Allow call
    }

    // Check limit
    if (apiCallsToday >= API_LIMIT) {
        throw new functions.https.HttpsError(
            'resource-exhausted',
            `Has alcanzado el límite de ${API_LIMIT} consultas diarias. Se resetea a medianoche.`,
            { limit: API_LIMIT, used: apiCallsToday }
        );
    }
}

/**
 * incrementApiUsage - Increment API call counter
 */
export async function incrementApiUsage(userId: string): Promise<void> {
    const usageRef = admin.firestore()
        .collection('users').doc(userId)
        .collection('api_usage').doc('current');

    await usageRef.update({
        api_calls_today: admin.firestore.FieldValue.increment(1),
        total_calls_month: admin.firestore.FieldValue.increment(1),
        updated_at: admin.firestore.Timestamp.now()
    });
}

/**
 * Helper: Check if two dates are the same day
 */
function isSameDay(date1: Date, date2: Date): boolean {
    return (
        date1.getDate() === date2.getDate() &&
        date1.getMonth() === date2.getMonth() &&
        date1.getFullYear() === date2.getFullYear()
    );
}

/**
 * resetMonthlyUsage - Cloud Function to reset monthly counters
 * Scheduled to run on 1st of each month at midnight
 */
export const resetMonthlyUsage = functions.pubsub
    .schedule('0 0 1 * *') // First day of month at midnight
    .timeZone('Europe/Madrid')
    .onRun(async (context) => {
        console.log('🔄 Resetting monthly API usage counters...');

        const usersSnapshot = await admin.firestore().collection('users').get();
        const batch = admin.firestore().batch();
        let count = 0;

        for (const userDoc of usersSnapshot.docs) {
            const usageRef = userDoc.ref.collection('api_usage').doc('current');
            batch.update(usageRef, {
                total_calls_month: 0,
                month_reset_at: admin.firestore.Timestamp.now()
            });
            count++;
        }

        await batch.commit();
        console.log(`✅ Reset monthly usage for ${count} users`);

        return null;
    });
