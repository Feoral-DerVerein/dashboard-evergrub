
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, doc, updateDoc, addDoc } from 'firebase/firestore';
import { logger } from '@/utils/logger';

export interface PricingSuggestion {
    productId: string;
    productName: string;
    currentPrice: number;
    suggestedPrice: number;
    discountPercent: number;
    reason: 'expiry_risk' | 'overstock' | 'manual';
    daysToExpiry: number;
    stockLevel: number;
    action: 'hold' | 'discount_30' | 'discount_50' | 'donate' | 'waste';
}

export class PricingService {

    /**
     * Calculates the optimal pricing strategy for a product batch
     * @param daysToExpiry Number of days until expiration
     * @param stockLevel Current quantity in stock
     * @param currentPrice Current retail price
     */
    calculateStrategy(daysToExpiry: number, stockLevel: number, currentPrice: number): PricingSuggestion['action'] {
        // Critical zone: Donation or Waste
        if (daysToExpiry <= 0) return 'waste';
        if (daysToExpiry <= 2) return 'donate'; // Priority to social impact if very close

        // Flash Sale zone
        if (daysToExpiry <= 3) return 'discount_50';
        if (daysToExpiry <= 7) return 'discount_30';

        // Watchlist zone
        if (daysToExpiry <= 14 && stockLevel > 50) return 'discount_30'; // Overstock prevention

        return 'hold';
    }

    /**
     * Scans inventory for products needing pricing intervention
     */
    async getOpportunities(userId: string): Promise<PricingSuggestion[]> {
        try {
            logger.log("🔍 Scanning inventory for pricing opportunities...");

            // 1. Get active products
            const q = query(
                collection(db, "products"),
                where("tenant_id", "==", userId),
                where("status", "==", "active")
            );

            const snapshot = await getDocs(q);
            const suggestions: PricingSuggestion[] = [];
            const now = new Date();

            snapshot.forEach(doc => {
                const data = doc.data();
                if (!data.expiration_date) return;

                const expiry = new Date(data.expiration_date);
                const diffTime = expiry.getTime() - now.getTime();
                const daysToExpiry = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                const action = this.calculateStrategy(daysToExpiry, data.stock || 0, data.price || 0);

                if (action !== 'hold' && action !== 'waste') {
                    let discount = 0;
                    if (action === 'discount_30') discount = 30;
                    if (action === 'discount_50') discount = 50;
                    if (action === 'donate') discount = 100;

                    suggestions.push({
                        productId: doc.id,
                        productName: data.name,
                        currentPrice: data.price || 0,
                        suggestedPrice: data.price ? data.price * (1 - discount / 100) : 0,
                        discountPercent: discount,
                        reason: daysToExpiry <= 14 ? 'expiry_risk' : 'overstock',
                        daysToExpiry,
                        stockLevel: data.stock || 0,
                        action
                    });
                }
            });

            return suggestions.sort((a, b) => a.daysToExpiry - b.daysToExpiry);

        } catch (error) {
            logger.error("Error generating pricing suggestions:", error);
            return [];
        }
    }

    /**
     * Apply a pricing action (e.g. generate label, update price)
     */
    async applyAction(suggestion: PricingSuggestion): Promise<boolean> {
        try {
            // In a real system, this would:
            // 1. Update ESL (Electronic Shelf Label)
            // 2. Push to POS
            // 3. Print physical sticker

            logger.log(`APPLYING ACTION: ${suggestion.action} on ${suggestion.productName}`);

            // Simulation: Update product 'current_offer' field check
            const ref = doc(db, 'products', suggestion.productId);
            await updateDoc(ref, {
                on_sale: true,
                discount_percent: suggestion.discountPercent,
                sale_price: suggestion.suggestedPrice,
                updated_at: new Date().toISOString()
            });

            return true;
        } catch (error) {
            logger.error("Error applying pricing action:", error);
            return false;
        }
    }
}

export const pricingService = new PricingService();
