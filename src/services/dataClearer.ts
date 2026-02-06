import { db } from "@/lib/firebase";
import { collection, query, where, getDocs, deleteDoc, writeBatch, doc } from "firebase/firestore";

export const clearUserData = async (userId: string) => {
    if (!userId) throw new Error("User ID required");

    const batchSize = 400; // Batch limit is 500
    const collectionsToClear = ["sales", "products", "inventory", "notifications", "sales_prediction"];

    // 1. Clear generic collections where userId is a field
    for (const colName of collectionsToClear) {
        try {
            const q = query(collection(db, colName), where("userId", "==", userId));
            const snapshot = await getDocs(q);

            console.log(`[DataClearer] Found ${snapshot.size} docs in ${colName}`);

            const chunks = [];
            for (let i = 0; i < snapshot.docs.length; i += batchSize) {
                chunks.push(snapshot.docs.slice(i, i + batchSize));
            }

            for (const chunk of chunks) {
                const batch = writeBatch(db);
                chunk.forEach(doc => {
                    batch.delete(doc.ref);
                });
                await batch.commit();
            }
        } catch (error: any) {
            console.warn(`[DataClearer] Failed to clear collection ${colName}:`, error);
            // Don't throw, try next collection
            if (error?.code === 'failed-precondition') {
                throw new Error(`Falta un índice en Firestore para: ${colName}. Revisa la consola.`);
            }
        }
    }

    // 2. Clear user-specific integration doc
    try {
        await deleteDoc(doc(db, "integrations", userId));
    } catch (e) {
        // Ignore if not exists
    }

    return true;
};
