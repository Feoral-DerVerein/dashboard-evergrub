import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import Stripe from 'stripe';

// Lazy initialize Stripe to avoid loading env vars during analysis
let stripeInstance: Stripe | null = null;

function getStripe(): Stripe {
    if (!stripeInstance) {
        stripeInstance = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
            apiVersion: '2025-12-15.clover'
        });
    }
    return stripeInstance;
}

/**
 * createCheckoutSession - Create Stripe Checkout Session
 * 
 * @description
 * Creates a Stripe Checkout session for subscription purchase.
 * Returns session ID for redirecting to Stripe Checkout.
 */
export const createCheckoutSession = functions.https.onCall(async (data, context) => {
    // Verify authentication
    if (!context.auth) {
        throw new functions.https.HttpsError(
            'unauthenticated',
            'Must be logged in to create checkout session'
        );
    }

    const { priceId, successUrl, cancelUrl } = data;
    const userId = context.auth.uid;
    const userEmail = context.auth.token.email;

    if (!priceId) {
        throw new functions.https.HttpsError('invalid-argument', 'Missing priceId');
    }

    try {
        // Get or create Stripe customer
        const userDoc = await admin.firestore().collection('users').doc(userId).get();
        const userData = userDoc.data();
        let customerId = userData?.subscription?.stripe_customer_id;

        if (!customerId) {
            // Create new customer
            const customer = await getStripe().customers.create({
                email: userEmail,
                metadata: {
                    firebaseUID: userId
                }
            });
            customerId = customer.id;

            // Save customer ID
            await admin.firestore()
                .collection('users').doc(userId)
                .set({
                    subscription: {
                        stripe_customer_id: customerId
                    }
                }, { merge: true });
        }

        // Create Checkout Session
        const session = await getStripe().checkout.sessions.create({
            customer: customerId,
            payment_method_types: ['card'],
            line_items: [{
                price: priceId,
                quantity: 1
            }],
            mode: 'subscription',
            success_url: successUrl || `${process.env.FRONTEND_URL}/billing?success=true`,
            cancel_url: cancelUrl || `${process.env.FRONTEND_URL}/billing?canceled=true`,
            subscription_data: {
                trial_period_days: 14, // 14-day free trial
                metadata: {
                    firebaseUID: userId
                }
            },
            metadata: {
                firebaseUID: userId
            }
        });

        console.log(`✅ Created checkout session ${session.id} for user ${userId}`);

        return {
            sessionId: session.id,
            url: session.url
        };
    } catch (error: any) {
        console.error('Error creating checkout session:', error);
        throw new functions.https.HttpsError('internal', error.message);
    }
});

/**
 * stripeWebhook - Handle Stripe webhook events
 * 
 * @description
 * Processes Stripe webhook events to update subscription status in Firestore.
 * Handles subscription creation, updates, cancellation, and payment events.
 */
export const stripeWebhook = functions.https.onRequest(async (req, res) => {
    const sig = req.headers['stripe-signature'];

    if (!sig) {
        res.status(400).send('Missing stripe-signature header');
        return;
    }

    let event: Stripe.Event;

    try {
        event = getStripe().webhooks.constructEvent(
            req.rawBody,
            sig,
            process.env.STRIPE_WEBHOOK_SECRET || ''
        );
    } catch (err: any) {
        console.error('⚠️  Webhook signature verification failed:', err.message);
        res.status(400).send(`Webhook Error: ${err.message}`);
        return;
    }

    console.log(`📨 Received webhook: ${event.type}`);

    // Handle the event
    try {
        switch (event.type) {
            case 'customer.subscription.created':
                await handleSubscriptionCreated(event.data.object as Stripe.Subscription);
                break;

            case 'customer.subscription.updated':
                await handleSubscriptionUpdated(event.data.object as Stripe.Subscription);
                break;

            case 'customer.subscription.deleted':
                await handleSubscriptionDeleted(event.data.object as Stripe.Subscription);
                break;

            case 'invoice.payment_succeeded':
                await handlePaymentSucceeded(event.data.object as Stripe.Invoice);
                break;

            case 'invoice.payment_failed':
                await handlePaymentFailed(event.data.object as Stripe.Invoice);
                break;

            case 'checkout.session.completed':
                await handleCheckoutCompleted(event.data.object as Stripe.Checkout.Session);
                break;

            default:
                console.log(`Unhandled event type: ${event.type}`);
        }

        res.json({ received: true });
    } catch (error: any) {
        console.error(`Error handling webhook ${event.type}:`, error);
        res.status(500).send(`Webhook handler error: ${error.message}`);
    }
});

/**
 * Helper: Handle subscription created
 */
async function handleSubscriptionCreated(subscription: Stripe.Subscription) {
    const userId = subscription.metadata.firebaseUID;

    if (!userId) {
        console.error('No firebaseUID in subscription metadata');
        return;
    }

    const plan = getPlanFromPriceId(subscription.items.data[0].price.id);
    const sub = subscription as any; // Cast to access period properties

    await admin.firestore()
        .collection('users').doc(userId)
        .collection('subscription').doc('current')
        .set({
            plan,
            status: subscription.status,
            stripe_customer_id: subscription.customer as string,
            stripe_subscription_id: subscription.id,
            current_period_start: admin.firestore.Timestamp.fromDate(
                new Date(sub.current_period_start * 1000)
            ),
            current_period_end: admin.firestore.Timestamp.fromDate(
                new Date(sub.current_period_end * 1000)
            ),
            cancel_at_period_end: subscription.cancel_at_period_end,
            trial_end: subscription.trial_end
                ? admin.firestore.Timestamp.fromDate(new Date(subscription.trial_end * 1000))
                : null,
            created_at: admin.firestore.FieldValue.serverTimestamp()
        });

    console.log(`✅ Subscription created for user ${userId}: ${plan}`);
}

