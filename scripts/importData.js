
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, addDoc, getDocs, query, where, writeBatch } from 'firebase/firestore';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import * as fs from 'fs';
import * as path from 'path';
import * as XLSX from 'xlsx';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';

// Fix for __dirname in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load env vars from project root
dotenv.config({ path: path.join(__dirname, '../.env') });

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

const SEED_DIR = path.join(__dirname, '../seed_data');

async function importData() {
    console.log('🚀 Starting Bulk Data Import...');

    // 1. Authenticate
    const email = process.env.ADMIN_EMAIL || process.argv[2];
    const password = process.env.ADMIN_PASSWORD || process.argv[3];

    if (!email || !password) {
        console.error('❌ Error: Please provide email and password arguments or set ADMIN_EMAIL/ADMIN_PASSWORD in .env');
        console.log('Usage: npm run import-data -- <email> <password>');
        process.exit(1);
    }

    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const userId = userCredential.user.uid;
        console.log(`✅ Authenticated as: ${email} (${userId})\n`);

        // 2. Scan Directory
        if (!fs.existsSync(SEED_DIR)) {
            fs.mkdirSync(SEED_DIR);
            console.log(`Created directory: ${SEED_DIR}`);
            console.log('❌ No files found. Please drop .csv or .xlsx files in seed_data/ and try again.');
            return;
        }

        const files = fs.readdirSync(SEED_DIR).filter(f => !f.startsWith('.') && (f.endsWith('.csv') || f.endsWith('.xlsx') || f.endsWith('.xls')));

        if (files.length === 0) {
            console.log('⚠️ No compatible files found in seed_data/');
            return;
        }

        console.log(`found ${files.length} files: ${files.join(', ')}\n`);

        // 3. Process Each File
        for (const file of files) {
            await processFile(path.join(SEED_DIR, file), userId);
        }

        console.log('\n🎉 ALL DONE! Dashboard should now be populated.');

    } catch (error) {
        console.error('❌ Authentication failed:', error.message);
    }
}

async function processFile(filePath, userId) {
    const fileName = path.basename(filePath);
    console.log(`📂 Processing: ${fileName}...`);

    const workbook = XLSX.readFile(filePath);

    // Iterate through ALL sheets
    for (const sheetName of workbook.SheetNames) {
        console.log(`   📄 Checking sheet: "${sheetName}"`);
        const data = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);

        if (data.length === 0) {
            console.log('      ⚠️ Empty sheet, skipping.');
            continue;
        }

        const headers = Object.keys(data[0]).map(h => h.toLowerCase());
        console.log(`      Headers: ${headers.join(', ')}`);

        // DETECT TYPE
        if (headers.includes('fecha') && headers.includes('total') && headers.includes('producto')) {
            await importSales(data, userId, fileName);
        } else if (headers.includes('cantidad_actual') || headers.includes('fecha_caducidad')) {
            await importInventory(data, userId, fileName);
        } else if (headers.includes('valor_rescatado') || (headers.includes('cantidad_kg') && headers.includes('fecha'))) {
            await importDonations(data, userId, fileName);
        } else {
            console.log('      ❓ Unknown format. Skipping (could not match Sales, Inventory or Donations headers).');
        }
    }
}

async function importSales(data, userId, fileName) {
    console.log(`      ➡️ Importing SALES (${data.length} rows)`);
    const batchSize = 400;
    let batch = writeBatch(db);
    let count = 0;
    let totalImported = 0;

    for (const row of data) {
        const dateStr = parseDate(row.fecha || row.date);

        // NEW: Try to find cost to calculate real profit
        const unitCost = Number(row.costo_unitario || row.cost || row.costo || 0);
        const quantity = Number(row.cantidad || row.quantity || 1);
        const price = Number(row.precio_unitario || row.price || row.total);
        const total = Number(row.total || row.amount || 0);

        const totalCost = unitCost * quantity;
        const profit = (unitCost > 0) ? (total - totalCost) : (total * 0.3); // Fallback to 30%

        const sale = {
            tenant_id: userId,
            sale_date: dateStr,
            created_at: new Date().toISOString(),
            total_price: total,
            amount: total,
            profit: profit,
            source_file: fileName,
            items: [{
                name: row.producto || row.product_name || 'Unknown Product',
                category: row.categoria || row.category || 'General',
                quantity: quantity,
                price: price,
                cost: unitCost,
                total: total
            }]
        };

        const ref = doc(collection(db, 'sales'));
        batch.set(ref, sale);
        count++;

        if (count >= batchSize) {
            await batch.commit();
            totalImported += count;
            batch = writeBatch(db);
            count = 0;
        }
    }
    if (count > 0) {
        await batch.commit();
        totalImported += count;
    }
    console.log(`      ✅ Imported ${totalImported} sales records.`);
}

