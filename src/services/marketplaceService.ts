import { inventoryProductsService } from './inventoryProductsService';
import { db } from '@/lib/firebase';
import { collection, addDoc, getDocs, query, where, orderBy, Timestamp } from 'firebase/firestore';

export interface MarketplaceListing {
    id?: string;
    tenant_id: string;
    platform: 'glovo' | 'tgtg' | 'uber_eats' | 'phenix' | 'encantado' | 'other';
    product_name: string;
    quantity: number;
    original_price: number;
    discounted_price: number;
    listing_time: string;
    status: 'active' | 'sold' | 'expired';
    created_at: string;
}

class MarketplaceService {
    /**
     * Create a new marketplace listing
     */
    async createListing(userId: string, listing: Omit<MarketplaceListing, 'id' | 'tenant_id' | 'created_at' | 'status'>): Promise<string> {
        try {
            const listingsRef = collection(db, 'marketplace_listings');

            const docRef = await addDoc(listingsRef, {
                ...listing,
                tenant_id: userId,
                status: 'active',
                created_at: new Date().toISOString(),
                createdAt: Timestamp.now()
            });

            console.log('✅ Marketplace listing created:', docRef.id);

            // Deduct stock
            if ((listing as any).product_id) {
                await inventoryProductsService.updateStock(String((listing as any).product_id), -listing.quantity);
            }

            return docRef.id;
        } catch (error) {
            console.error('❌ Error creating marketplace listing:', error);
            throw error;
        }
    }

    /**
     * Get active listings for a user
     */
    async getListings(userId: string): Promise<MarketplaceListing[]> {
        try {
            const listingsRef = collection(db, 'marketplace_listings');
            const q = query(
                listingsRef,
                where('tenant_id', '==', userId),
                where('status', '==', 'active')
            );

            const snapshot = await getDocs(q);
            return snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            })) as MarketplaceListing[];
        } catch (error) {
            console.error('❌ Error fetching listings:', error);
            return [];
        }
    }
}

export const marketplaceService = new MarketplaceService();
