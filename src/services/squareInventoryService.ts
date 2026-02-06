import { db } from "@/lib/firebase";
import { collection, query, where, getDocs, addDoc } from "firebase/firestore";
import { inventoryBatchesService } from "@/services/inventoryBatchesService";

export const squareInventoryService = {

    /**
     * Processes an inventory update from Square.
     * Logic:
     * 1. Find product by Square Catalog Object ID (or SKU if mapped).
     * 2. If valid product AND it has shelf_life_days configured:
     * 3. Auto-calculate expiration date.
     * 4. Create a new Inventory Batch.
     */
    async processSquareInventoryUpdate(catalogObjectId: string, quantityChange: number, occurredAt: string): Promise<{ success: boolean; message: string }> {
        try {
            if (quantityChange <= 0) {
                return { success: true, message: "Decrease or zero change ignored for batch creation." };
            }

            console.log(`📡 Square Webhook: Processing +${quantityChange} units for item ${catalogObjectId}`);

            // 1. Find the product in Negentropy
            // Assuming 'product_id' stores the Square Catalog ID or 'barcode' stores the SKU
            // For robust search we check both
            const productsRef = collection(db, "products");
            let q = query(productsRef, where("product_id", "==", catalogObjectId));
            let snapshot = await getDocs(q);

            if (snapshot.empty) {
                // Fallback: Check if catalogObjectId matches our ID directly
                // In real app, you'd likely have a 'square_id' field.
                q = query(productsRef, where("id", "==", catalogObjectId));
                snapshot = await getDocs(q);
            }

            if (snapshot.empty) {
                return { success: false, message: `Product ${catalogObjectId} not found in Negentropy.` };
            }

            // Get the first match
            const productDoc = snapshot.docs[0];
            const productData = productDoc.data();
            const shelfLife = Number(productData.shelf_life_days);

            // 2. Check for "Smart Logic" Rule
            if (!shelfLife || shelfLife <= 0) {
                return { success: true, message: `Product found (${productData.product_name}) but has no 'shelf_life_days' configured. Skipping batch.` };
            }

            // 3. Calculate Expiration
            // If the webhook includes occurredAt, we use that as base, otherwise Now.
            const receptionDate = occurredAt ? new Date(occurredAt) : new Date();
            if (isNaN(receptionDate.getTime())) {
                return { success: false, message: "Invalid occurredAt date" };
            }

            const expirationDate = new Date(receptionDate);
            expirationDate.setDate(expirationDate.getDate() + shelfLife);

            // 4. Create Batch
            await inventoryBatchesService.addBatch({
                product_id: productDoc.id,
                sku: productData.product_name || "Square Item",
                expiration_date: expirationDate.toISOString(),
                reception_date: receptionDate.toISOString(),
                initial_quantity: quantityChange,
                current_quantity: quantityChange,
                status: 'active',
                supplier: 'Auto-Square Import'
            });

            console.log(`✅ EXECUTED: Auto-created batch for ${productData.product_name}. Exp: ${expirationDate.toISOString()}`);
            return { success: true, message: `Created batch for ${productData.product_name} (+${quantityChange} units).` };

        } catch (error: any) {
            console.error("Square Sync Error:", error);
            return { success: false, message: error.message };
        }
    }
};
