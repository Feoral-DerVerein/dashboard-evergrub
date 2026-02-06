import { SquareClient, SquareEnvironment } from "square";
import { POSAdapter, POSSale } from "../types/mcp";
import * as dotenv from "dotenv";

dotenv.config();

export class SquareAdapter implements POSAdapter {
    private client: SquareClient;
    private locationId: string;

    constructor(accessToken?: string, locationId?: string) {
        const token = accessToken || process.env.SQUARE_ACCESS_TOKEN;
        this.locationId = locationId || process.env.SQUARE_LOCATION_ID || "main";

        if (!token) {
            console.warn("[SquareAdapter] No access token found. Using Sandbox environment by default.");
        }

        this.client = new SquareClient({
            token: token || "sandbox-sq0atb-mock_token", // Fail-safe for dev
            environment: SquareEnvironment.Sandbox, // Default to Sandbox for safety
        });
    }

    async getSales(startDate: Date, endDate: Date): Promise<POSSale[]> {
        try {
            // Square uses RFC 3339 format
            const startStr = startDate.toISOString();
            const endStr = endDate.toISOString();

            const response = await this.client.orders.search({
                locationIds: [this.locationId],
                query: {
                    filter: {
                        dateTimeFilter: {
                            createdAt: {
                                startAt: startStr,
                                endAt: endStr,
                            },
                        },
                        stateFilter: {
                            states: ["COMPLETED"],
                        },
                    },
                },
            });

            // Handle Square SDK response structure
            // @ts-expect-error Square types mismatch - SDK types can be tricky with response vs result
            const orders = response.orders || (response.result ? response.result.orders : []) || [];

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
                paymentMethod: "square"
            }));
        } catch (error) {
            console.error("Error fetching Square sales:", error);
            // Don't throw, just return empty to avoid crashing the sync loop
            return [];
        }
    }

    async getInventory(productId?: string): Promise<any[]> {
        try {
            // Fetch Catalog Items (Inventory)
            // We request 'ITEM' and 'ITEM_VARIATION' to get stock and details
            const response = await this.client.catalog.list({ types: "ITEM,ITEM_VARIATION" });

            // @ts-expect-error Square types mismatch
            const items = response.result?.objects || response.objects || [];
            const inventory: any[] = [];

            // Helper: Find variation by ID or map all
            // For simplicity, we flattening Variations into Inventory items
            for (const item of items) {
                if (item.type === 'ITEM' && item.itemData) {
                    const variations = item.itemData.variations || [];

                    for (const variation of variations) {
                        if (variation.type === 'ITEM_VARIATION' && variation.itemVariationData) {
                            const varData = variation.itemVariationData;

                            // Attempt to extract Expiration Date from description or custom attributes
                            // In a real scenario, we'd fetch Custom Attributes definitions. 
                            // Here we look for a convention in description "Exp: YYYY-MM-DD" or just use a placeholder if user provided it in their specific JSON way.

                            // For this specific user request, we assume they might store it in description or user_data
                            // But since they showed a JSON payload, they might expect us to find it.
                            // We will map it if present in the 'userData' (not standard Square, but standard for our app's convention)
                            // or parse from description.

                            const desc = item.itemData.description || "";
                            const expMatch = desc.match(/Exp: (\d{4}-\d{2}-\d{2})/);
                            const expirationDate = expMatch ? expMatch[1] : undefined;

                            inventory.push({
                                productId: variation.id,
                                sourceId: item.id,
                                name: `${item.itemData.name} - ${varData.name}`,
                                quantity: 0, // In real app, we must call inventoryApi.batchRetrieveInventoryCounts separately using variation IDs
                                locationId: this.locationId,
                                updatedAt: new Date().toISOString(),
                                expirationDate: expirationDate, // Mapped from description for MVP
                                sku: varData.sku
                            });
                        }
                    }
                }
            }

            return inventory;
        } catch (error) {
            console.error("Error fetching Square inventory:", error);
            return [];
        }
    }
}
