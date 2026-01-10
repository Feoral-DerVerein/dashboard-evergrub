import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

/**
 * Send push notification to user's devices
 * 
 * Triggered when an alert document is created in Firestore.
 * Sends FCM notification to all user's registered devices.
 * 
 * @param {string} userId - User ID
 * @param {object} alert - Alert data
 * @param {string} alert.title - Notification title
 * @param {string} alert.message - Notification body
 * @param {string} alert.priority - Alert priority (urgent, warning, info)
 * @param {string} alert.route - Route to navigate when clicked
 * 
 * @example
 * // Create alert in Firestore to trigger
 * await addDoc(collection(db, 'users', userId, 'alerts'), {
 *   title: 'Producto caducando',
 *   message: 'Yogurt - Caduca hoy!',
 *   priority: 'urgent',
 *   route: '/inventory-products'
 * });
 */
export const sendPushNotification = functions.firestore
    .document('users/{userId}/alerts/{alertId}')
    .onCreate(async (snap, context) => {
        const { userId } = context.params;
        const alertData = snap.data();

        try {
            // Get all active FCM tokens for this user
            const tokensSnapshot = await admin
                .firestore()
                .collection('users')
                .doc(userId)
                .collection('fcm_tokens')
                .where('active', '==', true)
                .get();

            if (tokensSnapshot.empty) {
                console.log(`No active tokens for user ${userId}`);
                return null;
            }

            const tokens = tokensSnapshot.docs.map(doc => doc.data().token);

            // Prepare notification payload
            const payload = {
                notification: {
                    title: alertData.title || 'Negentropy AI',
                    body: alertData.message || 'Nueva notificación',
                },
                data: {
                    route: alertData.route || '/kpi',
                    priority: alertData.priority || 'info',
                    tag: `alert-${snap.id}`,
                },
            };

            // Send to all devices
            const response = await admin.messaging().sendMulticast({
                tokens,
                ...payload,
                android: {
                    priority: alertData.priority === 'urgent' ? 'high' : 'normal',
                },
                apns: {
                    headers: {
                        'apns-priority': alertData.priority === 'urgent' ? '10' : '5',
                    },
                },
                webpush: {
                    headers: {
                        Urgency: alertData.priority === 'urgent' ? 'high' : 'normal',
                    },
                },
            });

            console.log(`✅ Sent ${response.successCount} notifications, ${response.failureCount} failed`);

            // Clean up invalid tokens
            if (response.failureCount > 0) {
                const invalidTokens: string[] = [];
                response.responses.forEach((res, idx) => {
                    if (!res.success) {
                        invalidTokens.push(tokens[idx]);
                    }
                });

                // Mark invalid tokens as inactive
                const batch = admin.firestore().batch();
                for (const token of invalidTokens) {
                    const tokenDocs = await admin
                        .firestore()
                        .collection('users')
                        .doc(userId)
                        .collection('fcm_tokens')
                        .where('token', '==', token)
                        .get();

                    tokenDocs.docs.forEach(doc => {
                        batch.update(doc.ref, { active: false });
                    });
                }
                await batch.commit();
                console.log(`🧹 Cleaned up ${invalidTokens.length} invalid tokens`);
            }

            return response;
        } catch (error) {
            console.error('Error sending push notification:', error);
            return null;
        }
    });

/**
 * Callable function to send push notification manually
 * 
 * Can be called from frontend for testing or manual notifications.
 * 
 * @example
 * ```typescript
 * const sendNotification = httpsCallable(functions, 'sendManualPushNotification');
 * await sendNotification({
 *   title: 'Test',
 *   body: 'This is a test',
 *   route: '/test'
 * });
 * ```
 */
export const sendManualPushNotification = functions.https.onCall(async (data, context) => {
    // Verify authentication
    if (!context.auth) {
        throw new functions.https.HttpsError(
            'unauthenticated',
            'User must be authenticated to send notifications'
        );
    }

    const userId = context.auth.uid;
    const { title, body, route, priority = 'info' } = data;

    try {
        // Create alert document to trigger automatic sending
        await admin
            .firestore()
            .collection('users')
            .doc(userId)
            .collection('alerts')
            .add({
                title,
                message: body,
                route,
                priority,
                created_at: admin.firestore.FieldValue.serverTimestamp(),
            });

        return { success: true, message: 'Notification queued successfully' };
    } catch (error) {
        console.error('Error queueing notification:', error);
        throw new functions.https.HttpsError('internal', 'Failed to send notification');
    }
});