/**
 * Helper: Handle subscription updated
 */
async function handleSubscriptionUpdated(subscription: Stripe.Subscription) {
    const userId = subscription.metadata.firebaseUID;

    if (!userId) {
        console.error('No firebaseUID in subscription metadata');
        return;
    }

    const plan = getPlanFromPriceId(subscription.items.data[0].price.id);
    const sub = subscription as any; // Cast to access period properties

    await admin.firestore()
        .collection('users').doc(userId)
        .collection('subscription').doc('current')
        .update({
            plan,
            status: subscription.status,
            current_period_start: admin.firestore.Timestamp.fromDate(
                new Date(sub.current_period_start * 1000)
            ),
            current_period_end: admin.firestore.Timestamp.fromDate(
                new Date(sub.current_period_end * 1000)
            ),
            cancel_at_period_end: subscription.cancel_at_period_end,
            trial_end: subscription.trial_end
                ? admin.firestore.Timestamp.fromDate(new Date(subscription.trial_end * 1000))
                : null,
            updated_at: admin.firestore.FieldValue.serverTimestamp()
        });

    console.log(`✅ Subscription updated for user ${userId}: ${plan} (${subscription.status})`);
}

/**
 * Helper: Handle subscription deleted
 */
async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
    const userId = subscription.metadata.firebaseUID;

    if (!userId) {
        console.error('No firebaseUID in subscription metadata');
        return;
    }

    // Downgrade to free plan
    await admin.firestore()
        .collection('users').doc(userId)
        .collection('subscription').doc('current')
        .update({
            plan: 'free',
            status: 'canceled',
            stripe_subscription_id: null,
            cancel_at_period_end: false,
            updated_at: admin.firestore.FieldValue.serverTimestamp()
        });

    console.log(`✅ Subscription canceled for user ${userId} - downgraded to free`);
}

/**
 * Helper: Handle successful payment
 */
async function handlePaymentSucceeded(invoice: Stripe.Invoice) {
    console.log(`✅ Payment succeeded for invoice ${invoice.id}`);

    // Optional: Send confirmation email, update analytics, etc.
}

/**
 * Helper: Handle failed payment
 */
async function handlePaymentFailed(invoice: Stripe.Invoice) {
    console.log(`⚠️ Payment failed for invoice ${invoice.id}`);

    // Optional: Send notification to user, retry logic, etc.
}

/**
 * Helper: Handle completed checkout
 */
async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
    console.log(`✅ Checkout completed: ${session.id}`);

    // Subscription is handled by subscription.created event
    // This is just for logging/analytics
}

/**
 * Helper: Map Stripe Price ID to plan name
 */
function getPlanFromPriceId(priceId: string): 'professional' {
    // Map Stripe Price ID to our plan
    const priceMap: Record<string, 'professional'> = {
        'price_1SnQwmQyF7hOdF07V2hEIJaO': 'professional' // ✅ Real Stripe Price ID
    };

    return priceMap[priceId] || 'professional';
}

/**
 * cancelSubscription - Cancel user subscription
 */
export const cancelSubscription = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'Must be logged in');
    }

    const userId = context.auth.uid;

    try {
        const subDoc = await admin.firestore()
            .collection('users').doc(userId)
            .collection('subscription').doc('current')
            .get();

        const subscriptionData = subDoc.data();
        const subscriptionId = subscriptionData?.stripe_subscription_id;

        if (!subscriptionId) {
            throw new functions.https.HttpsError('not-found', 'No active subscription');
        }

        // Cancel at period end (no immediate cancellation/refund)
        await getStripe().subscriptions.update(subscriptionId, {
            cancel_at_period_end: true
        });

        console.log(`✅ Subscription ${subscriptionId} set to cancel at period end`);

        return { success: true, message: 'Subscription will be canceled at period end' };
    } catch (error: any) {
        console.error('Error canceling subscription:', error);
        throw new functions.https.HttpsError('internal', error.message);
    }
});

/**
 * createPortalSession - Create Stripe Customer Portal session
 */
export const createPortalSession = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'Must be logged in');
    }

    const { returnUrl } = data;
    const userId = context.auth.uid;

    try {
        const subDoc = await admin.firestore()
            .collection('users').doc(userId)
            .collection('subscription').doc('current')
            .get();

        const customerId = subDoc.data()?.stripe_customer_id;

        if (!customerId) {
            throw new functions.https.HttpsError('not-found', 'No Stripe customer found');
        }

        // Create portal session
        const session = await getStripe().billingPortal.sessions.create({
            customer: customerId,
            return_url: returnUrl || `${process.env.FRONTEND_URL}/billing`
        });

        return { url: session.url };
    } catch (error: any) {
        console.error('Error creating portal session:', error);
        throw new functions.https.HttpsError('internal', error.message);
    }
});
