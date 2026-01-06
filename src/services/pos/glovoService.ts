import { db } from '@/lib/firebase';
import { collection, doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';

export interface GlovoCredentials {
    apiKey: string;
    storeId: string;
    environment: 'sandbox' | 'production';
}

export interface GlovoProduct {
    id: string;
    name: string;
    price: number;
    stock: number;
    category: string;
}

export interface GlovoOrder {
    orderId: string;
    products: Array<{ productId: string; quantity: number }>;
    total: number;
    timestamp: string;
}

class GlovoService {
    private baseUrl = 'https://api.glovoapp.com/v1';
    private sandboxUrl = 'https://api-sandbox.glovoapp.com/v1';

    /**
     * Test connection to Glovo API
     */
    async testConnection(credentials: GlovoCredentials): Promise<boolean> {
        try {
            const url = credentials.environment === 'sandbox' ? this.sandboxUrl : this.baseUrl;

            const response = await fetch(`${url}/stores/${credentials.storeId}`, {
                headers: {
                    'Authorization': `Bearer ${credentials.apiKey}`,
                    'Content-Type': 'application/json'
                }
            });

            return response.ok;
        } catch (error) {
            console.error('Glovo connection test failed:', error);
            return false;
        }
    }

    /**
     * Save Glovo credentials to Firebase
     */
    async saveCredentials(userId: string, credentials: GlovoCredentials): Promise<void> {
        await setDoc(doc(db, 'pos_integrations', userId), {
            glovo: {
                ...credentials,
                connectedAt: new Date().toISOString(),
                status: 'active'
            }
        }, { merge: true });
    }

    /**
     * Get saved Glovo credentials
     */
    async getCredentials(userId: string): Promise<GlovoCredentials | null> {
        const docSnap = await getDoc(doc(db, 'pos_integrations', userId));
        if (docSnap.exists() && docSnap.data().glovo) {
            return docSnap.data().glovo;
        }
        return null;
    }

    /**
     * Sync products from Glovo
     */
    async syncProducts(userId: string): Promise<GlovoProduct[]> {
        const credentials = await this.getCredentials(userId);
        if (!credentials) {
            throw new Error('Glovo credentials not found');
        }

        const url = credentials.environment === 'sandbox' ? this.sandboxUrl : this.baseUrl;

        try {
            const response = await fetch(`${url}/stores/${credentials.storeId}/products`, {
                headers: {
                    'Authorization': `Bearer ${credentials.apiKey}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                throw new Error(`Glovo API error: ${response.statusText}`);
            }

            const data = await response.json();

            // Transform Glovo products to our format
            const products: GlovoProduct[] = data.products?.map((p: any) => ({
                id: p.id,
                name: p.name,
                price: p.price / 100, // Glovo uses cents
                stock: p.stock || 0,
                category: p.category || 'General'
            })) || [];

            return products;
        } catch (error) {
            console.error('Error syncing Glovo products:', error);
            throw error;
        }
    }

    /**
     * Get recent orders from Glovo
     */
    async getOrders(userId: string, days: number = 7): Promise<GlovoOrder[]> {
        const credentials = await this.getCredentials(userId);
        if (!credentials) {
            throw new Error('Glovo credentials not found');
        }

        const url = credentials.environment === 'sandbox' ? this.sandboxUrl : this.baseUrl;
        const fromDate = new Date();
        fromDate.setDate(fromDate.getDate() - days);

        try {
            const response = await fetch(
                `${url}/stores/${credentials.storeId}/orders?from=${fromDate.toISOString()}`,
                {
                    headers: {
                        'Authorization': `Bearer ${credentials.apiKey}`,
                        'Content-Type': 'application/json'
                    }
                }
            );

            if (!response.ok) {
                throw new Error(`Glovo API error: ${response.statusText}`);
            }

            const data = await response.json();

            const orders: GlovoOrder[] = data.orders?.map((o: any) => ({
                orderId: o.id,
                products: o.products?.map((p: any) => ({
                    productId: p.productId,
                    quantity: p.quantity
                })) || [],
                total: o.total / 100,
                timestamp: o.createdAt
            })) || [];

            return orders;
        } catch (error) {
            console.error('Error fetching Glovo orders:', error);
            throw error;
        }
    }

    /**
     * Update product stock in Glovo
     */
    async updateStock(userId: string, productId: string, newStock: number): Promise<void> {
        const credentials = await this.getCredentials(userId);
        if (!credentials) {
            throw new Error('Glovo credentials not found');
        }

        const url = credentials.environment === 'sandbox' ? this.sandboxUrl : this.baseUrl;

        try {
            const response = await fetch(
                `${url}/stores/${credentials.storeId}/products/${productId}`,
                {
                    method: 'PATCH',
                    headers: {
                        'Authorization': `Bearer ${credentials.apiKey}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ stock: newStock })
                }
            );

            if (!response.ok) {
                throw new Error(`Glovo API error: ${response.statusText}`);
            }
        } catch (error) {
            console.error('Error updating Glovo stock:', error);
            throw error;
        }
    }

    /**
     * Disconnect Glovo integration
     */
    async disconnect(userId: string): Promise<void> {
        await updateDoc(doc(db, 'pos_integrations', userId), {
            'glovo.status': 'disconnected',
            'glovo.disconnectedAt': new Date().toISOString()
        });
    }
}

export const glovoService = new GlovoService();
