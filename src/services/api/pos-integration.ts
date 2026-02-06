import { db } from '@/lib/firebase';
import { doc, updateDoc, getDoc, collection, setDoc, writeBatch, increment } from 'firebase/firestore';

/**
 * Standardized POS data format
 */
export interface POSTransaction {
    transactionId: string;
    timestamp: Date;
    items: POSItem[];
    totalAmount: number;
    paymentMethod: string;
    customerId?: string;
    items_count?: number;
}

export interface POSItem {
    productId: number;
    productName: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
}

/**
 * POS Integration Service
 * Handles data ingestion from various POS systems
 */
export class POSIntegrationService {
    /**
     * Ingest transaction data from POS system
     */
    static async ingestTransaction(transaction: POSTransaction, tenantId: string): Promise<void> {
        try {
            console.log('Ingesting transaction to Firestore:', transaction);

            // 1. Add to 'sales' collection
            const salesRef = collection(db, 'sales');
            // If transactionId provided, use it as doc ID to prevent dupes
            const docRef = transaction.transactionId ? doc(salesRef, transaction.transactionId) : doc(salesRef);

            await setDoc(docRef, {
                ...transaction,
                tenant_id: tenantId,
                created_at: transaction.timestamp || new Date(),
                source: 'POS'
            });

            // 2. Update Inventory (Deduct stock)
            if (transaction.items && transaction.items.length > 0) {
                const batch = writeBatch(db);
                let hasUpdates = false;

                for (const item of transaction.items) {
                    if (item.productId) {
                        const productRef = doc(db, 'products', String(item.productId));
                        // Decrement stock
                        batch.update(productRef, {
                            stock_quantity: increment(-Number(item.quantity || 1)),
                            quantity: increment(-Number(item.quantity || 1)) // Update legacy field too if present
                        });
                        hasUpdates = true;
                    }
                }

                if (hasUpdates) {
                    await batch.commit();
                }
            }

            console.log('Transaction ingested and inventory updated');
        } catch (error) {
            console.error('Error ingesting POS transaction:', error);
            throw error;
        }
    }

    /**
     * Update product inventory
     */
    private static async updateInventory(
        productId: number | string,
        quantityChange: number,
        tenantId: string
    ): Promise<void> {
        // Assuming Firestore uses string IDs. If productId is number, we need to know the mapping.
        // For now, assuming direct ID match.
        const productRef = doc(db, 'products', String(productId));
        const productSnap = await getDoc(productRef);

        if (!productSnap.exists()) {
            console.error(`Product ${productId} not found`);
            return; // Or throw
        }

        const productData = productSnap.data();
        // Check tenantId if needed
        // if (productData.tenant_id !== tenantId) ...

        const newQuantity = (productData?.quantity || 0) + quantityChange;

        await updateDoc(productRef, { quantity: newQuantity });
    }

    /**
     * Sync products from Square API
     */
    static async syncProductsFromSquare(credentials: { access_token: string }): Promise<any[]> {
        const response = await fetch('https://connect.squareup.com/v2/catalog/list?types=ITEM', {
            headers: {
                'Square-Version': '2024-12-18',
                'Authorization': `Bearer ${credentials.access_token}`,
                'Content-Type': 'application/json',
            },
        });

        if (!response.ok) {
            throw new Error(`Square API error: ${response.statusText}`);
        }

        const data = await response.json();
        return data.objects || [];
    }

    /**
     * Fetch transactions from Square API
     */
    static async fetchSquareTransactions(credentials: { access_token: string; location_id: string }, beginTime?: string): Promise<any[]> {
        const url = new URL(`https://connect.squareup.com/v2/locations/${credentials.location_id}/orders/search`);

        const response = await fetch(url.toString(), {
            method: 'POST',
            headers: {
                'Square-Version': '2024-12-18',
                'Authorization': `Bearer ${credentials.access_token}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                location_ids: [credentials.location_id],
                query: {
                    filter: {
                        state_filter: { states: ["COMPLETED"] },
                        date_time_filter: {
                            created_at: {
                                start_at: beginTime || new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
                            }
                        }
                    },
                    sort: { sort_field: "CREATED_AT", sort_order: "DESC" }
                }
            })
        });

        if (!response.ok) {
            throw new Error(`Square API error: ${response.statusText}`);
        }

        const data = await response.json();
        return data.orders || [];
    }

    /**
     * Sync products from POS system (Generic wrapper)
     */
    static async syncProducts(products: any[], tenantId: string): Promise<void> {
        try {
            const batch = writeBatch(db);
            const productsRef = collection(db, "products");

            // Process products in chunks of 500 (Firestore batch limit)
            const chunks = [];
            for (let i = 0; i < products.length; i += 500) {
                chunks.push(products.slice(i, i + 500));
            }

            for (const chunk of chunks) {
                const currentBatch = writeBatch(db);
                chunk.forEach((product: any) => {
                    // Use product ID as document ID if available, else auto-gen
                    const docId = product.id || doc(productsRef).id;
                    const docRef = doc(db, "products", String(docId));

                    // Normalize data
                    const productData = {
                        ...product,
                        tenant_id: tenantId,
                        updated_at: new Date()
                    };

                    currentBatch.set(docRef, productData, { merge: true });
                });
                await currentBatch.commit();
            }

            console.log(`Successfully synced ${products.length} products to Firestore.`);
        } catch (error) {
            console.error('Error syncing products to Firestore:', error);
            throw error;
        }
    }
}
