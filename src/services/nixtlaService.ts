import { getFunctions, httpsCallable } from 'firebase/functions';

export interface ForecastResult {
    timestamp: string;
    value: number;
    lo_90?: number;
    hi_90?: number;
}

// Alias for backwards compatibility
type TimeGPTForecast = ForecastResult;

interface HistoricalDataPoint {
    date: string;
    value: number;
}

export const nixtlaService = {
    /**
     * Checks if Nixtla is configured
     */
    isConfigured(): boolean {
        // Always return true since we're using Cloud Function
        // The Cloud Function will handle the API key
        return true;
    },

    /**
     * Calls the Nixtla Cloud Function for forecasting
     * @param history Historical data points
     * @param horizon Number of future periods to predict
     * @param frequency Frequency of data (D for daily, H for hourly, etc.)
     */
    async forecast(history: HistoricalDataPoint[], horizon: number = 7, frequency: string = 'D'): Promise<TimeGPTForecast[]> {
        console.log('🌩️ Calling Nixtla via Firebase Cloud Function...');
        console.log(`   Data points: ${history.length}, Horizon: ${horizon}, Frequency: ${frequency}`);

        try {
            // Get Firebase Functions instance
            const functions = getFunctions();

            // Call the Cloud Function
            const getNixtlaForecast = httpsCallable(functions, 'getNixtlaForecast');

            console.log('📤 Sending request to Cloud Function...');

            const result = await getNixtlaForecast({
                history,
                horizon,
                frequency
            });

            const data = result.data as any;

            console.log('📥 Cloud Function response received');
            console.log('   Success:', data.success);

            if (data.success && data.forecasts) {
                console.log(`✅ Received ${data.forecasts.length} forecasts from Nixtla`);
                console.log('   Sample:', data.forecasts.slice(0, 3));
                return data.forecasts;
            } else {
                console.warn('⚠️ Unexpected Cloud Function response:', data);
                return [];
            }

        } catch (error: any) {
            console.error('❌ Nixtla Cloud Function Error:', error);
            console.error('   Code:', error.code);
            console.error('   Message:', error.message);
            console.error('   Details:', error.details);

            // Provide helpful error messages
            if (error.code === 'unauthenticated') {
                throw new Error('User must be logged in to generate forecasts');
            } else if (error.code === 'failed-precondition') {
                throw new Error('Nixtla API key not configured in Firebase Functions');
            } else {
                throw new Error(`Nixtla forecast failed: ${error.message}`);
            }
        }
    },

    /**
     * Tests connection to Firebase Cloud Functions
     */
    async testConnection(): Promise<any> {
        console.log('🧪 Testing Firebase Cloud Functions connection...');
        try {
            const functions = getFunctions();
            const debugEcho = httpsCallable(functions, 'debugEcho');
            const result = await debugEcho({ message: 'Hello from Frontend' });
            console.log('✅ debugEcho response:', result.data);
            return result.data;
        } catch (error: any) {
            console.error('❌ debugEcho failed:', error);
            throw error;
        }
    }
};
