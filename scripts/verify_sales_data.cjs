const admin = require('firebase-admin');
const path = require('path');

// Try to locate service account
const serviceAccountPath = path.join(__dirname, '../python-forecasting-worker/service-account.json');

try {
    const serviceAccount = require(serviceAccountPath);
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
} catch (e) {
    console.error("Could not load service-account.json from python-forecasting-worker. Trying default credential...");
    admin.initializeApp();
}

const db = admin.firestore();

async function verifySales() {
    try {
        const stringDate = '2026-01-01'; // Filtering for the new data
        // const snapshot = await db.collection('sales').orderBy('sale_date', 'desc').limit(5).get();
        const snapshot = await db.collection('sales').get();

        console.log(`\n📊 Total Sales Documents: ${snapshot.size}`);

        if (snapshot.size === 0) {
            console.log("❌ No sales found!");
            return;
        }

        console.log("\n🔍 Last 5 Sales Uploaded:");
        const docs = snapshot.docs.slice(0, 5); // Just take first 5 from the pile (if not ordered)

        docs.forEach(doc => {
            const data = doc.data();
            // Handle date formatting
            let dateStr = 'N/A';
            if (data.sale_date && data.sale_date.toDate) {
                dateStr = data.sale_date.toDate().toISOString().split('T')[0];
            } else if (data.sale_date) {
                dateStr = data.sale_date;
            }

            console.log(`- [${dateStr}] Product: ${data.product_name || data.name} | Qty: ${data.quantity} | Total: ${data.total_price || data.amount}€`);
        });

    } catch (error) {
        console.error("Error confirming sales:", error);
    }
}

verifySales();
