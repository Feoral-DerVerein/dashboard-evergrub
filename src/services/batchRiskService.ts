import { inventoryBatchesService, InventoryBatch } from './inventoryBatchesService';
import { timesFmService } from './timesFmService';

export interface BatchRiskAssessment {
    batchId: string;
    productId: string;
    productName: string;
    currentQty: number;
    expirationDate: string;
    daysLeft: number;
    forecastedDemand: number;
    iep: number; // Probable Excess Index: Stock - Forecast
    iepPercentage: number; // IEP as % of batch quantity
    riskLevel: 'critical' | 'moderate' | 'low';
    suggestedAction: 'donate' | 'discount' | 'maintain';
    discountPercentage?: number;
}

/**
 * Batch Risk Service - IEP Algorithm
 * 
 * Implements the Probable Excess Index (IEP) calculation:
 * IEP = Stock_Batch - Sum(TimesFM_Forecast[today...expiration])
 * 
 * Risk Levels:
 * - Critical: IEP > 20% of batch (donate)
 * - Moderate: IEP 0-10% of batch (discount)
 * - Low: IEP < 0 (maintain price)
 */
export const batchRiskService = {
    /**
     * Calculate IEP for a single batch
     * @param batch - Inventory batch
     * @param forecasts - TimesFM forecast array for the product
     * @returns IEP value (positive = excess, negative = will sell out)
     */
    calculateIEP(batch: InventoryBatch, forecasts: Array<{ timestamp: string; value: number }>): number {
        const today = new Date();
        const expirationDate = new Date(batch.expiration_date);

        // Only sum forecasts between today and expiration
        const relevantForecasts = forecasts.filter(f => {
            const forecastDate = new Date(f.timestamp);
            return forecastDate >= today && forecastDate <= expirationDate;
        });

        const totalForecastedDemand = relevantForecasts.reduce((sum, f) => sum + f.value, 0);

        // IEP = Current Stock - Forecasted Demand
        return batch.current_quantity - totalForecastedDemand;
    },

    /**
     * Classify risk level based on IEP
     * @param iep - Probable Excess Index
     * @param batchQty - Total batch quantity
     * @returns Risk level classification
     */
    classifyRisk(iep: number, batchQty: number): 'critical' | 'moderate' | 'low' {
        if (batchQty === 0) return 'low';

        const excessPercentage = (iep / batchQty) * 100;

        if (excessPercentage > 20) return 'critical';  // >20% excess
        if (excessPercentage > 0) return 'moderate';   // 0-20% excess
        return 'low';                                   // No excess (will sell out)
    },

    /**
     * Suggest action based on risk level and days left
     * @param riskLevel - Classification from classifyRisk
     * @param daysLeft - Days until expiration
     * @param iepPercentage - IEP as percentage of batch
     * @returns Suggested action and discount if applicable
     */
    suggestAction(
        riskLevel: 'critical' | 'moderate' | 'low',
        daysLeft: number,
        iepPercentage: number
    ): { action: 'donate' | 'discount' | 'maintain'; discountPercentage?: number } {
        if (riskLevel === 'critical' && daysLeft <= 2) {
            return { action: 'donate' }; // Flag for Cáritas
        }

        if (riskLevel === 'critical') {
            // Aggressive discount for high excess
            return { action: 'discount', discountPercentage: 50 };
        }

        if (riskLevel === 'moderate') {
            // Moderate discount based on days left
            const discount = daysLeft <= 3 ? 30 : 20;
            return { action: 'discount', discountPercentage: discount };
        }

        return { action: 'maintain' };
    },

    /**
     * Assess risk for all batches of a product
     * @param productId - Product ID
     * @param productName - Product name for forecast lookup
     * @returns Array of batch risk assessments
     */
    async assessBatchRisk(productId: string, productName: string): Promise<BatchRiskAssessment[]> {
        try {
            // Get all active batches for this product
            const batches = await inventoryBatchesService.getBatchesByProduct(productId);
            const activeBatches = batches.filter(b => b.status === 'active' && b.current_quantity > 0);

            if (activeBatches.length === 0) {
                return [];
            }

            // Get TimesFM forecast for this product
            const forecasts = await timesFmService.forecastByProduct(productName, 14);

            if (forecasts.length === 0) {
                console.warn(`No forecasts available for ${productName}`);
                // Fallback: return basic assessments without IEP
                return activeBatches.map(batch => this.createFallbackAssessment(batch, productName));
            }

            // Calculate IEP for each batch
            const assessments = activeBatches.map(batch => {
                const today = new Date();
                const expirationDate = new Date(batch.expiration_date);
                const daysLeft = Math.ceil((expirationDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

                const iep = this.calculateIEP(batch, forecasts);
                const iepPercentage = (iep / batch.current_quantity) * 100;
                const riskLevel = this.classifyRisk(iep, batch.current_quantity);
                const { action, discountPercentage } = this.suggestAction(riskLevel, daysLeft, iepPercentage);

                // Sum forecasted demand for display
                const relevantForecasts = forecasts.filter(f => {
                    const forecastDate = new Date(f.timestamp);
                    return forecastDate >= today && forecastDate <= expirationDate;
                });
                const forecastedDemand = relevantForecasts.reduce((sum, f) => sum + f.value, 0);

                return {
                    batchId: batch.sku,
                    productId,
                    productName,
                    currentQty: batch.current_quantity,
                    expirationDate: batch.expiration_date,
                    daysLeft,
                    forecastedDemand,
                    iep,
                    iepPercentage,
                    riskLevel,
                    suggestedAction: action,
                    discountPercentage
                };
            });

            // Sort by risk level (critical first), then by days left
            return assessments.sort((a, b) => {
                const riskOrder = { critical: 3, moderate: 2, low: 1 };
                const riskDiff = riskOrder[b.riskLevel] - riskOrder[a.riskLevel];
                if (riskDiff !== 0) return riskDiff;
                return a.daysLeft - b.daysLeft;
            });

        } catch (error) {
            console.error(`Error assessing batch risk for ${productName}:`, error);
            return [];
        }
    },

    /**
     * Fallback assessment when forecasts are unavailable
     */
    createFallbackAssessment(batch: InventoryBatch, productName: string): BatchRiskAssessment {
        const today = new Date();
        const expirationDate = new Date(batch.expiration_date);
        const daysLeft = Math.ceil((expirationDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

        // Simple heuristic: if expires in <= 2 days, assume critical
        const riskLevel = daysLeft <= 2 ? 'critical' : daysLeft <= 5 ? 'moderate' : 'low';
        const action = riskLevel === 'critical' && daysLeft <= 2 ? 'donate' :
            riskLevel === 'critical' ? 'discount' :
                riskLevel === 'moderate' ? 'discount' : 'maintain';

        return {
            batchId: batch.sku,
            productId: batch.product_id,
            productName,
            currentQty: batch.current_quantity,
            expirationDate: batch.expiration_date,
            daysLeft,
            forecastedDemand: 0,
            iep: 0,
            iepPercentage: 0,
            riskLevel,
            suggestedAction: action,
            discountPercentage: riskLevel !== 'low' ? 30 : undefined
        };
    },

    /**
     * Get all critical batches across all products (for donation alerts)
     * @returns Critical batches that should be donated
     */
    async getCriticalBatches(): Promise<BatchRiskAssessment[]> {
        // This would need to iterate through all products
        // For now, returning empty array - to be implemented with full product scan
        console.warn('getCriticalBatches not yet implemented for full product scan');
        return [];
    }
};
