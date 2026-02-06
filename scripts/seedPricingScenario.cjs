
const admin = require('firebase-admin');
require('dotenv').config();

// Initialize Firebase Admin
if (admin.apps.length === 0) {
    admin.initializeApp({
        projectId: process.env.VITE_FIREBASE_PROJECT_ID,
    });
}

const db = admin.firestore();
const DEMO_USER_ID = 'XqYEKiuiCePOuNPvvs86JJkq8BH2';

async function seedPricingScenario() {
    console.log('⚡ Seeding Pricing Scenario Data...');

    try {
        const productsRef = db.collection('products');
        const snapshot = await productsRef.where('userId', '==', DEMO_USER_ID).limit(20).get();

        if (snapshot.empty) {
            console.error('❌ No active products found for demo user.');
            return;
        }

        const products = [];
        snapshot.forEach(doc => products.push({ id: doc.id, ...doc.data() }));

        console.log(`Found ${products.length} products to potentially update.`);

        // Updates to apply
        const scenarios = [
            { days: 1, label: 'Donate Risk (1 day)' },
            { days: 3, label: 'Flash Sale (3 days)' },
            { days: 5, label: 'Discount (5 days)' },
            { days: 10, label: 'Watchlist (10 days)' },
            { days: 20, label: 'Safe (20 days)' }
        ];

        // Shuffle products to pick random ones
        const shuffled = products.sort(() => 0.5 - Math.random());
        const selected = shuffled.slice(0, 5);

        for (let i = 0; i < selected.length; i++) {
            const product = selected[i];
            const scenario = scenarios[i];

            const newExpiry = new Date();
            newExpiry.setDate(newExpiry.getDate() + scenario.days);

            // Update both fields to be safe due to schema inconsistency found
            await productsRef.doc(product.id).update({
                expiration_date: newExpiry.toISOString(),
                expiryDate: admin.firestore.Timestamp.fromDate(newExpiry),
                stock: 100, // Ensure stock for logic
                updated_at: new Date().toISOString()
            });

            console.log(`✅ Updated ${product.name} -> ${scenario.label} (${newExpiry.toISOString().split('T')[0]})`);
        }

        console.log('✨ Scenario seeding complete.');

    } catch (error) {
        console.error('Error seeding pricing scenario:', error);
    }
}

seedPricingScenario().then(() => process.exit());
