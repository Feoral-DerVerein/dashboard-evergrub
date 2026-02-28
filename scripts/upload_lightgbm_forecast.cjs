/**
 * Upload LightGBM forecast results to Firestore using Firebase Web SDK.
 * This script reads forecast_results.json and uploads it to
 * the `lightgbm_forecasts/demo-user` document.
 */
const { initializeApp } = require("firebase/app");
const { getFirestore, doc, setDoc, serverTimestamp } = require("firebase/firestore");
const fs = require("fs");
const path = require("path");

const firebaseConfig = {
    apiKey: "AIzaSyBXBv2ZSiSJyFhz8Bl6UCZAD7FXGjk-oMM",
    authDomain: "negentropyai.firebaseapp.com",
    projectId: "negentropyai",
    storageBucket: "negentropyai.firebasestorage.app",
    messagingSenderId: "911931944062",
    appId: "1:911931944062:web:a8b2ca821c9efca0313c2f",
    measurementId: "G-BKJVW1CYEF"
};

async function main() {
    console.log("🚀 Initializing Firebase...");
    const app = initializeApp(firebaseConfig);
    const db = getFirestore(app);

    // Read forecast JSON
    const jsonPath = path.join(__dirname, "forecast_results.json");
    if (!fs.existsSync(jsonPath)) {
        console.error("❌ forecast_results.json not found! Run sales_forecast_lightgbm.py first.");
        process.exit(1);
    }

    const productResults = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));
    const products = Object.keys(productResults);
    console.log(`📦 Products to upload: ${products.join(", ")}`);

    const payload = {
        updated_at: new Date().toISOString(),
        products: productResults,
        summary: `Daily forecast for ${products.length} products. 90 days history + 14 days forecast.`
    };

    console.log("📤 Uploading to Firestore: lightgbm_forecasts/demo-user...");
    await setDoc(doc(db, "lightgbm_forecasts", "demo-user"), payload);
    console.log("✅ Upload complete!");

    for (const name of products) {
        const data = productResults[name];
        console.log(`   - ${name}: ${data.historical.length} hist + ${data.forecast.length} forecast points, RMSE=${data.rmse.toFixed(2)}`);
    }

    process.exit(0);
}

main().catch((err) => {
    console.error("❌ Error:", err);
    process.exit(1);
});
