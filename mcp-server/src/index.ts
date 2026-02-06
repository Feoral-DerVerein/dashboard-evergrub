import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import path from "path";
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import {
    CallToolRequestSchema,
    ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { MockPOSAdapter } from "./mock-adapter.js";
import { SquareAdapter } from "./adapters/square-adapter.js";
import { POSAdapter } from "./types.js";
import dotenv from "dotenv";

dotenv.config();

// Initialize Adapter based on configuration
let adapter: POSAdapter;

if (process.env.USE_MOCK === "false" || process.env.SQUARE_ACCESS_TOKEN) {
    console.error("Initializing Square Adapter...");
    adapter = new SquareAdapter();
} else {
    console.error("Initializing Mock Adapter...");
    adapter = new MockPOSAdapter();
}

// Create the MCP Server
const server = new Server(
    {
        name: "negentropy-pos-gateway",
        version: "0.1.0",
    },
    {
        capabilities: {
            tools: {},
        },
    }
);

// Define available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
        tools: [
            {
                name: "get_sales",
                description: "Retrieve sales transactions for a given date range from the active POS",
                inputSchema: {
                    type: "object",
                    properties: {
                        start_date: { type: "string", description: "Start date (ISO 8601)" },
                        end_date: { type: "string", description: "End date (ISO 8601)" },
                    },
                    required: ["start_date", "end_date"],
                },
            },
            {
                name: "get_inventory",
                description: "Get current stock levels",
                inputSchema: {
                    type: "object",
                    properties: {
                        product_ids: {
                            type: "array",
                            items: { type: "string" },
                            description: "Optional list of product IDs to filter"
                        },
                    },
                },
            },
        ],
    };
});

// Handle tool execution
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    try {
        if (name === "get_sales") {
            const { start_date, end_date } = z
                .object({
                    start_date: z.string(),
                    end_date: z.string(),
                })
                .parse(args);

            const sales = await adapter.getSales(start_date, end_date);
            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify(sales, null, 2),
                    },
                ],
            };
        }

        if (name === "get_inventory") {
            const { product_ids } = z.object({
                product_ids: z.array(z.string()).optional()
            }).parse(args || {});

            const inventory = await adapter.getInventory(product_ids);
            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify(inventory, null, 2)
                    }
                ]
            };
        }

        throw new Error(`Unknown tool: ${name}`);
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        return {
            content: [
                {
                    type: "text",
                    text: `Error executing tool ${name}: ${errorMessage}`,
                },
            ],
            isError: true,
        };
    }
});

// Express Server Setup
const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use('/download', express.static(path.join(__dirname, '../public')));

let transport: SSEServerTransport;

app.get("/sse", async (req, res) => {
    console.log("New SSE connection established");
    transport = new SSEServerTransport("/message", res);
    await server.connect(transport);
});

app.post("/message", async (req, res) => {
    if (!transport) {
        res.status(500).send("SSE connection not established");
        return;
    }
    await transport.handlePostMessage(req, res);
});

const PORT = 3001;
app.listen(PORT, () => {
    console.log(`Negentropy POS MCP Server running on http://localhost:${PORT}/sse`);
});
