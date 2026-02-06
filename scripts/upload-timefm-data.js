
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, doc, writeBatch } from 'firebase/firestore';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// CSV Path (Adjusted to point to python-forecasting-worker/generated_timefm_data)
const DATA_DIR = path.join(__dirname, '../python-forecasting-worker/generated_timefm_data');

// Firebase Config
const firebaseConfig = {
    apiKey: process.env.VITE_FIREBASE_API_KEY,
    authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.VITE_FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// Simple CSV Parser
function parseCSV(filePath) {
    const content = fs.readFileSync(filePath, 'utf-8');
    const lines = content.trim().split('\n');
    const headers = lines[0].split(',').map(h => h.trim());
    
    return lines.slice(1).map(line => {
        const values = line.split(','); // Assumes no commas in values!
        const obj = {};
        headers.forEach((h, i) => {
            obj[h] = values[i] ? values[i].trim() : '';
        });
        return obj;
    });
}

async function uploadData() {
    console.log('🚀 Starting Client-Side Data Upload...');
    
    const email = process.argv[2];
    const password = process.argv[3];
    
    if (!email || !password) {
        console.error('❌ Error: Email and Password required.');
        console.log('Usage: node scripts/upload-timefm-data.js <email> <password>');
        process.exit(1);
    }

    try {
        console.log(`🔐 Authenticating as ${email}...`);
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const userId = userCredential.user.uid;
        console.log(`✅ Authenticated! User ID: ${userId}`);

        // --- 1. Products ---
        console.log('\n📦 Uploading Products...');
        const salesData = parseCSV(path.join(DATA_DIR, 'sales_daily.csv'));
        // Extract unique SKUs
        const productsMap = new Map();
        salesData.forEach(row => {
             if (!productsMap.has(row.sku_id)) {
                 let category = 'Unknown';
                 if (row.sku_id.includes('FRESH')) category = 'frescos'; // Lowercase specific to app logic?
                 else if (row.sku_id.includes('CHILLED')) category = 'refrigerados';
                 else if (row.sku_id.includes('DRY')) category = 'secos';
                 
                 productsMap.set(row.sku_id, {
                     sku: row.sku_id,
                     name: `Producto ${row.sku_id}`,
                     product_name: `Producto ${row.sku_id}`, // Duplicate for compatibility
                     category: category, 
                     price: parseFloat(row.price),
                     tenant_id: userId,
                     status: 'active',
                     created_at: new Date().toISOString()
                 });
             }
        });
        
        await batchUpload('products', Array.from(productsMap.values()), userId, 'sku'); // Use SKU as Doc ID

        // --- 2. Inventory Batches ---
        console.log('\n🏭 Uploading Inventory Batches...');
        const expiryData = parseCSV(path.join(DATA_DIR, 'expiry_lots.csv'));
        const batches = expiryData.map(row => {
            const remaining = parseInt(row.remaining_units);
            return {
                id: row.lot_id, // For Doc ID
                sku: row.sku_id,
                product_id: row.sku_id, // Link by SKU
                product_name: `Producto ${row.sku_id}`,
                initial_quantity: parseInt(row.initial_units),
                current_quantity: remaining,
                reception_date: row.received_date,
                expiration_date: row.expiry_date,
                tenant_id: userId,
                status: remaining > 0 ? 'active' : 'consumed',
                created_at: new Date(row.received_date).toISOString()
            };
        });
        await batchUpload('inventory_batches', batches, userId, 'id');

        // --- 3. Sales ---
        console.log('\n💰 Uploading Sales...');
        // Filter out zero sales
        const sales = salesData.filter(r => parseInt(r.units_sold) > 0).map(row => {
            const units = parseInt(row.units_sold);
            const price = parseFloat(row.price);
            const total = parseFloat(row.revenue);
            const date = new Date(row.date);
            
            return {
                tenant_id: userId,
                sale_date: date.toISOString(),
                created_at: date.toISOString(),
                total_price: total,
                amount: total,
                status: 'completed',
                payment_method: 'cash',
                items_count: units,
                items: [{
                    sku: row.sku_id,
                    product_id: row.sku_id,
                    name: `Producto ${row.sku_id}`,
                    quantity: units,
                    price: price,
                    total: total
                }]
            };
        });
        await batchUpload('sales', sales, userId);

        console.log('\n✨ Upload Complete!');
        process.exit(0);
        
    } catch (error) {
        console.error('❌ Upload Failed:', error.message);
        process.exit(1);
    }
}

async function batchUpload(collectionName, data, userId, idField = null) {
    const BATCH_SIZE = 450; // Safety margin
    console.log(`   Processing ${data.length} items for ${collectionName}...`);
    
    for (let i = 0; i < data.length; i += BATCH_SIZE) {
        const batch = writeBatch(db);
        const chunk = data.slice(i, i + BATCH_SIZE);
        
        chunk.forEach(item => {
            let docRef;
            if (idField && item[idField]) {
                docRef = doc(db, collectionName, item[idField]);
            } else {
                docRef = doc(collection(db, collectionName));
            }
            batch.set(docRef, item);
        });
        
        await batch.commit();
        process.stdout.write('.');
    }
    console.log(` Done.`);
}

uploadData();
