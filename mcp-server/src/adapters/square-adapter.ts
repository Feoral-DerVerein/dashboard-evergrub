import { SquareClient, SquareEnvironment } from "square";
import { POSAdapter, POSSale, POSProduct } from "../types.js";
import dotenv from "dotenv";

dotenv.config();

export class SquareAdapter implements POSAdapter {
    private client: SquareClient;

    constructor() {
        const accessToken = process.env.SQUARE_ACCESS_TOKEN;

        if (!accessToken) {
            console.warn("[SquareAdapter] No access token found. Using Sandbox environment by default.");
        }

        this.client = new SquareClient({
            token: accessToken || "sandbox-sq0atb-mock_token", // Fail-safe for dev
            environment: SquareEnvironment.Sandbox, // Default to Sandbox for safety
        });
    }

    async getSales(startDate: string, endDate: string): Promise<POSSale[]> {
        try {
            // Square uses RFC 3339 format, our ISO strings are compatible
            const response = await this.client.orders.search({
                locationIds: [process.env.SQUARE_LOCATION_ID || "main"],
                query: {
                    filter: {
                        dateTimeFilter: {
                            createdAt: {
                                startAt: startDate,
                                endAt: endDate,
                            },
                        },
                        stateFilter: {
                            states: ["COMPLETED"],
                        },
                    },
                },
            });

            const orders = response.orders || [];

            return orders.map((order: any): POSSale => ({
                id: order.id || "unknown",
                sourceId: order.id || "unknown",
                date: order.createdAt || new Date().toISOString(),
                status: "completed",
                totalAmount: Number(order.totalMoney?.amount || 0) / 100, // Square uses cents
                currency: order.totalMoney?.currency || "USD",
                items: (order.lineItems || []).map((item: any) => ({
                    productId: item.catalogObjectId || "unknown",
                    productName: item.name || "Unknown Item",
                    quantity: Number(item.quantity),
                    unitPrice: Number(item.basePriceMoney?.amount || 0) / 100,
                    totalPrice: Number(item.totalMoney?.amount || 0) / 100,
                })),
            }));
        } catch (error) {
            console.error("Error fetching Square sales:", error);
            throw new Error(`Failed to fetch sales from Square: ${error}`);
        }
    }

    async getInventory(productIds?: string[]): Promise<any[]> {
        try {
            // Simplified inventory fetch logic
            // In a real app, we would use inventoryApi.batchRetrieveInventoryCounts
            return [];
        } catch (error) {
            console.error("Error fetching Square inventory:", error);
            return [];
        }
    }
}
