"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.POS_MCP_TOOLS = void 0;
exports.POS_MCP_TOOLS = [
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
//# sourceMappingURL=mcp.js.map