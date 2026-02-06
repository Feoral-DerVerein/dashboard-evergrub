/**
 * Comerzzia POS API Type Definitions
 * 
 * Enterprise-grade TypeScript types for Comerzzia POS REST API integration.
 * Supports multi-store operations, GDPR compliance, and incremental data sync.
 * 
 * @module comerzzia-types
 * @version 1.0.0
 * @author Negentropy AI
 */

// ============================================================================
// RAW API RESPONSE TYPES (as received from Comerzzia)
// ============================================================================

/**
 * Product entity from Comerzzia POS
 * Represents a catalog item with pricing and inventory metadata
 */
export interface ComerzziaProduct {
    /** Unique product identifier (UUID or internal ID) */
    id: string;

    /** Stock Keeping Unit - unique SKU code */
    sku: string;

    /** Product display name */
    name: string;

    /** Category classification (e.g., "Bakery", "Dairy", "Fresh Produce") */
    category: string;

    /** Base price (excluding VAT) */
    price: number;

    /** VAT rate (e.g., 21 for 21%) */
    vat: number;

    /** Store identifier where this product is available */
    store_id: string;

    /** ISO 8601 timestamp of creation */
    created_at: string;

    /** ISO 8601 timestamp of last update */
    updated_at: string;

    // Optional fields
    /** ISO 8601 expiration date (for perishables) - CRITICAL for waste prediction */
    expiration_date?: string;

    /** Barcode (EAN-13, UPC, etc.) */
    barcode?: string;

    /** Supplier name or ID */
    supplier?: string;

    /** Brand name */
    brand?: string;

    /** Product image URL */
    image_url?: string;
}

/**
 * Sales transaction (ticket) from Comerzzia POS
 * Represents a completed sale with line items
 * 
 * GDPR Note: NO customer personal data included
 */
export interface ComerzziaSale {
    /** Unique ticket/receipt ID */
    ticket_id: string;

    /** Store where sale occurred */
    store_id: string;

    /** ISO 8601 timestamp of transaction */
    timestamp: string;

    /** Line items in this sale */
    items: ComerzziaLineItem[];

    /** Total sale amount (including VAT) */
    total_amount: number;

    /** Payment method (cash, card, mobile, etc.) */
    payment_method: 'CASH' | 'CARD' | 'MOBILE' | 'OTHER';

    /** Currency code (ISO 4217) */
    currency?: string;

    /** Employee/cashier ID (optional, for fraud detection) */
    cashier_id?: string;

    // GDPR Compliance: Excluded fields
    // ❌ customer_id
    // ❌ customer_name
    // ❌ customer_email
    // ❌ customer_phone
}

/**
 * Line item within a sale transaction
 */
export interface ComerzziaLineItem {
    /** Product SKU sold */
    sku: string;

    /** Product name (for readability) */
    product_name: string;

    /** Quantity sold */
    quantity: number;

    /** Price per unit */
    unit_price: number;

    /** Total line amount (quantity × unit_price - discount) */
    total: number;

    /** Discount applied to this line (if any) */
    discount?: number;

    /** VAT amount for this line */
    vat_amount?: number;
}

/**
 * Inventory/stock level snapshot
 * Real-time stock availability per store
 */
export interface ComerzziaInventory {
    /** Product SKU */
    sku: string;

    /** Product name */
    product_name: string;

    /** Store identifier */
    store_id: string;

    /** Current stock quantity */
    stock_quantity: number;

    /** ISO 8601 timestamp of last stock update */
    last_updated: string;

    /** Expiration date (for perishables) */
    expiration_date?: string;

    /** Warehouse location/section (e.g., "A-12", "Cold Storage") */
    location?: string;

    /** Minimum stock threshold (reorder level) */
    min_stock?: number;

    /** Maximum stock capacity */
    max_stock?: number;
}

/**
 * Stock movement (inbound/outbound/transfer)
 * Tracks inventory changes for auditing and waste analysis
 */
export interface ComerzziaStockMovement {
    /** Unique movement ID */
    id: string;

    /** Product SKU affected */
    sku: string;

    /** Store where movement occurred */
    store_id: string;

    /** Type of movement */
    movement_type: 'INBOUND' | 'OUTBOUND' | 'TRANSFER' | 'ADJUSTMENT' | 'WASTE' | 'DONATION';

    /** Quantity moved (positive for inbound, negative for outbound) */
    quantity: number;

    /** ISO 8601 timestamp of movement */
    timestamp: string;

    /** Reason for movement */
    reason?: string;

