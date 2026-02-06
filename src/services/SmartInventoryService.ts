import { db } from "@/lib/firebase";
import { collection, query, where, getDocs, updateDoc, doc, orderBy } from "firebase/firestore";
import { predictiveAnalyticsService } from '@/services/predictiveAnalyticsService';

export interface PrescriptiveAction {
    id: string;
    type: 'restock' | 'promo' | 'donate';
    title: string;
    description: string;
    impact: string;
    priority: 'high' | 'medium' | 'low';
    productId?: string;
    suggestedPrice?: number;
    currentPrice?: number;
    // Localization
    titleKey?: string;
    titleParams?: Record<string, any>;
    descriptionKey?: string;
    descriptionParams?: Record<string, any>;
    impactKey?: string;
    impactParams?: Record<string, any>;
}

export const smartInventoryService = {
    /**
     * Get items that are expiring within the text X days
     */
    async getExpiringProducts(userId: string, daysThreshold: number = 7) {
        try {
            const today = new Date();
            const thresholdDate = new Date();
            thresholdDate.setDate(today.getDate() + daysThreshold);

            // Firestore query
            // We need a composite index on (expirationdate ASC) effectively, 
            // but also filtering by range. 
            // Query: expirationdate > today AND expirationdate < threshold.
            const q = query(
                collection(db, 'products'),
                where('expirationdate', '>', today.toISOString()),
                where('expirationdate', '<', thresholdDate.toISOString()),
                orderBy('expirationdate', 'asc')
            );

            const snapshot = await getDocs(q);
            const products = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));

            // Filter by userId if needed (though we'll rely on collection logic or future security rules)
            // Ideally we add where('userid', '==', userId) but requires composite index.
            // For now, filter in memory if strictly needed, or assume backend rules handle it.
            // Let's filter in memory since dataset is small for this prototype.
            // Actually, best practice is to add the where clause, but indexes might be missing.
            // I'll filter in JS to avoid index errors during migration.
            return products.filter((p: any) => p.userid === userId);

        } catch (error) {
            console.error("Error fetching expiring products:", error);
            return [];
        }
    },

    /**
     * Execute an action (e.g. apply discount)
     */
    async executeAction(action: PrescriptiveAction) {
        if (!action.productId) return false;

        try {
            if (action.type === 'promo' && action.suggestedPrice) {
                // Update price in Firestore
                const productRef = doc(db, 'products', action.productId);
                await updateDoc(productRef, {
                    price: action.suggestedPrice
                });
                return true;
            }

            // Other actions (restock, donate) could trigger other flows or just log it
            return true;
        } catch (error) {
            console.error("Error executing action:", error);
            return false;
        }
    },

    /**
     * Generate list of intelligent actions based on real inventory data
     */
    async generatePrescriptiveActions(userId: string): Promise<PrescriptiveAction[]> {
        const actions: PrescriptiveAction[] = [];

        // 1. Check for AI-Predicted Waste Risk (Priority: Critical/High)
        // This is the "Proactive" part
        try {
            const wasteData = await predictiveAnalyticsService.getWastePrediction(userId);

            // Only items with high risk (value > 0 and cause related to AI or expiration)
            const riskItems = wasteData.items.filter(item =>
                item.value > 0 &&
                (item.cause.includes('IA') || item.cause.includes('Expiración') || item.cause.includes('caducidad'))
            );

            riskItems.forEach((item: any, index: number) => {
                const isUrgent = item.cause.includes('Inminente') || item.cause.includes('Caducado');
                const suggestedPrice = Number((item.value / item.quantity * 0.5).toFixed(2)); // 50% discount for high risk

                actions.push({
                    id: `ai-waste-${index}-${item.product}`,
                    type: isUrgent ? 'donate' : 'promo',
                    title: isUrgent ? `Donación Urgente: ${item.product}` : `Riesgo de Desperdicio (IA): ${item.product}`,
                    description: `${item.quantity} unidades en riesgo por "${item.cause}". TimesFM prevé que no se venderán a precio completo.`,
                    impact: `Evita pérdida de ${item.value.toFixed(2)}€`,
                    priority: isUrgent ? 'high' : 'medium',
                    productId: item.id || '', // We might need to map IDs if available
                    currentPrice: item.value / item.quantity,
                    suggestedPrice: suggestedPrice
                });
            });
        } catch (err) {
            console.error("Error generating proactive waste actions:", err);
        }

        // 2. Check for Expiring Items (Legacy check, keep as fallback)
        const expiringItems = await this.getExpiringProducts(userId, 3);

        // 2. Check for Low Stock (Mocked for now since we focus on expiration first)
        // In real implementation, this would query products where quantity < min_stock

        // 3. Connect to Negentropy AI Forecast (Demand Spikes)
        try {
            const predictions = await predictiveAnalyticsService.getSalesPrediction(userId, 'week');

            // Analyze the trend (simple logic: is there a spike > 20% in the next 7 days?)
            const totalPredictedRevenue = predictions.reduce((sum, p) => sum + p.predicted, 0);
            const avgDaily = totalPredictedRevenue / predictions.length;

            // Check for individual day spikes
            const spikeDay = predictions.find(p => p.predicted > avgDaily * 1.3); // 30% above average

            if (spikeDay) {
                actions.push({
                    id: 'demand-spike-alert',
                    type: 'restock',
                    titleKey: 'actions.highDemandTitle',
                    descriptionKey: 'actions.prophetPrediction',
                    descriptionParams: {
                        percentage: Math.round((spikeDay.predicted / avgDaily - 1) * 100),
                        date: new Date(spikeDay.date).toLocaleDateString()
                    },
                    impactKey: 'actions.preventStockouts',

                    // Fallbacks
                    title: 'High Demand Expected',
                    description: `Negentropy AI predicts a ${Math.round((spikeDay.predicted / avgDaily - 1) * 100)}% sales spike on ${new Date(spikeDay.date).toLocaleDateString()}.`,
                    impact: 'Prevent Stockouts',
                    priority: 'high'
                });
            }
        } catch (err) {
            console.error("Error fetching forecast for actions:", err);
        }

        return actions;
    }
};
