"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.SwiftPOSAdapter = void 0;
class SwiftPOSAdapter {
    // In "Push" architecture, we read from Firestore, so we don't need outbound API creds here.
    // They might be used for other things later, but for getSales they are unused.
    constructor(_config) {
        console.log("[SwiftPOS] Initialized adapter (Firestore Reader Mode)");
    }
    async getSales(startDate, endDate) {
        console.log(`[SwiftPOS] Fetching sales from Firestore (Cleaned) ${startDate.toISOString()} to ${endDate.toISOString()}`);
        const admin = await Promise.resolve().then(() => __importStar(require("firebase-admin")));
        if (!admin.apps.length)
            admin.initializeApp();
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
                items: data.items.map((item) => ({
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
    async getInventory(productId) {
        console.log("[SwiftPOS] Inventory sync is WIP - returning empty for now.");
        return [];
    }
}
exports.SwiftPOSAdapter = SwiftPOSAdapter;
//# sourceMappingURL=swiftpos-adapter.js.map