    /** Destination store ID (for transfers) */
    destination_store_id?: string;

    /** Source store ID (for transfers) */
    source_store_id?: string;

    /** User who initiated the movement */
    user_id?: string;
}

// ============================================================================
// API CONFIGURATION
// ============================================================================

/**
 * Configuration for Comerzzia API client
 */
export interface ComerzziaConfig {
    /** Base API URL (e.g., https://api.comerzzia.com/v1) */
    apiBaseUrl: string;

    /** API authentication key */
    apiKey: string;

    /** List of store IDs to sync (multi-store support) */
    storeIds: string[];

    /** Request timeout in milliseconds (default: 30000) */
    timeout?: number;

    /** Number of retry attempts on failure (default: 3) */
    retryAttempts?: number;

    /** Delay between retries in ms (default: 1000) */
    retryDelay?: number;

    /** Enable request/response logging (default: false) */
    debug?: boolean;
}

// ============================================================================
// API RESPONSE WRAPPERS
// ============================================================================

/**
 * Paginated API response wrapper
 * Standard pagination structure from Comerzzia
 */
export interface ComerzziaPaginatedResponse<T> {
    /** Array of data items */
    data: T[];

    /** Pagination metadata */
    pagination: {
        /** Current page number (1-indexed) */
        page: number;

        /** Items per page */
        per_page: number;

        /** Total number of items */
        total: number;

        /** Whether more pages exist */
        has_more: boolean;

        /** Total number of pages */
        total_pages?: number;
    };
}

/**
 * Standard API error response from Comerzzia
 */
export interface ComerzziaErrorResponse {
    /** Error HTTP status code */
    status: number;

    /** Error code (e.g., "INVALID_API_KEY") */
    code: string;

    /** Human-readable error message */
    message: string;

    /** Additional error details */
    details?: Record<string, any>;

    /** Request ID for support */
    request_id?: string;
}

/**
 * Sync summary returned after data ingestion
 */
export interface ComerrziaSyncSummary {
    /** Sync job ID */
    sync_id: string;

    /** Timestamp when sync started */
    started_at: string;

    /** Timestamp when sync completed */
    completed_at: string;

    /** Store IDs included in sync */
    store_ids: string[];

    /** Summary per entity type */
    summary: {
        products: {
            fetched: number;
            saved: number;
            errors: number;
        };
        sales: {
            fetched: number;
            saved: number;
            errors: number;
        };
        inventory: {
            fetched: number;
            saved: number;
            errors: number;
        };
        stock_movements: {
            fetched: number;
            saved: number;
            errors: number;
        };
    };

    /** Any errors encountered */
    errors: ComerzziaErrorResponse[];
}

// ============================================================================
// NORMALIZED SCHEMAS (for Firestore storage)
// ============================================================================

/**
 * Normalized product schema for Firestore
 * Extends ComerzziaProduct with metadata
 */
export interface NormalizedComerzziaProduct extends ComerzziaProduct {
    /** Tenant ID (for multi-tenancy) */
    tenant_id: string;

    /** Sync timestamp */
    synced_at: string;

    /** Data source identifier */
    source: 'comerzzia';

    /** Raw API response (for debugging) */
    _raw?: Partial<ComerzziaProduct>;
}

/**
 * Normalized sale schema for Firestore
 */
export interface NormalizedComerzziaSale extends ComerzziaSale {
    tenant_id: string;
    synced_at: string;
    source: 'comerzzia';
    _raw?: Partial<ComerzziaSale>;
}

/**
 * Normalized inventory schema for Firestore
 */
export interface NormalizedComerzziaInventory extends ComerzziaInventory {
    tenant_id: string;
    synced_at: string;
    source: 'comerzzia';
    _raw?: Partial<ComerzziaInventory>;
}

// ============================================================================
// RATE LIMITING
// ============================================================================

/**
 * Rate limit metadata
 * Tracks API usage to avoid exceeding Comerzzia limits
 */
export interface RateLimitInfo {
    /** Requests allowed per minute */
    limit: number;

    /** Requests remaining in current window */
    remaining: number;

    /** Timestamp when rate limit resets */
    reset_at: string;
}

// ============================================================================
// EXPORTS
// ============================================================================

export type ComerzziaEntity =
    | ComerzziaProduct
    | ComerzziaSale
    | ComerzziaInventory
    | ComerzziaStockMovement;

export type NormalizedComerzziaEntity =
    | NormalizedComerzziaProduct
    | NormalizedComerzziaSale
    | NormalizedComerzziaInventory;
