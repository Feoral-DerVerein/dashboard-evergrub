/**
 * Hugging Face TimesFM Service
 * 
 * Provides time-series forecasting using Google's TimesFM model
 * hosted on Hugging Face Inference API (FREE tier).
 */

const HF_API_URL = "https://api-inference.huggingface.co/models/google/timesfm-1.0-200m";

interface TimeSeriesPoint {
    date: string;
    value: number;
}

interface ForecastResult {
    timestamp: string;
    value: number;
}

export const huggingFaceTimesFMService = {
    /**
     * Generate forecast using TimesFM via Hugging Face
     * @param history - Historical time series data points
     * @param horizon - Number of future points to predict
     * @returns Forecasted values
     */
    async forecast(
        history: TimeSeriesPoint[],
        horizon: number = 7
    ): Promise<ForecastResult[]> {
        const apiKey = import.meta.env.VITE_HUGGINGFACE_API_KEY;

        if (!apiKey) {
            console.error("❌ Hugging Face API Key missing");
            throw new Error("VITE_HUGGINGFACE_API_KEY not configured");
        }

        try {
            console.log(`🔮 Calling Hugging Face TimesFM...`);
            console.log(`   History points: ${history.length}, Horizon: ${horizon}`);

            // Extract values for the model
            const values = history.map(h => h.value);

            // Hugging Face Inference API payload
            // Note: TimesFM on HF may have specific input format requirements
            const payload = {
                inputs: {
                    past_values: values,
                    future_length: horizon
                },
                options: {
                    wait_for_model: true // Wait if model is loading (cold start)
                }
            };

            const response = await fetch(HF_API_URL, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${apiKey}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                const errorText = await response.text();
                console.error(`❌ HF API Error (${response.status}):`, errorText);

                // Handle common errors
                if (response.status === 503) {
                    throw new Error("Model is loading. Please try again in a few seconds.");
                } else if (response.status === 401) {
                    throw new Error("Invalid Hugging Face API key.");
                } else if (response.status === 429) {
                    throw new Error("Rate limit exceeded. Please try again later.");
                }

                throw new Error(`Hugging Face API error: ${response.status}`);
            }

            const result = await response.json();
            console.log("✅ TimesFM prediction received from Hugging Face");

            // Parse the response
            // Note: HF's response format may vary, adjust as needed
            let forecastValues: number[] = [];

            if (Array.isArray(result)) {
                forecastValues = result;
            } else if (result.forecasts && Array.isArray(result.forecasts)) {
                forecastValues = result.forecasts;
            } else if (result.predictions && Array.isArray(result.predictions)) {
                forecastValues = result.predictions;
            } else {
                console.warn("Unexpected HF response format:", result);
                throw new Error("Unexpected response format from Hugging Face");
            }

            // Generate timestamps for forecast
            const lastDate = new Date(history[history.length - 1].date);
            const forecasts: ForecastResult[] = forecastValues.map((value, idx) => {
                const forecastDate = new Date(lastDate);
                forecastDate.setDate(forecastDate.getDate() + (idx + 1));
                return {
                    timestamp: forecastDate.toISOString().split('T')[0],
                    value: value
                };
            });

            return forecasts;

        } catch (error: any) {
            console.error("❌ Hugging Face TimesFM Error:", error.message);
            throw error;
        }
    },

    /**
     * Check if the service is properly configured
     */
    isConfigured(): boolean {
        return !!import.meta.env.VITE_HUGGINGFACE_API_KEY;
    }
};
