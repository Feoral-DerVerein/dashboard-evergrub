import { db } from '@/lib/firebase';
import { doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';

export interface RevoCredentials {
    apiToken: string;
    businessId: string;
    environment: 'production' | 'staging';
}

export interface RevoProduct {
    id: string;
    name: string;
    price: number;
    stock: number;
    sku: string;
    category: string;
}

export interface RevoSale {
    saleId: string;
    products: Array<{ productId: string; quantity: number; price: number }>;
    total: number;
    timestamp: string;
    tableNumber?: string;
}

class RevoService {
    private productionUrl = 'https://api.revo.works/v1';
    private stagingUrl = 'https://api-staging.revo.works/v1';

    /**
     * Get base URL based on environment
     */
    private getBaseUrl(environment: 'production' | 'staging'): string {
        return environment === 'production' ? this.productionUrl : this.stagingUrl;
    }

    /**
     * Test connection to Revo API
     */
    async testConnection(credentials: RevoCredentials): Promise<boolean> {
        try {
            const baseUrl = this.getBaseUrl(credentials.environment);

            const response = await fetch(`${baseUrl}/businesses/${credentials.businessId}`, {
                headers: {
                    'Authorization': `Bearer ${credentials.apiToken}`,
                    'Content-Type': 'application/json'
                }
            });

            return response.ok;
        } catch (error) {
            console.error('Revo connection test failed:', error);
            return false;
        }
    }

    /**
     * Save Revo credentials to Firebase
     */
    async saveCredentials(userId: string, credentials: RevoCredentials): Promise<void> {
        await setDoc(doc(db, 'pos_integrations', userId), {
            revo: {
                ...credentials,
                connectedAt: new Date().toISOString(),
                status: 'active'
            }
        }, { merge: true });
    }

    /**
     * Get saved Revo credentials
     */
    async getCredentials(userId: string): Promise<RevoCredentials | null> {
        const docSnap = await getDoc(doc(db, 'pos_integrations', userId));
        if (docSnap.exists() && docSnap.data().revo) {
            return docSnap.data().revo;
        }
        return null;
    }

    /**
     * Sync products from Revo
     */
    async syncProducts(userId: string): Promise<RevoProduct[]> {
        const credentials = await this.getCredentials(userId);
        if (!credentials) {
            throw new Error('Revo credentials not found');
        }

        const baseUrl = this.getBaseUrl(credentials.environment);

        try {
            const response = await fetch(
                `${baseUrl}/businesses/${credentials.businessId}/products`,
                {
                    headers: {
                        'Authorization': `Bearer ${credentials.apiToken}`,
                        'Content-Type': 'application/json'
                    }
                }
            );

            if (!response.ok) {
                throw new Error(`Revo API error: ${response.statusText}`);
            }

            const data = await response.json();

            const products: RevoProduct[] = data.products?.map((p: any) => ({
                id: p.id,
                name: p.name,
                price: parseFloat(p.price),
                stock: p.stock || 0,
                sku: p.sku || p.id,
                category: p.category?.name || 'General'
            })) || [];

            return products;
        } catch (error) {
            console.error('Error syncing Revo products:', error);
            throw error;
        }
    }

    /**
     * Get sales from Revo
     */
    async getSales(userId: string, days: number = 7): Promise<RevoSale[]> {
        const credentials = await this.getCredentials(userId);
        if (!credentials) {
            throw new Error('Revo credentials not found');
        }

        const baseUrl = this.getBaseUrl(credentials.environment);
        const fromDate = new Date();
        fromDate.setDate(fromDate.getDate() - days);

        try {
            const response = await fetch(
                `${baseUrl}/businesses/${credentials.businessId}/sales?from=${fromDate.toISOString()}`,
                {
                    headers: {
                        'Authorization': `Bearer ${credentials.apiToken}`,
                        'Content-Type': 'application/json'
                    }
                }
            );

            if (!response.ok) {
                throw new Error(`Revo API error: ${response.statusText}`);
            }

            const data = await response.json();

            const sales: RevoSale[] = data.sales?.map((s: any) => ({
                saleId: s.id,
                products: s.items?.map((item: any) => ({
                    productId: item.productId,
                    quantity: item.quantity,
                    price: parseFloat(item.price)
                })) || [],
                total: parseFloat(s.total),
                timestamp: s.createdAt,
                tableNumber: s.table?.number
            })) || [];

            return sales;
        } catch (error) {
            console.error('Error fetching Revo sales:', error);
            throw error;
        }
    }

    /**
     * Update product stock in Revo
     */
    async updateStock(userId: string, productId: string, newStock: number): Promise<void> {
        const credentials = await this.getCredentials(userId);
        if (!credentials) {
            throw new Error('Revo credentials not found');
        }

        const baseUrl = this.getBaseUrl(credentials.environment);

        try {
            const response = await fetch(
                `${baseUrl}/businesses/${credentials.businessId}/products/${productId}`,
                {
                    method: 'PATCH',
                    headers: {
                        'Authorization': `Bearer ${credentials.apiToken}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ stock: newStock })
                }
            );

            if (!response.ok) {
                throw new Error(`Revo API error: ${response.statusText}`);
            }
        } catch (error) {
            console.error('Error updating Revo stock:', error);
            throw error;
        }
    }

    /**
     * Get restaurant-specific data (tables, reservations)
     */
    async getTables(userId: string): Promise<any[]> {
        const credentials = await this.getCredentials(userId);
        if (!credentials) {
            throw new Error('Revo credentials not found');
        }

        const baseUrl = this.getBaseUrl(credentials.environment);

        try {
            const response = await fetch(
                `${baseUrl}/businesses/${credentials.businessId}/tables`,
                {
                    headers: {
                        'Authorization': `Bearer ${credentials.apiToken}`,
                        'Content-Type': 'application/json'
                    }
                }
            );

            if (!response.ok) {
                throw new Error(`Revo API error: ${response.statusText}`);
            }

            const data = await response.json();
            return data.tables || [];
        } catch (error) {
            console.error('Error fetching Revo tables:', error);
            throw error;
        }
    }

    /**
     * Disconnect Revo integration
     */
    async disconnect(userId: string): Promise<void> {
        await updateDoc(doc(db, 'pos_integrations', userId), {
            'revo.status': 'disconnected',
            'revo.disconnectedAt': new Date().toISOString()
        });
    }
}

export const revoService = new RevoService();
