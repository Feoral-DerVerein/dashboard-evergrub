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
var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ingestRaw = exports.ingestProducts = exports.ingestInventory = exports.ingestSales = void 0;
const admin = __importStar(require("firebase-admin"));
/**
 * POST /api/v1/ingest/sales
 * Receives sales/transaction data from POS systems
 */
const ingestSales = async (req, res) => {
    try {
        const _a = req.body, { sale_date, total_amount, products, payment_method } = _a, raw_data = __rest(_a, ["sale_date", "total_amount", "products", "payment_method"]);
        // Validation
        if (!sale_date || !total_amount) {
            return res.status(400).json({
                error: 'Bad Request',
                message: 'Missing required fields: sale_date, total_amount'
            });
        }
        // Store in Firestore
        const salesRef = admin.firestore().collection('pos_sales');
        const docRef = await salesRef.add({
            tenant_id: req.userId,
            source: 'custom_api',
            sale_date: admin.firestore.Timestamp.fromDate(new Date(sale_date)),
            total_amount: parseFloat(total_amount),
            products: products || [],
            payment_method: payment_method || 'unknown',
            raw_data: raw_data,
            created_at: admin.firestore.FieldValue.serverTimestamp()
        });
        return res.status(201).json({
            success: true,
            message: 'Sale ingested successfully',
            id: docRef.id
        });
    }
    catch (error) {
        console.error('Error ingesting sale:', error);
        return res.status(500).json({
            error: 'Internal Server Error',
            message: 'Failed to ingest sale data'
        });
    }
};
exports.ingestSales = ingestSales;
/**
 * POST /api/v1/ingest/inventory
 * Receives inventory level updates from POS systems
 */
const ingestInventory = async (req, res) => {
    try {
        const _a = req.body, { product_id, product_name, quantity } = _a, raw_data = __rest(_a, ["product_id", "product_name", "quantity"]);
        if (!product_id || quantity === undefined) {
            return res.status(400).json({
                error: 'Bad Request',
                message: 'Missing required fields: product_id, quantity'
            });
        }
        const inventoryRef = admin.firestore().collection('pos_inventory');
        const docRef = await inventoryRef.add({
            tenant_id: req.userId,
            product_id: product_id,
            product_name: product_name || 'Unknown Product',
            quantity: parseInt(quantity),
            last_updated: admin.firestore.FieldValue.serverTimestamp(),
            raw_data: raw_data
        });
        return res.status(201).json({
            success: true,
            message: 'Inventory updated successfully',
            id: docRef.id
        });
    }
    catch (error) {
        console.error('Error ingesting inventory:', error);
        return res.status(500).json({
            error: 'Internal Server Error',
            message: 'Failed to ingest inventory data'
        });
    }
};
exports.ingestInventory = ingestInventory;
/**
 * POST /api/v1/ingest/products
 * Receives product catalog updates from POS systems
 */
const ingestProducts = async (req, res) => {
    try {
        const _a = req.body, { product_id, name, category, price, cost } = _a, raw_data = __rest(_a, ["product_id", "name", "category", "price", "cost"]);
        if (!product_id || !name) {
            return res.status(400).json({
                error: 'Bad Request',
                message: 'Missing required fields: product_id, name'
            });
        }
        const productsRef = admin.firestore().collection('pos_products');
        const docRef = await productsRef.add({
            tenant_id: req.userId,
            product_id: product_id,
            name: name,
            category: category || 'Uncategorized',
            price: price ? parseFloat(price) : 0,
            cost: cost ? parseFloat(cost) : null,
            raw_data: raw_data,
            synced_at: admin.firestore.FieldValue.serverTimestamp()
        });
        return res.status(201).json({
            success: true,
            message: 'Product synced successfully',
            id: docRef.id
        });
    }
    catch (error) {
        console.error('Error ingesting product:', error);
        return res.status(500).json({
            error: 'Internal Server Error',
            message: 'Failed to ingest product data'
        });
    }
};
exports.ingestProducts = ingestProducts;
/**
 * POST /api/v1/ingest/raw
 * Generic endpoint for any type of POS data
 */
const ingestRaw = async (req, res) => {
    try {
        const _a = req.body, { data_type } = _a, payload = __rest(_a, ["data_type"]);
        if (!data_type) {
            return res.status(400).json({
                error: 'Bad Request',
                message: 'Missing required field: data_type'
            });
        }
        const rawDataRef = admin.firestore().collection('pos_raw_data');
        const docRef = await rawDataRef.add({
            tenant_id: req.userId,
            data_type: data_type,
            payload: payload,
            received_at: admin.firestore.FieldValue.serverTimestamp()
        });
        return res.status(201).json({
            success: true,
            message: 'Data received successfully',
            id: docRef.id
        });
    }
    catch (error) {
        console.error('Error ingesting raw data:', error);
        return res.status(500).json({
            error: 'Internal Server Error',
            message: 'Failed to ingest raw data'
        });
    }
};
exports.ingestRaw = ingestRaw;
//# sourceMappingURL=ingest.js.map