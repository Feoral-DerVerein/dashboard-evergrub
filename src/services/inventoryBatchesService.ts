import { db } from "@/lib/firebase";
import { collection, query, where, getDocs, addDoc, updateDoc, doc, orderBy, limit } from "firebase/firestore";

export interface InventoryBatch {
    id: string;
    product_id: string;
    sku?: string;
    expiration_date: string;
    reception_date: string;
    initial_quantity: number;
    current_quantity: number;
    supplier?: string;
    status: 'active' | 'consumed' | 'expired';
}

export const inventoryBatchesService = {
    // 1. Get Batches for a Product (Sorted by Expiration - FEFO)
    async getBatchesByProduct(productId: string): Promise<InventoryBatch[]> {
        try {
            const q = query(
                collection(db, "inventory_batches"),
                where("product_id", "==", productId),
                where("status", "==", "active")
                // orderBy("expiration_date", "asc") -- Removed to avoid needing a composite index
            );
            const snapshot = await getDocs(q);
            const batches = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as InventoryBatch));

            // Sort in memory instead
            return batches.sort((a, b) => a.expiration_date.localeCompare(b.expiration_date));
        } catch (error) {
            console.error("Error fetching batches:", error);
            return [];
        }
    },

    // 2. Add New Batch (Reception)
    async addBatch(batchData: Omit<InventoryBatch, 'id'>): Promise<string> {
        try {
            const docRef = await addDoc(collection(db, "inventory_batches"), batchData);
            return docRef.id;
        } catch (error) {
            console.error("Error adding batch:", error);
            throw error;
        }
    },

    // 3. Process Sale (FEFO Deduction)
    // This logic automatically deducts from the oldest batch
    async processSale(productId: string, quantitySold: number): Promise<void> {
        try {
            let remainingToDeduct = quantitySold;
            const batches = await this.getBatchesByProduct(productId); // Already sorted by FEFO

            for (const batch of batches) {
                if (remainingToDeduct <= 0) break;

                const deductAmount = Math.min(batch.current_quantity, remainingToDeduct);
                const newQuantity = batch.current_quantity - deductAmount;
                const newStatus = newQuantity === 0 ? 'consumed' : 'active';

                await updateDoc(doc(db, "inventory_batches", batch.id), {
                    current_quantity: newQuantity,
                    status: newStatus
                });

                remainingToDeduct -= deductAmount;
            }
        } catch (error) {
            console.error("Error processing batch sale:", error);
        }
    }
};
