import { timesFmService, ForecastResult } from './timesFmService';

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
    private inFlightRequests: Map<string, Promise<ForecastResult[]>> = new Map();
    private readonly CACHE_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours (1 day) - 1 API call per user per day
    private readonly STORAGE_KEY = 'negentropy_forecast_cache';
    private readonly CACHE_VERSION = '2.2'; // Increment for Nixtla + 24h cache
    private readonly VERSION_KEY = 'negentropy_forecast_cache_version';

    constructor() {
        this.checkCacheVersion();
        this.loadFromStorage();
    }

    /**
     * Check cache version and clear if outdated
     */
    private checkCacheVersion(): void {
        const storedVersion = localStorage.getItem(this.VERSION_KEY);
        if (storedVersion !== this.CACHE_VERSION) {
            console.log(`🔄 Cache version mismatch (stored: ${storedVersion}, current: ${this.CACHE_VERSION}). Clearing cache...`);
            localStorage.removeItem(this.STORAGE_KEY);
            localStorage.setItem(this.VERSION_KEY, this.CACHE_VERSION);
        }
    }

    /**
     * Load cache from localStorage
     */
    private loadFromStorage(): void {
        try {
            const stored = localStorage.getItem(this.STORAGE_KEY);
            if (stored) {
                const parsed = JSON.parse(stored);
                // Filter out expired entries immediately
                this.cache = {};
                Object.keys(parsed).forEach(key => {
                    if (Date.now() < parsed[key].expiresAt) {
                        this.cache[key] = parsed[key];
                    }
                });
                console.log(`📦 Loaded ${Object.keys(this.cache).length} valid forecast entries from storage`);
            }
        } catch (e) {
            console.warn('Failed to load forecast cache from storage', e);
        }
    }

    /**
     * Save cache to localStorage
     */
    private saveToStorage(): void {
        try {
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.cache));
        } catch (e) {
            console.warn('Failed to save forecast cache to storage', e);
        }
    }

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
     * Get forecast from cache or fetch from TimesFM
     */
    async getForecast(
        userId: string,
        historicalData: Array<{ date: string; value: number }>,
        horizon: number = 7,
        frequency: string = 'D'
    ): Promise<ForecastResult[]> {
        const cacheKey = this.getCacheKey(userId, horizon, frequency);

        // 1. Check memory cache first
        if (this.cache[cacheKey] && this.isCacheValid(this.cache[cacheKey])) {
            console.log('📦 Using cached TimesFM forecast (Memory/Storage)');
            return this.cache[cacheKey].data;
        }

        // 2. Check for an in-flight request (Deduplication)
        if (this.inFlightRequests.has(cacheKey)) {
            console.log('🔄 Joining existing in-flight TimesFM request...');
            return this.inFlightRequests.get(cacheKey)!;
        }

        // 3. Fetch fresh forecast
        console.log('🔮 Fetching fresh TimesFM forecast');

        const forecastPromise = (async () => {
            try {
                const forecast = await timesFmService.forecast(historicalData, horizon, frequency);

                // Cache the result
                this.cache[cacheKey] = {
                    data: forecast,
                    timestamp: Date.now(),
                    expiresAt: Date.now() + this.CACHE_DURATION_MS
                };

                this.saveToStorage();
                return forecast;
            } catch (error) {
                console.error('Error fetching TimesFM forecast:', error);

                // Return stale cache if available as a safety fallback
                if (this.cache[cacheKey]) {
                    console.warn('⚠️ Using stale cache due to API error');
                    return this.cache[cacheKey].data;
                }

                throw error;
            } finally {
                // Clear from in-flight requests once settled
                this.inFlightRequests.delete(cacheKey);
            }
        })();

        // Track this promise
        this.inFlightRequests.set(cacheKey, forecastPromise);

        return forecastPromise;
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
        this.saveToStorage();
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
        let deleted = 0;
        Object.keys(this.cache).forEach(key => {
            if (!this.isCacheValid(this.cache[key])) {
                delete this.cache[key];
                deleted++;
            }
        });
        if (deleted > 0) {
            this.saveToStorage();
            console.log(`🧹 Cleaned ${deleted} expired cache entries`);
        }
    }
}

export const forecastCacheService = new ForecastCacheService();
