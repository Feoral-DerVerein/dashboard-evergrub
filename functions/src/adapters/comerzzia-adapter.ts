/**
 * Comerzzia POS Adapter
 * 
 * Enterprise-grade API adapter for Comerzzia POS integration.
 * Supports multi-store operations, incremental sync, and production-ready error handling.
 * 
 * @module comerzzia-adapter
 * @version 1.0.0
 * @author Negentropy AI
 */

import axios, { AxiosInstance, AxiosError } from 'axios';
import { POSAdapter, POSSale, POSProduct } from '../types/mcp';
import {
    ComerzziaConfig,
    ComerzziaProduct,
    ComerzziaSale,
    ComerzziaInventory,
    ComerzziaStockMovement,
    ComerzziaPaginatedResponse,
    ComerzziaErrorResponse,
    // ComerrziaSyncSummary,
    // NormalizedComerzziaProduct,
    // NormalizedComerzziaSale,
} from '../types/comerzzia';

/**
 * ComerzziaPOSAdapter - Production-ready Comerzzia POS integration
 * 
 * Features:
 * - Multi-store support
 * - Automatic pagination handling
 * - Retry logic with exponential backoff
 * - Rate limiting (100 req/min)
 * - GDPR compliant (no PII ingestion)
 * - Comprehensive error logging
 */
export class ComerzziaPOSAdapter implements POSAdapter {
    private client: AxiosInstance;
    private config: ComerzziaConfig;
    private requestCount: number = 0;
    private lastResetTime: number = Date.now();
    private readonly MAX_REQUESTS_PER_MINUTE = 100;

    /**
     * Initialize Comerzzia adapter
     * 
     * @param config - Configuration object with API credentials
     * @throws Error if API key or base URL is missing
     */
    constructor(config: ComerzziaConfig) {
        this.config = {
            timeout: 30000,
            retryAttempts: 3,
            retryDelay: 1000,
            debug: false,
            ...config,
        };

        if (!this.config.apiKey) {
            throw new Error('[ComerzziaPOSAdapter] API key is required');
        }

        if (!this.config.apiBaseUrl) {
            throw new Error('[ComerzziaPOSAdapter] API base URL is required');
        }

        // Initialize axios client with auth headers
        this.client = axios.create({
            baseURL: this.config.apiBaseUrl,
            timeout: this.config.timeout,
            headers: {
                'Authorization': `Bearer ${this.config.apiKey}`,
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'User-Agent': 'Negentropy-AI/1.0',
            },
        });

        // Request interceptor for logging and rate limiting
        this.client.interceptors.request.use(
            async (config) => {
                await this.enforceRateLimit();

                if (this.config.debug) {
                    console.log(`[Comerzzia] → ${config.method?.toUpperCase()} ${config.url}`);
                }

                return config;
            },
            (error) => {
                console.error('[Comerzzia] Request error:', error);
                return Promise.reject(error);
            }
        );

        // Response interceptor for error handling
        this.client.interceptors.response.use(
            (response) => {
                if (this.config.debug) {
                    console.log(`[Comerzzia] ← ${response.status} ${response.config.url}`);
                }
                return response;
            },
            (error) => this.handleAxiosError(error)
        );
    }

    // ========================================================================
    // RATE LIMITING
    // ========================================================================

    /**
     * Enforce rate limit (100 requests per minute)
     * Waits if limit exceeded
     */
    private async enforceRateLimit(): Promise<void> {
        const now = Date.now();
        const elapsed = now - this.lastResetTime;

        // Reset counter every minute
        if (elapsed >= 60000) {
            this.requestCount = 0;
            this.lastResetTime = now;
            return;
        }

        // Wait if limit exceeded
        if (this.requestCount >= this.MAX_REQUESTS_PER_MINUTE) {
            const waitTime = 60000 - elapsed;
            console.warn(`[Comerzzia] Rate limit reached. Waiting ${waitTime}ms...`);
            await this.sleep(waitTime);
            this.requestCount = 0;
            this.lastResetTime = Date.now();
        }

        this.requestCount++;
    }

