
import { db, auth } from '../lib/firebase';
import { collection, query, where, getDocs, deleteDoc, doc, writeBatch } from 'firebase/firestore';

export async function clearDatabase() {
    const user = auth.currentUser;
    if (!user) {
        console.error("❌ No active user found. Please log in.");
        return "Error: No user";
    }

    console.log(`🗑️ CLEARING DATABASE for user: ${user.uid}...`);
    const collections = ['sales', 'products', 'inventory_batches', 'donations', 'forecasts', 'marketplace_notifications', 'pos_sync_sales'];

    try {
        let totalDeleted = 0;

        for (const colName of collections) {
            console.log(`   Scanning ${colName}...`);
            const q = query(collection(db, colName), where('tenant_id', '==', user.uid));
            const snapshot = await getDocs(q);

            if (!snapshot.empty) {
                const batch = writeBatch(db);
                let batchCount = 0;

                snapshot.docs.forEach(doc => {
                    batch.delete(doc.ref);
                    batchCount++;
                    totalDeleted++;
                });

                await batch.commit();
                console.log(`   ✅ Deleted ${batchCount} items from ${colName}`);
            }
        }

        console.log(`✨ Database cleared! Total items removed: ${totalDeleted}`);
        alert(`Base de datos limpiada. ${totalDeleted} elementos eliminados.`);
        return `Cleared ${totalDeleted} items`;

    } catch (error) {
        console.error("❌ Error clearing database:", error);
        return "Error: " + error.message;
    }
}

window.clearDatabase = clearDatabase;