async function importInventory(data, userId, fileName) {
    console.log(`      ➡️ Importing INVENTORY (${data.length} rows)`);
    const batchSize = 200; // Safer conservative limit
    let batch = writeBatch(db);
    let count = 0;
    let totalImported = 0;

    for (const row of data) {
        const expDate = parseDate(row.fecha_caducidad || row.expiration_date);
        const name = row.producto || row.product_name || row.nombre_producto || 'Unknown';
        const sku = row.sku || generateSku(name);

        const inventoryBatch = {
            tenant_id: userId,
            product_name: name,
            sku: sku,
            initial_quantity: Number(row.cantidad_actual || row.quantity || 0),
            current_quantity: Number(row.cantidad_actual || row.quantity || 0),
            expiration_date: expDate,
            reception_date: parseDate(row.fecha_recepcion) || new Date().toISOString().split('T')[0],
            cost_unit: Number(row.costo_unitario || row.cost || 0),
            status: Number(row.cantidad_actual) > 0 ? 'active' : 'consumed',
            source_file: fileName,
            created_at: new Date().toISOString()
        };

        const batchRef = doc(collection(db, 'inventory_batches'));
        batch.set(batchRef, inventoryBatch);

        // Also create product for Waste Chart
        const prodRef = doc(collection(db, 'products'));
        const product = {
            tenant_id: userId,
            name: name,
            product_name: name,
            sku: sku,
            category: row.categoria || 'General',
            stock_quantity: Number(row.cantidad_actual || 0),
            expiration_date: expDate,
            price: Number(row.precio_venta || row.price || 0),
            status: 'active'
        };
        batch.set(prodRef, product);

        count += 2; // 2 writes per row
        if (count >= batchSize) {
            await batch.commit();
            totalImported += (count / 2);
            batch = writeBatch(db);
            count = 0;
        }
    }
    if (count > 0) {
        await batch.commit();
        totalImported += (count / 2);
    }
    console.log(`      ✅ Imported ${totalImported} inventory items.`);
}

async function importDonations(data, userId, fileName) {
    console.log(`      ➡️ Importing DONATIONS (${data.length} rows)`);
    const batchSize = 400;
    let batch = writeBatch(db);
    let count = 0;
    let totalImported = 0;

    for (const row of data) {
        const dateStr = parseDate(row.fecha || row.date);
        const name = row.producto || row.product_name || 'Generic Donation';
        const quantity = Number(row.cantidad_kg || row.quantity || 1);
        const value = Number(row.valor_rescatado || row.value || 0);

        const donation = {
            tenant_id: userId,
            donation_date: dateStr,
            created_at: new Date().toISOString(),
            status: 'completed',
            ngo_name: row.ngo || row.ong || 'Banco de Alimentos',
            total_items: 1,
            total_weight_kg: quantity,
            estimated_value: value,
            source_file: fileName,
            items: [{
                name: name,
                category: row.categoria || 'General',
                quantity: 1, // units? assume 1 unit of X kg
                weight_kg: quantity,
                value_eur: value
            }]
        };

        const ref = doc(collection(db, 'donations'));
        batch.set(ref, donation);
        count++;

        if (count >= batchSize) {
            await batch.commit();
            totalImported += count;
            batch = writeBatch(db);
            count = 0;
        }
    }
    if (count > 0) {
        await batch.commit();
        totalImported += count;
    }
    console.log(`      ✅ Imported ${totalImported} donations.`);
}

// Utils
function parseDate(val) {
    if (!val) return new Date().toISOString().split('T')[0];
    if (val instanceof Date) return val.toISOString().split('T')[0];
    if (typeof val === 'number') {
        const date = new Date(Math.round((val - 25569) * 86400 * 1000));
        return date.toISOString().split('T')[0];
    }
    return new Date(val).toISOString().split('T')[0];
}

function generateSku(name) {
    return name.substring(0, 3).toUpperCase() + '-' + Math.floor(Math.random() * 10000);
}

// Run
importData();
