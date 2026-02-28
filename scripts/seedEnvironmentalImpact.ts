
import { initializeApp } from "firebase/app";
import {
    getFirestore,
    collection,
    query,
    where,
    getDocs,
    doc,
    updateDoc,
    setDoc,
    serverTimestamp
} from "firebase/firestore";
import * as dotenv from "dotenv";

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

const userId = "demo-user";

const environmentalProducts = [
    {
        name: "Manzana Golden (Almellet - Lleida)",
        price: 2.5,
        quantity: 150,
        category: "Fruta",
        distance_km: 150,
        transport_type: "local",
        certification: "ecológico",
        unit_weight_kg: 0.2,
        product_category_impact: "produce",
        tenant_id: userId
    },
    {
        name: "Yogur Natural (Danone - Francia)",
        price: 1.2,
        quantity: 80,
        category: "Lácteos",
        distance_km: 650,
        transport_type: "truck",
        certification: "convencional",
        unit_weight_kg: 0.125,
        product_category_impact: "dairy",
        tenant_id: userId
    },
    {
        name: "Leche Desnatada (Pascual - Segovia)",
        price: 1.1,
        quantity: 200,
        category: "Lácteos",
        distance_km: 580,
        transport_type: "truck",
        certification: "convencional",
        unit_weight_kg: 1.03,
        product_category_impact: "dairy",
        tenant_id: userId
    },
    {
        name: "Zanahoria Ecológica (Km 0)",
        price: 1.8,
        quantity: 100,
        category: "Verdura",
        distance_km: 45,
        transport_type: "local",
        certification: "ecológico",
        unit_weight_kg: 0.15,
        product_category_impact: "produce",
        tenant_id: userId
    }
];

async function seed() {
    console.log("🌱 Seeding environmental data...");
    const productsRef = collection(db, "products");

    for (const p of environmentalProducts) {
        // Check if product exists by name for this user
        const q = query(productsRef, where("tenant_id", "==", userId), where("name", "==", p.name));
        const snap = await getDocs(q);

        if (snap.empty) {
            console.log(`Adding new product: ${p.name}`);
            const newDoc = doc(productsRef);
            await setDoc(newDoc, {
                ...p,
                created_at: new Date().toISOString()
            });
        } else {
            console.log(`Updating existing product: ${p.name}`);
            const docId = snap.docs[0].id;
            await updateDoc(doc(db, "products", docId), {
                ...p,
                updated_at: new Date().toISOString()
            });
        }
    }
    console.log("✅ Seeding complete!");
    process.exit(0);
}

seed().catch(console.error);
