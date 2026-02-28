import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import {
    CallToolRequestSchema,
    ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";

// This is a placeholder server. 
// The primary integration for Stitch MCP is currently handling via the CLI setup which generates the config.
// However, we can extend this to wrap specific Stitch API calls if needed.

const server = new Server(
    {
        name: "negentropy-design-gateway",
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
                name: "check_status",
                description: "Check if the Design MCP server is running",
                inputSchema: {
                    type: "object",
                    properties: {},
                },
            },
        ],
    };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name } = request.params;
    if (name === "check_status") {
        return {
            content: [{ type: "text", text: "Design MCP Server is active." }],
        };
    }
    throw new Error(`Unknown tool: ${name}`);
});

// Stdout transport for now, or we can add Express if we want SSE
// For now, let's just keep it simple as a starting point.
async function main() {
    // Note: The actual Stitch integration might require running their specific server binary 
    // or proxy. This file serves as a custom extension point.
    console.error("Starting Negentropy Design MCP Server...");
}

main().catch(console.error);
