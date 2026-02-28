const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');

// 1. Initialize Firebase Admin
try {
    const serviceAccountPath = path.join(__dirname, '../python-forecasting-worker/service-account.json');

    if (!fs.existsSync(serviceAccountPath)) {
        console.error("❌ Service account file not found at:", serviceAccountPath);
        process.exit(1);
    }

    const serviceAccount = require(serviceAccountPath);

    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });

    console.log("✅ Firebase Admin initialized.");
} catch (error) {
    console.error("❌ Error initializing Firebase Admin:", error);
    process.exit(1);
}

const db = admin.firestore();

// 2. Read Forecast JSON
const jsonPath = path.join(__dirname, 'forecast_results.json');
if (!fs.existsSync(jsonPath)) {
    console.error("❌ Forecast JSON not found. Run the python script first.");
    process.exit(1);
}

const rawData = fs.readFileSync(jsonPath, 'utf8');
const productResults = JSON.parse(rawData);
const productCount = Object.keys(productResults).length;

console.log(`📦 Loaded forecast for ${productCount} products from JSON.`);

// 3. Upload to Firestore
async function upload() {
    try {
        const docRef = db.collection('lightgbm_forecasts').doc('demo-user');

        await docRef.set({
            updated_at: admin.firestore.FieldValue.serverTimestamp(),
            products: productResults,
            summary: `Daily forecast for ${productCount} products (aggregated via Node.js).`
        });

        console.log("🚀 Successfully uploaded to Firestore: lightgbm_forecasts/demo-user");
        process.exit(0);
    } catch (error) {
        console.error("❌ Error uploading to Firestore:", error);
        process.exit(1);
    }
}

upload();
