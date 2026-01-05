
const admin = require('firebase-admin');
const fs = require('fs');

const serviceAccount = JSON.parse(fs.readFileSync('./python-forecasting-worker/service-account.json', 'utf8'));

if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
}

const db = admin.firestore();

async function mockSync(userId) {
    console.log('--- Generating Mock Square Sync for User: ' + userId + ' ---');
    try {
        const mockProducts = [
            { name: 'Organic Coffee Beans', price: 18.50, category: 'Beverages', sku: 'SQ-COF-001' },
            { name: 'Artisan Sourdough', price: 6.00, category: 'Bakery', sku: 'SQ-BAK-002' },
            { name: 'House Blend Tea', price: 12.00, category: 'Beverages', sku: 'SQ-TEA-003' },
            { name: 'Chocolate Croissant', price: 4.50, category: 'Bakery', sku: 'SQ-BAK-004' },
            { name: 'Fresh Avocado (Bulk)', price: 25.00, category: 'Produce', sku: 'SQ-PRO-005' }
        ];

        let count = 0;
        for (const item of mockProducts) {
            await db.collection('products').add({
                tenant_id: userId,
                user_id: userId,
                product_name: item.name,
                name: item.name,
                description: 'Imported from Square POS',
                price: item.price,
                stock_quantity: 50,
                quantity: 50,
                category: item.category,
                brand: 'Square',
                expiration_date: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
                expiryDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
                sku: item.sku,
                created_at: admin.firestore.FieldValue.serverTimestamp(),
                source: 'square',
                is_marketplace_visible: false
            });
            count++;
        }

        console.log('✅ Success! Inserted ' + count + ' products for ' + userId);
    } catch (e) {
        console.error('❌ Error:', e.message);
    }
}

const TARGET_USER_ID = '6725650e-deb2-4c9f-b033-9d3063036f7d';
mockSync(TARGET_USER_ID);
