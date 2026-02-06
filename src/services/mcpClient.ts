import { v4 as uuidv4 } from 'uuid';

interface JsonRpcResponse {
    jsonrpc: string;
    id: string; // The request ID this response belongs to
    result?: {
        content: Array<{ type: string, text: string }>;
        isError?: boolean;
    };
    error?: {
        code: number;
        message: string;
    };
}

export class MCPClient {
    private baseUrl: string;
    private sseUrl: string;
    private eventSource: EventSource | null = null;
    private postUrl: string | null = null;
    private pendingRequests: Map<string, { resolve: (value: any) => void; reject: (reason?: any) => void }> = new Map();
    private connectionPromise: Promise<void> | null = null;

    // Use deployed Firebase Function by default, or localhost for dev if configured
    constructor(baseUrl = "https://mcp-ymwxyffz6q-uc.a.run.app") {
        this.baseUrl = baseUrl;
        this.sseUrl = `${baseUrl}/sse`;
    }

    public getBaseUrl(): string {
        return this.baseUrl;
    }

    async connect(): Promise<void> {
        if (this.connectionPromise) return this.connectionPromise;

        this.connectionPromise = new Promise((resolve, reject) => {
            console.log('[MCP Client] Connecting to SSE at', this.sseUrl);
            this.eventSource = new EventSource(this.sseUrl);

            this.eventSource.onopen = () => {
                console.log('[MCP Client] SSE Connection Open');
            };

            // The server sends the endpoint URL as an event named 'endpoint'
            this.eventSource.addEventListener('endpoint', (event: MessageEvent) => {
                console.log('[MCP Client] Received endpoint event:', event.data);
                this.postUrl = new URL(event.data, this.baseUrl).toString();
                console.log('[MCP Client] Post URL set to:', this.postUrl);
                resolve();
            });

            this.eventSource.onmessage = (event) => {
                // Handle standard messages (often 'message' type)
                try {
                    console.log('[MCP Client] Received message:', event.data);
                    const data = JSON.parse(event.data);
                    this.handleMessage(data);
                } catch (e) {
                    console.error('[MCP Client] Failed to parse message:', event.data);
                }
            };

            this.eventSource.onerror = (error) => {
                console.error('[MCP Client] SSE Error:', error);
                this.connectionPromise = null;
                reject(error);
            };
        });

        return this.connectionPromise;
    }

    private handleMessage(data: JsonRpcResponse) {
        if (data.jsonrpc === '2.0' && data.id) {
            const pending = this.pendingRequests.get(data.id);
            if (pending) {
                if (data.error) {
                    pending.reject(new Error(data.error.message));
                } else {
                    // Start of result handling
                    // MCP returns content array.
                    pending.resolve(data.result);
                }
                this.pendingRequests.delete(data.id);
            }
        }
    }

    async callTool(toolName: string, args: any): Promise<any> {
        await this.connect();

        if (!this.postUrl) {
            throw new Error('MCP Client not fully connected (missing POST URL)');
        }

        const requestId = uuidv4();

        // MCP JSON-RPC Request Format
        const requestPayload = {
            jsonrpc: '2.0',
            id: requestId,
            method: 'tools/call',
            params: {
                name: toolName,
                arguments: args
            }
        };

        console.log('[MCP Client] Calling tool:', toolName, requestPayload);

        const responsePromise = new Promise((resolve, reject) => {
            this.pendingRequests.set(requestId, { resolve, reject });

            setTimeout(() => {
                if (this.pendingRequests.has(requestId)) {
                    this.pendingRequests.delete(requestId);
                    reject(new Error('MCP Request timed out'));
                }
            }, 15000);
        });

        try {
            const response = await fetch(this.postUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestPayload)
            });

            if (!response.ok) {
                throw new Error(`HTTP Error: ${response.status}`);
            }
            // Response is handled via SSE message

        } catch (error) {
            this.pendingRequests.delete(requestId);
            throw error;
        }

        return responsePromise;
    }
}

export const mcpClient = new MCPClient();
