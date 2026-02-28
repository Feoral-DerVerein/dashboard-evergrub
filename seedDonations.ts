import { initializeApp } from "firebase/app";
import { getFirestore, collection, addDoc, getDocs, query, where, writeBatch } from "firebase/firestore";
import * as dotenv from 'dotenv';
dotenv.config();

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

async function clearHistory(uid: string) {
    console.log(`Clearing history for ${uid}...`);
    const q = query(
        collection(db, "donations"),
        where("tenant_id", "==", uid)
    );
    const snapshot = await getDocs(q);
    if (snapshot.empty) return;

    // Process in chunks of 450
    const chunkSize = 450;
    const chunks = [];
    for (let i = 0; i < snapshot.docs.length; i += chunkSize) {
        chunks.push(snapshot.docs.slice(i, i + chunkSize));
    }

    for (const chunk of chunks) {
        const batch = writeBatch(db);
        chunk.forEach((docSnap) => batch.delete(docSnap.ref));
        await batch.commit();
    }
    console.log(`Cleared ${snapshot.size} history items for ${uid}`);
}

async function seed() {
    console.log("Starting seed process...");

    // Get all products to figure out what tenants exist
    const snapshot = await getDocs(collection(db, 'products'));
    const products = snapshot.docs.map(d => ({ id: d.id, ...d.data() as any }));

    if (products.length === 0) {
        console.error("No products found.");
        return;
    }

    const productsByTenant = products.reduce((acc, p) => {
        const tenant = p.tenant_id || 'demo-user';
        if (!acc[tenant]) acc[tenant] = [];
        acc[tenant].push(p);
        return acc;
    }, {} as Record<string, any[]>);

    console.log(`Found ${products.length} products across ${Object.keys(productsByTenant).length} tenants.`);

    const ngos = ['Banc dels Aliments', 'Cáritas', 'Cruz Roja', 'Comedor Social El Pan'];

    for (const [tenant_id, tenantProducts] of Object.entries(productsByTenant)) {
        await clearHistory(tenant_id);

        console.log(`Seeding 15 donations for tenant: ${tenant_id}...`);
        for (let i = 0; i < 15; i++) {
            const p = tenantProducts[Math.floor(Math.random() * tenantProducts.length)];
            const ngo = ngos[Math.floor(Math.random() * ngos.length)];
            const qty = Math.floor(Math.random() * 20) + 5;

            await addDoc(collection(db, "donations"), {
                tenant_id: tenant_id,
                product_id: p.id,
                quantity: qty,
                ngo: ngo,
                pickup_time: new Date().toISOString(),
                observations: `${p.name || p.product_name || 'Producto'} - Donación generada automática`,
                status: 'completed',
                value_eur: Number((qty * (p.price || 1.95)).toFixed(2)),
                kg: qty * 0.5,
                expiration_date: p.expiration_date || new Date().toISOString(),
                created_at: new Date(Date.now() - Math.random() * 10 * 24 * 60 * 60 * 1000).toISOString(),
                updated_at: new Date().toISOString(),
                action_type: 'early_proposal',
                availability_start: null,
                availability_end: null,
                storage_conditions: 'dry',
                destination_type: 'auto_fesbal',
                document_url: null
            });
        }
    }

    console.log('Seed completed successfully!');
    process.exit(0);
}

seed().catch(err => {
    console.error(err);
    process.exit(1);
});
