import { db } from '@/lib/firebase';
import { doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';

export interface LastAppCredentials {
    apiKey: string;
    businessId: string;
}

export interface LastAppProduct {
    id: string;
    name: string;
    price: number;
    stock: number;
    sku: string;
}

export interface LastAppSale {
    saleId: string;
    products: Array<{ productId: string; quantity: number; price: number }>;
    total: number;
    timestamp: string;
    paymentMethod: string;
}

class LastAppService {
    private baseUrl = 'https://api.last.app/v1';

    /**
     * Test connection to Last.app API
     */
    async testConnection(credentials: LastAppCredentials): Promise<boolean> {
        try {
            const response = await fetch(`${this.baseUrl}/businesses/${credentials.businessId}`, {
                headers: {
                    'X-API-Key': credentials.apiKey,
                    'Content-Type': 'application/json'
                }
            });

            return response.ok;
        } catch (error) {
            console.error('Last.app connection test failed:', error);
            return false;
        }
    }

    /**
     * Save Last.app credentials to Firebase
     */
    async saveCredentials(userId: string, credentials: LastAppCredentials): Promise<void> {
        await setDoc(doc(db, 'pos_integrations', userId), {
            lastApp: {
                ...credentials,
                connectedAt: new Date().toISOString(),
                status: 'active'
            }
        }, { merge: true });
    }

    /**
     * Get saved Last.app credentials
     */
    async getCredentials(userId: string): Promise<LastAppCredentials | null> {
        const docSnap = await getDoc(doc(db, 'pos_integrations', userId));
        if (docSnap.exists() && docSnap.data().lastApp) {
            return docSnap.data().lastApp;
        }
        return null;
    }

    /**
     * Sync products from Last.app
     */
    async syncProducts(userId: string): Promise<LastAppProduct[]> {
        const credentials = await this.getCredentials(userId);
        if (!credentials) {
            throw new Error('Last.app credentials not found');
        }

        try {
            const response = await fetch(
                `${this.baseUrl}/businesses/${credentials.businessId}/products`,
                {
                    headers: {
                        'X-API-Key': credentials.apiKey,
                        'Content-Type': 'application/json'
                    }
                }
            );

            if (!response.ok) {
                throw new Error(`Last.app API error: ${response.statusText}`);
            }

            const data = await response.json();

            const products: LastAppProduct[] = data.data?.map((p: any) => ({
                id: p.id,
                name: p.name,
                price: parseFloat(p.price),
                stock: p.stock || 0,
                sku: p.sku || p.id
            })) || [];

            return products;
        } catch (error) {
            console.error('Error syncing Last.app products:', error);
            throw error;
        }
    }

    /**
     * Get sales from Last.app
     */
    async getSales(userId: string, days: number = 7): Promise<LastAppSale[]> {
        const credentials = await this.getCredentials(userId);
        if (!credentials) {
            throw new Error('Last.app credentials not found');
        }

        const fromDate = new Date();
        fromDate.setDate(fromDate.getDate() - days);

        try {
            const response = await fetch(
                `${this.baseUrl}/businesses/${credentials.businessId}/sales?from=${fromDate.toISOString()}`,
                {
                    headers: {
                        'X-API-Key': credentials.apiKey,
                        'Content-Type': 'application/json'
                    }
                }
            );

            if (!response.ok) {
                throw new Error(`Last.app API error: ${response.statusText}`);
            }

            const data = await response.json();

            const sales: LastAppSale[] = data.data?.map((s: any) => ({
                saleId: s.id,
                products: s.items?.map((item: any) => ({
                    productId: item.productId,
                    quantity: item.quantity,
                    price: parseFloat(item.price)
                })) || [],
                total: parseFloat(s.total),
                timestamp: s.createdAt,
                paymentMethod: s.paymentMethod || 'unknown'
            })) || [];

            return sales;
        } catch (error) {
            console.error('Error fetching Last.app sales:', error);
            throw error;
        }
    }

    /**
     * Update product stock in Last.app
     */
    async updateStock(userId: string, productId: string, newStock: number): Promise<void> {
        const credentials = await this.getCredentials(userId);
        if (!credentials) {
            throw new Error('Last.app credentials not found');
        }

        try {
            const response = await fetch(
                `${this.baseUrl}/businesses/${credentials.businessId}/products/${productId}`,
                {
                    method: 'PATCH',
                    headers: {
                        'X-API-Key': credentials.apiKey,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ stock: newStock })
                }
            );

            if (!response.ok) {
                throw new Error(`Last.app API error: ${response.statusText}`);
            }
        } catch (error) {
            console.error('Error updating Last.app stock:', error);
            throw error;
        }
    }

    /**
     * Sync inventory from Last.app to Firebase
     */
    async syncInventoryToFirebase(userId: string): Promise<void> {
        const products = await this.syncProducts(userId);

        // Save to Firebase inventory_products collection
        for (const product of products) {
            await setDoc(doc(db, 'inventory_products', `${userId}_${product.id}`), {
                userId,
                name: product.name,
                price: product.price,
                stock: product.stock,
                sku: product.sku,
                source: 'lastapp',
                lastSyncedAt: new Date().toISOString()
            }, { merge: true });
        }
    }

    /**
     * Disconnect Last.app integration
     */
    async disconnect(userId: string): Promise<void> {
        await updateDoc(doc(db, 'pos_integrations', userId), {
            'lastApp.status': 'disconnected',
            'lastApp.disconnectedAt': new Date().toISOString()
        });
    }
}

export const lastAppService = new LastAppService();
