import { POSAdapter, POSSale } from "../types/mcp";

export class SwiftPOSAdapter implements POSAdapter {
    // In "Push" architecture, we read from Firestore, so we don't need outbound API creds here.
    // They might be used for other things later, but for getSales they are unused.

    constructor(_config: { apiUrl: string; clientId: string; clientSecret: string; locationId?: string }) {
        console.log("[SwiftPOS] Initialized adapter (Firestore Reader Mode)");
    }

    async getSales(startDate: Date, endDate: Date): Promise<POSSale[]> {
        console.log(`[SwiftPOS] Fetching sales from Firestore (Cleaned) ${startDate.toISOString()} to ${endDate.toISOString()}`);

        const admin = await import("firebase-admin");
        if (!admin.apps.length) admin.initializeApp();
        const db = admin.firestore();

        const salesRef = db.collection('pos_sync_sales');
        // Simple date filter - in production we 'd index on 'date' field
        const snapshot = await salesRef
            .where('date', '>=', startDate.toISOString())
            .where('date', '<=', endDate.toISOString())
            .get();

        if (snapshot.empty) {
            console.log("[SwiftPOS] No synced sales found for this period.");
            return [];
        }

        return snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                sourceId: String(data.legacy_id),
                date: data.date,
                totalAmount: Number(data.total),
                currency: "AUD", // Default for Saffire
                items: data.items.map((item: any) => ({
                    productId: "LEGACY-ITEM", // Pending mapping
                    productName: item.name,
                    quantity: 1, // Legacy often groups quantity in total
                    unitPrice: Number(item.price),
                    totalPrice: Number(item.price)
                })),
                status: "completed",
                paymentMethod: "unknown"
            };
        });
    }

    async getInventory(productId?: string): Promise<any[]> {
        console.log("[SwiftPOS] Inventory sync is WIP - returning empty for now.");
        return [];
    }

    // private async authenticate(): Promise<string> {
    //     // OAuth flow implementation placeholder
    //     return "mock-token";
    // }
}
