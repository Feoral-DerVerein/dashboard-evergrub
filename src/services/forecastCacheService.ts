import { nixtlaService, ForecastResult } from './nixtlaService';

interface CachedForecast {
    data: ForecastResult[];
    timestamp: number;
    expiresAt: number;
}

interface ForecastCache {
    [key: string]: CachedForecast;
}

class ForecastCacheService {
    private cache: ForecastCache = {};
    private readonly CACHE_DURATION_MS = 60 * 60 * 1000; // 1 hour

    /**
     * Generate cache key from forecast parameters
     */
    private getCacheKey(userId: string, horizon: number, frequency: string): string {
        return `${userId}_${horizon}_${frequency}`;
    }

    /**
     * Check if cached forecast is still valid
     */
    private isCacheValid(cached: CachedForecast): boolean {
        return Date.now() < cached.expiresAt;
    }

    /**
     * Get forecast from cache or fetch from Nixtla
     */
    async getForecast(
        userId: string,
        historicalData: Array<{ date: string; value: number }>,
        horizon: number = 7,
        frequency: string = 'D'
    ): Promise<ForecastResult[]> {
        const cacheKey = this.getCacheKey(userId, horizon, frequency);

        // Check cache first
        if (this.cache[cacheKey] && this.isCacheValid(this.cache[cacheKey])) {
            console.log('📦 Using cached Nixtla forecast');
            return this.cache[cacheKey].data;
        }

        // Fetch fresh forecast
        console.log('🔮 Fetching fresh Nixtla forecast');
        try {
            const forecast = await nixtlaService.forecast(historicalData, horizon, frequency);

            // Cache the result
            this.cache[cacheKey] = {
                data: forecast,
                timestamp: Date.now(),
                expiresAt: Date.now() + this.CACHE_DURATION_MS
            };

            return forecast;
        } catch (error) {
            console.error('Error fetching Nixtla forecast:', error);

            // Return stale cache if available
            if (this.cache[cacheKey]) {
                console.warn('⚠️ Using stale cache due to API error');
                return this.cache[cacheKey].data;
            }

            throw error;
        }
    }

    /**
     * Invalidate cache for specific user or all
     */
    invalidateCache(userId?: string): void {
        if (userId) {
            Object.keys(this.cache).forEach(key => {
                if (key.startsWith(userId)) {
                    delete this.cache[key];
                }
            });
            console.log(`🗑️ Invalidated cache for user: ${userId}`);
        } else {
            this.cache = {};
            console.log('🗑️ Invalidated all forecast cache');
        }
    }

    /**
     * Get cache statistics
     */
    getCacheStats(): { totalEntries: number; validEntries: number } {
        const totalEntries = Object.keys(this.cache).length;
        const validEntries = Object.values(this.cache).filter(c => this.isCacheValid(c)).length;
        return { totalEntries, validEntries };
    }

    /**
     * Clean expired cache entries
     */
    cleanExpiredCache(): void {
        Object.keys(this.cache).forEach(key => {
            if (!this.isCacheValid(this.cache[key])) {
                delete this.cache[key];
            }
        });
        console.log('🧹 Cleaned expired cache entries');
    }
}

export const forecastCacheService = new ForecastCacheService();
