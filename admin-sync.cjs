
const admin = require('firebase-admin');
const https = require('https');
const fs = require('fs');

const serviceAccount = JSON.parse(fs.readFileSync('./python-forecasting-worker/service-account.json', 'utf8'));

if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
}

const db = admin.firestore();

function squareRequest(token) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'connect.squareup.com',
            port: 443,
            path: '/v2/catalog/list?types=ITEM',
            method: 'GET',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Square-Version': '2024-12-18',
                'Content-Type': 'application/json'
            }
        };

        const req = https.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => { data += chunk; });
            res.on('end', () => {
                if (res.statusCode >= 200 && res.statusCode < 300) {
                    resolve(JSON.parse(data));
                } else {
                    reject(new Error('Square API Error: ' + res.statusCode + ' ' + data));
                }
            });
        });

        req.on('error', (e) => { reject(e); });
        req.end();
    });
}

async function syncSquare(userId) {
    console.log('--- Starting Square Sync (NO-DEP) for User: ' + userId + ' ---');
    try {
        const intRef = db.collection('integrations').doc(userId);
        const intSnap = await intRef.get();

        if (!intSnap.exists) {
            console.error('No integrations found for user ' + userId);
            process.exit(1);
        }

        const data = intSnap.data();
        const square = data.square;

        if (!square || !square.connected) {
            console.error('Square not connected for this user');
            process.exit(1);
        }

        console.log('Fetching products from Square API...');
        const responseData = await squareRequest(square.access_token);

        const products = responseData.objects || [];
        console.log('Found ' + products.length + ' objects in Square.');

        let count = 0;
        for (const item of products) {
            if (item.type === 'ITEM') {
                const itemData = item.item_data;
                const variations = itemData.variations || [];
                const variation = variations[0]?.item_variation_data;
                const priceValue = variation?.price_money?.amount ? (Number(variation.price_money.amount) / 100) : 0;

                await db.collection('products').add({
                    tenant_id: userId,
                    user_id: userId,
                    product_name: itemData.name || 'Unnamed Item',
                    name: itemData.name || 'Unnamed Item',
                    description: itemData.description || '',
                    price: priceValue,
                    stock_quantity: 100,
                    quantity: 100,
                    category: itemData.category_id || 'Square Import',
                    brand: 'Square',
                    expiration_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
                    expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
                    sku: variation?.sku || item.id,
                    created_at: admin.firestore.FieldValue.serverTimestamp(),
                    source: 'square'
                });
                count++;
            }
        }

        await intRef.update({
            'square.lastSync': new Date().toISOString()
        });

        console.log('✅ Synchronized ' + count + ' products successfully.');
    } catch (e) {
        console.error('❌ Sync failed:', e.message);
    }
}

const TARGET_USER_ID = '6725650e-deb2-4c9f-b033-9d3063036f7d';
syncSquare(TARGET_USER_ID);
