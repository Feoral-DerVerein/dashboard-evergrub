
interface TimeGPTForecast {
    timestamp: string;
    value: number;
    lo_90?: number;
    hi_90?: number;
}

interface HistoricalDataPoint {
    date: string;
    value: number;
}

export const nixtlaService = {
    /**
     * Checks if Nixtla is configured
     */
    isConfigured(): boolean {
        return !!import.meta.env.VITE_NIXTLA_API_KEY;
    },

    /**
     * Calls the TimeGPT API for forecasting
     * @param history Historical data points
     * @param horizon Number of future periods to predict
     * @param frequency Frequency of data (D for daily, H for hourly, etc.)
     */
    async forecast(history: HistoricalDataPoint[], horizon: number = 7, frequency: string = 'D'): Promise<TimeGPTForecast[]> {
        const apiKey = import.meta.env.VITE_NIXTLA_API_KEY;

        if (!apiKey) {
            console.warn('Nixtla API key not found. Falling back to internal engine.');
            return [];
        }

        try {
            // Structure specific to TimeGPT API
            // Note: This is a simplified fetch. In production, consider using the official SDK if available or robust fetch with retry.
            // Endpoint: https://dashboard.nixtla.io/api/timegpt
            // Usually requires POST to https://api.nixtla.io/forecast

            const payload = {
                y: history.map(h => h.value),
                x: history.map(h => h.date),
                fh: horizon,
                freq: frequency,
                clean_ex_first: true
            };

            const response = await fetch('https://api.nixtla.io/forecast', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                throw new Error(`Nixtla API Error: ${response.statusText}`);
            }

            const data = await response.json();

            // Parse response assuming standard TimeGPT format
            // Adjust parsing logic based on actual API response structure
            if (data && data.forecast) {
                return Object.keys(data.forecast).map((date, index) => ({
                    timestamp: date,
                    value: data.forecast[date],
                    // TimeGPT often returns confidence intervals if requested
                }));
            }

            // Fallback for demo if API structure differs or using mock for now
            return [];

        } catch (error) {
            console.error('Nixtla Forecast Failed:', error);
            throw error; // Let caller handle fallback
        }
    }
};
