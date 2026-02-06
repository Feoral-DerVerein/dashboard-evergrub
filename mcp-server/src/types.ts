// Duplicate of the main app types for the MCP server context

export interface POSProduct {
    id: string;
    sourceId: string;
    name: string;
    description?: string;
    price: number;
    currency: string;
    active: boolean;
}

export interface POSSaleItem {
    productId: string;
    productName: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
}

export interface POSSale {
    id: string;
    sourceId: string;
    date: string;
    status: 'completed' | 'pending' | 'cancelled';
    totalAmount: number;
    currency: string;
    items: POSSaleItem[];
    paymentMethod?: string;
}

export interface POSAdapter {
    getSales(startDate: string, endDate: string): Promise<POSSale[]>;
    getInventory(productIds?: string[]): Promise<any[]>; // Simplified for MVP
}
