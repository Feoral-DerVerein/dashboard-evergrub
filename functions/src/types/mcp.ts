export interface POSProduct {
    id: string;
    sourceId: string; // ID in the original system (Square, Shopify, etc)
    name: string;
    sku?: string;
    description?: string;
    price: number;
    currency: string;
    category?: string;
    taxRate?: number;
    active: boolean;
    metadata?: Record<string, any>;
    updatedAt?: string; // ISO 8601
    expirationDate?: string; // ISO 8601
    barcode?: string;
    supplier?: string;
    brand?: string;
    imageUrl?: string;
}

export interface POSInventory {
    productId: string;
    quantity: number;
    lowStockThreshold?: number;
    locationId?: string;
    updatedAt: string; // ISO 8601
    expirationDate?: string; // ISO 8601 (YYYY-MM-DD)
}

export interface POSSaleItem {
    productId: string;
    productName: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    taxAmount?: number;
    discountAmount?: number;
}

export interface POSSale {
    id: string;
    sourceId: string;
    orderNumber?: string;
    date: string; // ISO 8601
    status: 'completed' | 'pending' | 'cancelled' | 'refunded';
    totalAmount: number;
    taxAmount?: number;
    discountAmount?: number;
    currency: string;
    items: POSSaleItem[];
    paymentMethod?: string;
    customerId?: string;
    metadata?: Record<string, any>;
}

// MCP Tool Definitions (Abstract)
export interface MCPToolDefinition {
    name: string;
    description: string;
    inputSchema: Record<string, any>;
}

export const POS_MCP_TOOLS: MCPToolDefinition[] = [
    {
        name: "get_sales",
        description: "Retrieve sales transactions for a given date range",
        inputSchema: {
            type: "object",
            properties: {
                start_date: { type: "string", description: "ISO 8601 start date" },
                end_date: { type: "string", description: "ISO 8601 end date" },
                limit: { type: "number", description: "Max number of records" }
            },
            required: ["start_date", "end_date"]
        }
    },
    {
        name: "get_inventory",
        description: "Get current stock levels for products",
        inputSchema: {
            type: "object",
            properties: {
                product_ids: { type: "array", items: { type: "string" }, description: "Optional list of product IDs" }
            }
        }
    },
    {
        name: "sync_product",
        description: "Create or update a product in the POS system",
        inputSchema: {
            type: "object",
            properties: {
                product: { type: "object", description: "Product data structure" }
            },
            required: ["product"]
        }
    }
];

export interface POSAdapter {
    getSales(startDate: Date, endDate: Date): Promise<POSSale[]>;
    getInventory(productId?: string): Promise<any[]>;
}
