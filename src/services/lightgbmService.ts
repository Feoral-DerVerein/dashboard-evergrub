/**
 * LightGBM Forecast Service
 * Calls the deployed Cloud Function to generate forecasts
 */

const LIGHTGBM_CLOUD_FUNCTION_URL = 'https://europe-west3-negentropyai.cloudfunctions.net/lgbm-forecast';

export interface ForecastGenerationResult {
    success: boolean;
    results: Array<{
        product_id: string;
        product_name: string;
        status: 'success' | 'skipped';
        reason?: string;
        forecast_days?: number;
    }>;
    total_processed: number;
    successful: number;
}

export const lightgbmService = {
    /**
     * Generate forecasts for all products or specific product IDs
     */
    async generateForecasts(
        tenantId: string,
        productIds?: string[],
        horizon: number = 7
    ): Promise<ForecastGenerationResult> {
        try {
            const response = await fetch(LIGHTGBM_CLOUD_FUNCTION_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    tenant_id: tenantId,
                    product_ids: productIds || [],
                    horizon
                })
            });

            if (!response.ok) {
                throw new Error(`Cloud Function error: ${response.statusText}`);
            }

            const result = await response.json();
            return result;
        } catch (error) {
            console.error('Error calling LightGBM Cloud Function:', error);
            throw error;
        }
    },

    /**
     * Check if user has sufficient data for forecasting (14+ days)
     */
    async canGenerateForecasts(tenantId: string): Promise<boolean> {
        // TODO: Implement check against BigQuery or Firestore
        // For now, always return true and let Cloud Function handle it
        return true;
    }
};
