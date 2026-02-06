
import { db, auth } from '../lib/firebase';
import { collection, query, where, getDocs, deleteDoc, doc, writeBatch } from 'firebase/firestore';

export async function removeDuplicateProducts() {
    const user = auth.currentUser;
    if (!user) {
        console.error("❌ No active user found. Please log in.");
        return;
    }

    console.log(`🔍 Checking for duplicates for user: ${user.uid}...`);

    try {
        const q = query(collection(db, 'products'), where('tenant_id', '==', user.uid));
        const snapshot = await getDocs(q);

        const products = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        console.log(`📦 Total products found: ${products.length}`);

        const productMap = new Map();
        const duplicates = [];

        products.forEach(p => {
            const name = (p.name || p.product_name || '').trim().toLowerCase();
            if (!name) return;

            if (productMap.has(name)) {
                duplicates.push(p);
            } else {
                productMap.set(name, p);
            }
        });

        if (duplicates.length === 0) {
            console.log("✅ No duplicates found.");
            return "No duplicates found";
        }

        console.log(`⚠️ Found ${duplicates.length} duplicate products. Deleting...`);

        // Batch delete
        const batch = writeBatch(db);
        duplicates.forEach(p => {
            const ref = doc(db, 'products', p.id);
            batch.delete(ref);
        });

        await batch.commit();
        console.log(`✅ Successfully deleted ${duplicates.length} duplicate products.`);
        return `Deleted ${duplicates.length} duplicates`;

    } catch (error) {
        console.error("❌ Error removing duplicates:", error);
        return "Error: " + error.message;
    }
}

// Attach to window for easier console access if needed
window.removeDuplicateProducts = removeDuplicateProducts;
