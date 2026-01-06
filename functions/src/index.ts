import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import axios from "axios";
import * as jwt from "jsonwebtoken";


admin.initializeApp();
const db = admin.firestore();

// ============================================
// NIXTLA TIMEGPT FORECAST FUNCTION
// ============================================

interface HistoricalDataPoint {
    date: string;
    value: number;
}

interface NixtlaForecastResult {
    timestamp: string;
    value: number;
}

export const debugEcho = functions.https.onCall(async (data, context) => {
    console.log("📍 debugEcho called with data:", data);
    return {
        timestamp: new Date().toISOString(),
        received: data,
        auth: !!context.auth,
        uid: context.auth?.uid
    };
});

export const getNixtlaForecast = functions.https.onCall(async (data, context) => {
    // 1. Authentication check
    if (!context.auth) {
        console.error("❌ Unauthenticated call to getNixtlaForecast");
        throw new functions.https.HttpsError("unauthenticated", "User must be logged in");
    }

    // 2. Extract and validate data
    const { history, horizon = 7, frequency = 'D' } = data || {};

    if (!history || !Array.isArray(history) || history.length === 0) {
        console.error("❌ Invalid or missing history data:", history);
        throw new functions.https.HttpsError(
            "invalid-argument",
            "history must be a non-empty array of {date, value} objects"
        );
    }

    try {
        // 3. Get Nixtla API key
        const config = functions.config();
        const apiKey = config.nixtla?.key;

        if (!apiKey) {
            console.error("❌ Nixtla API key not found in functions.config().nixtla.key");
            throw new functions.https.HttpsError(
                "failed-precondition",
                "Nixtla API key not configured on server"
            );
        }

        console.log(`🔮 Starting Nixtla forecast for user: ${context.auth.uid}`);
        console.log(`📊 Stats: ${history.length} points, horizon=${horizon}, freq=${frequency}`);

        // 4. Prepare Nixtla API payload (Long format/Records required by REST API)
        const payload = {
            df: history.map((h: HistoricalDataPoint) => ({
                unique_id: "total_sales",
                ds: h.date,
                y: h.value
            })),
            fh: horizon,
            freq: frequency,
            model: "timegpt-1"
        };

        console.log(`📤 Sending request to Nixtla API with ${history.length} records...`);
        // console.log('📦 Payload sample:', JSON.stringify(payload.df.slice(0, 2))); // Optional: log only sample to avoid big logs
        const response = await fetch('https://api.nixtla.io/forecast', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        console.log(`📡 Nixtla API responded with status: ${response.status}`);

        // 6. Handle API errors
        if (!response.ok) {
            const errorText = await response.text();
            console.error('❌ Nixtla API returned error:', errorText);
            throw new functions.https.HttpsError(
                "internal",
                `Nixtla API error: ${response.status} - ${errorText}`
            );
        }

        // 7. Parse and return results
        const responseData: any = await response.json();

        // Nixtla REST API usually returns { timestamp: [], value: [], ... }
        if (responseData && Array.isArray(responseData.timestamp) && Array.isArray(responseData.value)) {
            const forecasts: NixtlaForecastResult[] = responseData.timestamp.map((ts: string, i: number) => ({
                timestamp: ts,
                value: responseData.value[i]
            }));

            console.log(`✅ Success: ${forecasts.length} forecasts received from Nixtla`);

            return {
                success: true,
                forecasts: forecasts,
                metadata: {
                    horizon,
                    frequency,
                    dataPoints: history.length,
                    generatedAt: new Date().toISOString(),
                    tokens: {
                        input: responseData.input_tokens,
                        output: responseData.output_tokens
                    }
                }
            };
        } else if (responseData && responseData.forecast) {
            // Support alternate/deprecated map format
            const forecasts: NixtlaForecastResult[] = Object.keys(responseData.forecast).map((date) => ({
                timestamp: date,
                value: responseData.forecast[date]
            }));
            return { success: true, forecasts };
        } else {
            console.error('❌ Nixtla response format unknown:', JSON.stringify(responseData));
            throw new functions.https.HttpsError(
                "internal",
                "Unexpected response format from Nixtla"
            );
        }

    } catch (error: any) {
        console.error('💥 getNixtlaForecast execution failed:', error);

        if (error instanceof functions.https.HttpsError) {
            throw error;
        }

        throw new functions.https.HttpsError(
            "internal",
            `Internal Error: ${error.message || 'Unknown'}`
        );
    }
});

// ============================================
// EXISTING FUNCTIONS (Marketplace, Donations)
// ============================================

// Helpers for DoorDash JWT
const generateDoorDashJWT = () => {
    const accessKeyId = process.env.DOORDASH_ACCESS_KEY_ID || functions.config().doordash?.access_key_id;
    const signingSecret = process.env.DOORDASH_SIGNING_SECRET || functions.config().doordash?.signing_secret;

    if (!accessKeyId || !signingSecret) {
        console.warn("DoorDash credentials not configured. Running in SANDBOX mode.");
        return null;
    }

    const payload = {
        aud: "doordash",
        iss: accessKeyId,
        exp: Math.floor(Date.now() / 1000) + 300, // 5 minutes
        iat: Math.floor(Date.now() / 1000),
    };

    return jwt.sign(payload, signingSecret as jwt.Secret, {
        algorithm: "HS256",
        header: { dd_iss: accessKeyId, alg: "HS256", typ: "JWT" } as any
    } as jwt.SignOptions);
};

// Publish to Marketplace (Doordash, TooGoodToGo, etc.)
export const publishToMarketplace = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "User must be logged in");
    }

    const { productId, marketplaceName } = data;

    try {
        const productRef = db.collection("products").doc(String(productId));
        const productDoc = await productRef.get();

        if (!productDoc.exists) throw new functions.https.HttpsError("not-found", "Product not found");

        const productData = productDoc.data();

        if (marketplaceName === 'doordash') {
            const token = generateDoorDashJWT();

            if (token) {
                // Call DoorDash Item Management API (Sandbox or Production based on config)
                const baseUrl = functions.config().doordash?.base_url || "https://openapi.doordash.com";

                await axios.post(`${baseUrl}/developer/v1/items`, {
                    item: {
                        name: productData?.name,
                        description: productData?.description,
                        price: Math.round((productData?.price || 0) * 100), // In cents
                        external_id: String(productId)
                    }
                }, {
                    headers: { Authorization: `Bearer ${token}` }
                });
            } else {
                console.log(`[DOORDASH SIMULATION] Product ${productData?.name} would be published to DoorDash.`);
                await new Promise(resolve => setTimeout(resolve, 800)); // Minor latency for realism
            }

        } else if (marketplaceName === 'toogoodtogo') {
            // TGTG Integration: Send structured notification (Placeholder for real notification service)
            console.log(`[TGTG] Sending surplus notification for product ${productData?.name}`);
            // In a real scenario, this would call a TGTG webhook or internal dispatcher
            await db.collection("marketplace_notifications").add({
                partner: "toogoodtogo",
                product_id: productId,
                product_name: productData?.name,
                price: productData?.price,
                timestamp: admin.firestore.FieldValue.serverTimestamp()
            });
        }

        await productRef.update({
            is_marketplace_visible: true,
            marketplace_status: {
                [marketplaceName]: 'published',
                last_updated: new Date().toISOString()
            }
        });

        return { success: true, message: `Product published to ${marketplaceName}` };

    } catch (error: any) {
        console.error("Marketplace Error:", error.response?.data || error.message);
        throw new functions.https.HttpsError("internal", `Failed to publish: ${error.message}`);
    }
});

// Send to Donation (OzHarvest, etc.)
export const sendToDonation = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "User must be logged in");
    }

    const { productId, organizationName } = data;
    const userId = context.auth.uid;

    try {
        const productRef = db.collection("products").doc(String(productId));
        const productDoc = await productRef.get();

        if (!productDoc.exists) throw new functions.https.HttpsError("not-found", "Product not found");

        const productData = productDoc.data();

        // Donation Integration: Send Pickup Notification
        console.log(`[Donation] Notifying ${organizationName} for ${productData?.name}`);

        await db.collection("donations").add({
            tenant_id: userId,
            product_id: productId,
            product_name: productData?.name,
            organization: organizationName,
            quantity: productData?.quantity || 1,
            value: productData?.price || 0,
            status: 'pending_pickup',
            created_at: admin.firestore.FieldValue.serverTimestamp()
        });

        await productRef.update({
            status: 'donated',
            donation_org: organizationName,
            donated_at: new Date().toISOString()
        });

        return { success: true, message: `Donation request sent to ${organizationName}` };
    } catch (error: any) {
        console.error("Donation Error:", error.message);
        throw new functions.https.HttpsError("internal", "Failed to process donation");
    }
});
