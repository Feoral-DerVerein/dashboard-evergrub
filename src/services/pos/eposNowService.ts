import { db } from '@/lib/firebase';
import { doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';

export interface EposNowCredentials {
    apiKey: string;
    apiSecret: string;
    locationId: string;
}

export interface EposNowProduct {
    id: string;
    name: string;
    price: number;
    stock: number;
    sku: string;
    category: string;
}

export interface EposNowTransaction {
    transactionId: string;
    products: Array<{ productId: string; quantity: number; price: number }>;
    total: number;
    timestamp: string;
}

class EposNowService {
    private baseUrl = 'https://api.eposnow.com/api/v4';

    /**
     * Get authorization header
     */
    private getAuthHeader(credentials: EposNowCredentials): string {
        const token = Buffer.from(`${credentials.apiKey}:${credentials.apiSecret}`).toString('base64');
        return `Basic ${token}`;
    }

    /**
     * Test connection to Epos Now API
     */
    async testConnection(credentials: EposNowCredentials): Promise<boolean> {
        try {
            const response = await fetch(`${this.baseUrl}/Location/${credentials.locationId}`, {
                headers: {
                    'Authorization': this.getAuthHeader(credentials),
                    'Content-Type': 'application/json'
                }
            });

            return response.ok;
        } catch (error) {
            console.error('Epos Now connection test failed:', error);
            return false;
        }
    }

    /**
     * Save Epos Now credentials to Firebase
     */
    async saveCredentials(userId: string, credentials: EposNowCredentials): Promise<void> {
        await setDoc(doc(db, 'pos_integrations', userId), {
            eposNow: {
                ...credentials,
                connectedAt: new Date().toISOString(),
                status: 'active'
            }
        }, { merge: true });
    }

    /**
     * Get saved Epos Now credentials
     */
    async getCredentials(userId: string): Promise<EposNowCredentials | null> {
        const docSnap = await getDoc(doc(db, 'pos_integrations', userId));
        if (docSnap.exists() && docSnap.data().eposNow) {
            return docSnap.data().eposNow;
        }
        return null;
    }

    /**
     * Sync products from Epos Now
     */
    async syncProducts(userId: string): Promise<EposNowProduct[]> {
        const credentials = await this.getCredentials(userId);
        if (!credentials) {
            throw new Error('Epos Now credentials not found');
        }

        try {
            const response = await fetch(
                `${this.baseUrl}/Product?LocationId=${credentials.locationId}`,
                {
                    headers: {
                        'Authorization': this.getAuthHeader(credentials),
                        'Content-Type': 'application/json'
                    }
                }
            );

            if (!response.ok) {
                throw new Error(`Epos Now API error: ${response.statusText}`);
            }

            const data = await response.json();

            const products: EposNowProduct[] = data.map((p: any) => ({
                id: p.ProductId.toString(),
                name: p.Name,
                price: parseFloat(p.SalePrice),
                stock: p.StockLevel || 0,
                sku: p.Sku || p.ProductId.toString(),
                category: p.CategoryName || 'General'
            }));

            return products;
        } catch (error) {
            console.error('Error syncing Epos Now products:', error);
            throw error;
        }
    }

    /**
     * Get transactions from Epos Now
     */
    async getTransactions(userId: string, days: number = 7): Promise<EposNowTransaction[]> {
        const credentials = await this.getCredentials(userId);
        if (!credentials) {
            throw new Error('Epos Now credentials not found');
        }

        const fromDate = new Date();
        fromDate.setDate(fromDate.getDate() - days);

        try {
            const response = await fetch(
                `${this.baseUrl}/Transaction?LocationId=${credentials.locationId}&StartDate=${fromDate.toISOString()}`,
                {
                    headers: {
                        'Authorization': this.getAuthHeader(credentials),
                        'Content-Type': 'application/json'
                    }
                }
            );

            if (!response.ok) {
                throw new Error(`Epos Now API error: ${response.statusText}`);
            }

            const data = await response.json();

            const transactions: EposNowTransaction[] = data.map((t: any) => ({
                transactionId: t.TransactionId.toString(),
                products: t.Items?.map((item: any) => ({
                    productId: item.ProductId.toString(),
                    quantity: item.Quantity,
                    price: parseFloat(item.Price)
                })) || [],
                total: parseFloat(t.TotalValue),
                timestamp: t.Timestamp
            }));

            return transactions;
        } catch (error) {
            console.error('Error fetching Epos Now transactions:', error);
            throw error;
        }
    }

    /**
     * Update product stock in Epos Now
     */
    async updateStock(userId: string, productId: string, newStock: number): Promise<void> {
        const credentials = await this.getCredentials(userId);
        if (!credentials) {
            throw new Error('Epos Now credentials not found');
        }

        try {
            const response = await fetch(
                `${this.baseUrl}/Product/${productId}`,
                {
                    method: 'PUT',
                    headers: {
                        'Authorization': this.getAuthHeader(credentials),
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ StockLevel: newStock })
                }
            );

            if (!response.ok) {
                throw new Error(`Epos Now API error: ${response.statusText}`);
            }
        } catch (error) {
            console.error('Error updating Epos Now stock:', error);
            throw error;
        }
    }

    /**
     * Disconnect Epos Now integration
     */
    async disconnect(userId: string): Promise<void> {
        await updateDoc(doc(db, 'pos_integrations', userId), {
            'eposNow.status': 'disconnected',
            'eposNow.disconnectedAt': new Date().toISOString()
        });
    }
}

export const eposNowService = new EposNowService();