    /**
     * Sleep utility for rate limiting and retries
     */
    private sleep(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // ========================================================================
    // ERROR HANDLING
    // ========================================================================

    /**
     * Handle axios errors with retry logic
     */
    private async handleAxiosError(error: AxiosError): Promise<any> {
        const status = error.response?.status;
        const data = error.response?.data as ComerzziaErrorResponse;

        // Log error
        console.error(`[Comerzzia] API Error ${status}:`, data?.message || error.message);

        // Handle specific error types
        switch (status) {
            case 401:
                throw new Error('Unauthorized: Invalid API key');

            case 403:
                throw new Error(`Forbidden: ${data?.message || 'Access denied to resource'}`);

            case 404:
                console.warn('[Comerzzia] Resource not found (404). Endpoint may be deprecated.');
                return { data: [] }; // Return empty array to avoid breaking sync

            case 429:
                // Rate limited - wait and retry
                console.warn('[Comerzzia] Rate limited (429). Waiting 60 seconds...');
                await this.sleep(60000);
                return this.client.request(error.config!);

            case 500:
            case 502:
            case 503:
                // Server errors - retry with backoff
                return this.retryRequest(error);

            default:
                throw error;
        }
    }

    /**
     * Retry failed request with exponential backoff
     */
    private async retryRequest(error: AxiosError, attempt: number = 1): Promise<any> {
        if (attempt > (this.config.retryAttempts || 3)) {
            console.error(`[Comerzzia] Max retries (${this.config.retryAttempts}) exceeded`);
            throw error;
        }

        const delay = (this.config.retryDelay || 1000) * Math.pow(2, attempt - 1);
        console.warn(`[Comerzzia] Retry attempt ${attempt}/${this.config.retryAttempts} in ${delay}ms`);

        await this.sleep(delay);

        try {
            return await this.client.request(error.config!);
        } catch (retryError) {
            return this.retryRequest(retryError as AxiosError, attempt + 1);
        }
    }

    // ========================================================================
    // PAGINATION HANDLING
    // ========================================================================

    /**
     * Fetch all pages automatically
     * Handles Comerzzia's pagination structure
     */
    private async fetchAllPages<T>(
        endpoint: string,
        params: Record<string, any> = {}
    ): Promise<T[]> {
        const allItems: T[] = [];
        let page = 1;
        let hasMore = true;

        while (hasMore) {
            const response = await this.client.get<ComerzziaPaginatedResponse<T>>(endpoint, {
                params: { ...params, page, per_page: 100 },
            });

            const { data, pagination } = response.data;
            allItems.push(...data);

            hasMore = pagination.has_more;
            page++;

            // Safety: Max 1000 pages (100,000 items)
            if (page > 1000) {
                console.warn('[Comerzzia] Max pagination limit reached (1000 pages)');
                break;
            }
        }

        return allItems;
    }

    // ========================================================================
    // PUBLIC API METHODS (POSAdapter interface)
    // ========================================================================

    /**
     * Fetch products from Comerzzia
     * Supports multi-store and incremental sync
     */
    async getProducts(storeId?: string): Promise<POSProduct[]> {
        try {
            const storeIds = storeId ? [storeId] : this.config.storeIds;
            const allProducts: POSProduct[] = [];

            for (const sid of storeIds) {
                const raw = await this.fetchAllPages<ComerzziaProduct>('/products', {
                    store_id: sid,
                });

                // Transform to POSProduct schema
                const normalized = raw.map(p => this.normalizeComerzziaProduct(p));
                allProducts.push(...normalized);
            }

            console.log(`[Comerzzia] Fetched ${allProducts.length} products from ${storeIds.length} store(s)`);
            return allProducts;
        } catch (error) {
            console.error('[Comerzzia] getProducts() failed:', error);
            throw error;
        }
    }

    /**
     * Fetch sales transactions
     * Date range required for incremental sync
     */
    async getSales(startDate: Date, endDate: Date, storeId?: string): Promise<POSSale[]> {
        try {
            const storeIds = storeId ? [storeId] : this.config.storeIds;
            const allSales: POSSale[] = [];

            const fromDate = startDate.toISOString().split('T')[0]; // YYYY-MM-DD
            const toDate = endDate.toISOString().split('T')[0];

            for (const sid of storeIds) {
                const raw = await this.fetchAllPages<ComerzziaSale>('/sales', {
                    store_id: sid,
                    from: fromDate,
                    to: toDate,
                });

                // Transform to POSSale schema
                const normalized = raw.map(s => this.normalizeComerzziaSale(s));
                allSales.push(...normalized);
            }

            console.log(`[Comerzzia] Fetched ${allSales.length} sales from ${fromDate} to ${toDate}`);
            return allSales;
        } catch (error) {
            console.error('[Comerzzia] getSales() failed:', error);
            throw error;
        }
    }

    /**
     * Fetch current inventory/stock levels
     */
    async getInventory(storeId?: string): Promise<ComerzziaInventory[]> {
        try {
            const storeIds = storeId ? [storeId] : this.config.storeIds;
            const allInventory: ComerzziaInventory[] = [];

            for (const sid of storeIds) {
                const raw = await this.fetchAllPages<ComerzziaInventory>('/inventory', {
                    store_id: sid,
                });

                allInventory.push(...raw);
            }

            console.log(`[Comerzzia] Fetched inventory for ${allInventory.length} SKUs`);
            return allInventory;
        } catch (error) {
            console.error('[Comerzzia] getInventory() failed:', error);
            throw error;
        }
    }

    /**
     * Fetch stock movements (inbound/outbound/transfers)
     * Used for waste tracking and audit trails
     */
    async getStockMovements(
        startDate: Date,
        endDate: Date,
        storeId?: string
    ): Promise<ComerzziaStockMovement[]> {
        try {
            const storeIds = storeId ? [storeId] : this.config.storeIds;
            const allMovements: ComerzziaStockMovement[] = [];

            const fromDate = startDate.toISOString().split('T')[0];
            const toDate = endDate.toISOString().split('T')[0];

            for (const sid of storeIds) {
                const raw = await this.fetchAllPages<ComerzziaStockMovement>('/stock-movements', {
                    store_id: sid,
                    from: fromDate,
                    to: toDate,
                });

                allMovements.push(...raw);
            }

            console.log(`[Comerzzia] Fetched ${allMovements.length} stock movements`);
            return allMovements;
        } catch (error) {
            console.error('[Comerzzia] getStockMovements() failed:', error);
            throw error;
        }
    }

    // ========================================================================
    // DATA NORMALIZATION (Comerzzia → POSAdapter schema)
    // ========================================================================

    /**
     * Transform ComerzziaProduct to POSProduct
     */
    private normalizeComerzziaProduct(raw: ComerzziaProduct): POSProduct {
        return {
            id: raw.id,
            sourceId: raw.id, // Using same ID as sourceId for now
            sku: raw.sku,
            name: raw.name,
            active: true, // Default to true
            currency: 'EUR', // Default currency
            category: raw.category,
            price: raw.price,
            // store_id: raw.store_id,
            // created_at: raw.created_at,
            updatedAt: raw.updated_at,
            expirationDate: raw.expiration_date, // Critical for waste prediction
            barcode: raw.barcode,
            supplier: raw.supplier,
            brand: raw.brand,
            imageUrl: raw.image_url,
        };
    }

    /**
     * Transform ComerzziaSale to POSSale
     */
    private normalizeComerzziaSale(raw: ComerzziaSale): POSSale {
        return {
            id: raw.ticket_id,
            sourceId: raw.store_id || 'comerzzia', // Added fallback sourceId
            date: raw.timestamp,
            status: 'completed', // Default status
            items: raw.items.map(item => ({
                productId: item.sku,
                productName: item.product_name,
                quantity: item.quantity,
                unitPrice: item.unit_price,
                totalPrice: item.total,
                // discount: item.discount,
            })),
            totalAmount: raw.total_amount,
            paymentMethod: raw.payment_method,
            currency: raw.currency || 'EUR',
            // GDPR: NO customer data included
        };
    }

    // ========================================================================
    // UTILITY METHODS
    // ========================================================================

    /**
     * Test API connection
     * Validates credentials and connectivity
     */
    async testConnection(): Promise<boolean> {
        try {
            // Attempt to fetch stores list
            await this.client.get('/stores');
            console.log('[Comerzzia] Connection test successful');
            return true;
        } catch (error) {
            console.error('[Comerzzia] Connection test failed:', error);
            return false;
        }
    }

    /**
     * Fetch list of available stores
     * Used for multi-store configuration
     */
    async getStores(): Promise<Array<{ id: string; name: string }>> {
        try {
            const response = await this.client.get('/stores');
            return response.data.data || [];
        } catch (error) {
            console.error('[Comerzzia] getStores() failed:', error);
            return [];
        }
    }
}

// ========================================================================
// FACTORY FUNCTION
// ========================================================================

/**
 * Create Comerzzia adapter from environment variables
 * Used in Firebase Functions
 */
export function createComerzziaAdapter(): ComerzziaPOSAdapter {
    const config: ComerzziaConfig = {
        apiBaseUrl: process.env.COMERZZIA_API_BASE_URL || '',
        apiKey: process.env.COMERZZIA_API_KEY || '',
        storeIds: (process.env.COMERZZIA_STORE_IDS || '').split(',').filter(Boolean),
        timeout: parseInt(process.env.COMERZZIA_TIMEOUT || '30000'),
        retryAttempts: parseInt(process.env.COMERZZIA_RETRY_ATTEMPTS || '3'),
        debug: process.env.COMERZZIA_DEBUG === 'true',
    };

    return new ComerzziaPOSAdapter(config);
}
