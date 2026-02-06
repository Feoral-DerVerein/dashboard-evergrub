/**
 * Script to generate forecast data for all products
 * This populates the 'forecasts' collection in Firestore
 * Run with: node generate-forecasts.js
 */

import { initializeApp } from 'firebase/app';
import { getFirestore, collection, query, where, getDocs, addDoc, deleteDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';

// Firebase configuration (from your .env.local)
const firebaseConfig = {
    apiKey: "AIzaSyBXBv2ZSiSJyFhz8Bl6UCZAD7FXGjk-oMM",
    authDomain: "negentropyai.firebaseapp.com",
    projectId: "negentropyai",
    storageBucket: "negentropyai.firebasestorage.app",
    messagingSenderId: "911931944062",
    appId: "1:911931944062:web:a8b2ca821c9efca0313c2f"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// Your credentials
const EMAIL = 'fe@gmail.com';
const PASSWORD = 'fe123456';

/**
 * Generate a 7-day forecast for a product based on historical average
 */
function generateForecast(productName, avgDailyDemand) {
    const forecast = [];
    const today = new Date();

    for (let i = 1; i <= 7; i++) {
        const forecastDate = new Date(today);
        forecastDate.setDate(today.getDate() + i);

        // Add some variance (+/- 20%)
        const variance = (Math.random() * 0.4) - 0.2; // -20% to +20%
        const value = Math.max(1, Math.round(avgDailyDemand * (1 + variance)));

        forecast.push({
            date: forecastDate.toISOString(),
            value: value,
            confidence: 0.85
        });
    }

    return forecast;
}

/**
 * Calculate average daily demand from sales data
 */
async function getAverageDailyDemand(productName, tenantId) {
    // Simplified: just get recent sales for this tenant, filter in-memory
    const salesQuery = query(
        collection(db, 'sales'),
        where('tenant_id', '==', tenantId)
    );

    const salesSnapshot = await getDocs(salesQuery);

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    let totalQuantity = 0;
    let count = 0;

    salesSnapshot.forEach(doc => {
        const data = doc.data();
        const items = data.items || [];

        // Check if sale is within last 30 days
        const saleDate = data.timestamp?.toDate();
        if (saleDate && saleDate >= thirtyDaysAgo) {
            items.forEach(item => {
                if (item.product_name === productName) {
                    totalQuantity += item.quantity || 0;
                    count++;
                }
            });
        }
    });

    // Return average daily demand (default to 8 if no data)
    return count > 0 ? Math.ceil(totalQuantity / 30) : 8;
}

/**
 * Main function to generate forecasts for all products
 */
async function generateForecasts() {
    try {
        // Step 1: Sign in
        console.log('🔐 Signing in...');
        const userCredential = await signInWithEmailAndPassword(auth, EMAIL, PASSWORD);
        const user = userCredential.user;
        const TENANT_ID = user.uid;

        console.log('✅ Signed in as:', user.email);
        console.log('👤 Tenant ID:', TENANT_ID);

        // Step 2: Get all products
        console.log('\n🚀 Starting forecast generation...');

        const productsQuery = query(
            collection(db, 'products'),
            where('tenant_id', '==', TENANT_ID)
        );

        const productsSnapshot = await getDocs(productsQuery);

        if (productsSnapshot.empty) {
            console.log('❌ No products found for tenant:', TENANT_ID);
            return;
        }

        console.log(`📦 Found ${productsSnapshot.size} products`);

        // Step 3: Clear existing forecasts
        console.log('\n🧹 Clearing old forecasts...');
        const oldForecastsQuery = query(
            collection(db, 'forecasts'),
            where('tenant_id', '==', TENANT_ID)
        );

        const oldForecasts = await getDocs(oldForecastsQuery);

        for (const doc of oldForecasts.docs) {
            await deleteDoc(doc.ref);
        }
        console.log(`✅ Deleted ${oldForecasts.size} old forecasts`);

        // Step 4: Generate new forecasts
        console.log('\n📊 Generating new forecasts...\n');
        let generatedCount = 0;

        for (const doc of productsSnapshot.docs) {
            const product = doc.data();
            const productName = product.name || product.product_name;

            if (!productName) {
                console.log('⚠️  Skipping product without name:', doc.id);
                continue;
            }

            // Get average daily demand from sales
            const avgDailyDemand = await getAverageDailyDemand(productName, TENANT_ID);

            // Generate 7-day forecast
            const forecast = generateForecast(productName, avgDailyDemand);

            // Save to Firestore
            const forecastDoc = {
                tenant_id: TENANT_ID,
                productName: productName,
                productId: doc.id,
                forecast: forecast,
                generatedAt: serverTimestamp(),
                model: 'fallback',
                avgDailyDemand: avgDailyDemand
            };

            await addDoc(collection(db, 'forecasts'), forecastDoc);
            generatedCount++;

            console.log(`✅ ${generatedCount.toString().padStart(2, '0')}. ${productName.padEnd(30, ' ')} → avg: ${avgDailyDemand}/day`);
        }

        console.log('\n🎉 Forecast generation complete!');
        console.log(`📊 Generated ${generatedCount} forecasts`);
        console.log('\n💡 Next steps:');
        console.log('   1. Reload your dashboard (F5)');
        console.log('   2. Check the "Motor de Precios" card');
        console.log('   3. You should now see % impact data!\n');

    } catch (error) {
        console.error('❌ Error generating forecasts:', error.message || error);
    } finally {
        process.exit(0);
    }
}

// Run the script
generateForecasts();
