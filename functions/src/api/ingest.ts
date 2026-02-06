import * as admin from 'firebase-admin';
import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';

/**
 * POST /api/v1/ingest/sales
 * Receives sales/transaction data from POS systems
 */
export const ingestSales = async (req: AuthenticatedRequest, res: Response) => {
    try {
        const { sale_date, total_amount, products, payment_method, ...raw_data } = req.body;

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
    } catch (error) {
        console.error('Error ingesting sale:', error);
        return res.status(500).json({
            error: 'Internal Server Error',
            message: 'Failed to ingest sale data'
        });
    }
};

/**
 * POST /api/v1/ingest/inventory
 * Receives inventory level updates from POS systems
 */
export const ingestInventory = async (req: AuthenticatedRequest, res: Response) => {
    try {
        const { product_id, product_name, quantity, ...raw_data } = req.body;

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
    } catch (error) {
        console.error('Error ingesting inventory:', error);
        return res.status(500).json({
            error: 'Internal Server Error',
            message: 'Failed to ingest inventory data'
        });
    }
};

/**
 * POST /api/v1/ingest/products
 * Receives product catalog updates from POS systems
 */
export const ingestProducts = async (req: AuthenticatedRequest, res: Response) => {
    try {
        const { product_id, name, category, price, cost, ...raw_data } = req.body;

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
    } catch (error) {
        console.error('Error ingesting product:', error);
        return res.status(500).json({
            error: 'Internal Server Error',
            message: 'Failed to ingest product data'
        });
    }
};

/**
 * POST /api/v1/ingest/raw
 * Generic endpoint for any type of POS data
 */
export const ingestRaw = async (req: AuthenticatedRequest, res: Response) => {
    try {
        const { data_type, ...payload } = req.body;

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
    } catch (error) {
        console.error('Error ingesting raw data:', error);
        return res.status(500).json({
            error: 'Internal Server Error',
            message: 'Failed to ingest raw data'
        });
    }
};
