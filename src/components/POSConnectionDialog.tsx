import { useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
    Store,
    Terminal,
    Download,
    ExternalLink,
    Check,
    X,
    Link2,
    Loader2,
    Server,
    MonitorSmartphone,
    Globe,
    Lock
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { mcpClient } from "@/services/mcpClient";
import { Play } from "lucide-react";

interface POSConnectionDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

interface POSProvider {
    id: string;
    name: string;
    type: "cloud" | "legacy";
    icon: any;
    logoUrl?: string; // Optional real logo
    connected: boolean;
    description: string;
    color: string;
    setupUrl?: string; // For redirect
}

export function POSConnectionDialog({ open, onOpenChange }: POSConnectionDialogProps) {
    const [providers, setProviders] = useState<POSProvider[]>([
        {
            id: "square",
            name: "Square POS",
            type: "cloud",
            icon: Store,
            logoUrl: "https://upload.wikimedia.org/wikipedia/commons/3/3d/Square_Inc_Logo.svg",
            connected: false,
            description: "Connect your Square account to sync sales and inventory automatically.",
            color: "from-gray-800 to-black"
        },
        {
            id: "shopify",
            name: "Shopify POS",
            type: "cloud",
            icon: ShoppingBagIcon, // Defined below/imported
            logoUrl: "https://cdn.icon-icons.com/icons2/2699/PNG/512/shopify_logo_icon_169837.png",
            connected: false,
            description: "Sync your Shopify store and retail locations.",
            color: "from-green-500 to-green-700"
        },
        {
            id: "clover",
            name: "Clover",
            type: "cloud",
            icon: Store,
            logoUrl: "https://upload.wikimedia.org/wikipedia/commons/2/23/Clover_Network_Logo.svg",
            connected: false,
            description: "Integration for Clover dining and retail systems.",
            color: "from-green-600 to-green-800"
        },
        {
            id: "comerzzia",
            name: "Comerzzia POS",
            type: "cloud",
            icon: Store,
            logoUrl: "https://www.comerzzia.com/images/logo.png", // Placeholder - replace with actual logo
            connected: false,
            description: "Enterprise POS integration for multi-store retail operations. Real-time sync of sales, inventory, and stock movements.",
            color: "from-orange-500 to-orange-700"
        },
        {
            id: "legacy_agent",
            name: "Negentropy Local Agent",
            type: "legacy",
            icon: Server,
            connected: false,
            description: "For legacy systems (Micros, Hiopos, etc). Install this agent on your local server.",
            color: "from-blue-600 to-blue-800"
        },
        {
            id: "swiftpos",
            name: "SwiftPOS",
            type: "legacy",
            icon: Server,
            connected: false,
            description: "Direct integration for SwiftPOS SQL/API. Requires Local Agent installation.",
            color: "from-red-600 to-red-800"
        }
    ]);
    const [connectingId, setConnectingId] = useState<string | null>(null);
    const [testingId, setTestingId] = useState<string | null>(null);

    // SwiftPOS Form State
    const [swiftCredentials, setSwiftCredentials] = useState({
        apiUrl: "",
        clientId: "",
        clientSecret: ""
    });

    const handleSwiftConnect = async () => {
        setConnectingId("swiftpos");
        try {
            await new Promise(resolve => setTimeout(resolve, 1500)); // Simulating API check

            setProviders(prev => prev.map(p => p.id === "swiftpos" ? { ...p, connected: true } : p));
            toast.success("Connected to SwiftPOS API directly!");
        } catch (e) {
            toast.error("Failed to connect. Check API URL or Firewall.");
        } finally {
            setConnectingId(null);
        }
    };



    const handleTestConnection = async (providerId: string) => {
        setTestingId(providerId);
        try {

            toast.loading("Testing connection with real-time data...", { id: "test-conn" });

            // Call MCP Tool
            const result = await mcpClient.callTool("get_sales", {
                start_date: new Date(Date.now() - 86400000).toISOString(), // Last 24h
                end_date: new Date().toISOString()
            });

            console.log("MCP Result:", result);
            const salesData = JSON.parse(result.content[0].text);
            const count = salesData.length;
            const total = salesData.reduce((acc: number, sale: any) => acc + sale.totalAmount, 0);

            toast.success(`Connection Active! Found ${count} sales ($${total.toFixed(2)}) in the last 24h.`, { id: "test-conn" });
        } catch (error) {
            console.error("Test failed:", error);
            toast.error("Connection test failed. Ensure MCP server is running.", { id: "test-conn" });
        } finally {
            setTestingId(null);
        }
    };

    // Square Credentials Mock State
    const [squareConfig, setSquareConfig] = useState<{
        open: boolean;
        accessToken: string;
        locationId: string;
    }>({ open: false, accessToken: '', locationId: '' });

    // Comerzzia Credentials State
    const [comerzziaConfig, setComerzziaConfig] = useState<{
        open: boolean;
        apiKey: string;
        apiBaseUrl: string;
        storeIds: string;
    }>({ open: false, apiKey: '', apiBaseUrl: 'https://api.comerzzia.com/v1', storeIds: '' });

    const handleSquareSave = async () => {
        setSquareConfig(prev => ({ ...prev, open: false }));
        // Mark as connected
        setProviders(prev => prev.map(p => p.id === "square" ? { ...p, connected: true } : p));
        toast.success("Square credentials saved!");
    };

    const handleComerzziaSave = async () => {
        setComerzziaConfig(prev => ({ ...prev, open: false }));
        // Mark as connected
        setProviders(prev => prev.map(p => p.id === "comerzzia" ? { ...p, connected: true } : p));
        toast.success("Comerzzia credentials saved!");
    };


    const handleConnect = async (providerId: string) => {
        const provider = providers.find(p => p.id === providerId);
        if (!provider) return;

        if (providerId === 'square') {
            setSquareConfig(prev => ({ ...prev, open: true }));
            return;
        }

        if (providerId === 'comerzzia') {
            setComerzziaConfig(prev => ({ ...prev, open: true }));
            return;
        }

        setConnectingId(providerId);

        // Simulate OAuth or setup flow
        try {
            await new Promise(resolve => setTimeout(resolve, 2000));

            // Simulate success
            setProviders(prev =>
                prev.map(p =>
                    p.id === providerId
                        ? { ...p, connected: true }
                        : p
                )
            );

            const successMessage = provider.type === 'legacy'
                ? "Agent download started. Follow the installer instructions."
                : `Successfully connected to ${provider.name}`;

            toast.success(successMessage);

            if (provider.type === 'legacy') {
                // Simulate download
                const link = document.createElement('a');
                link.href = '#'; // Mock download
                link.download = 'negentropy-agent-installer.exe';
                // link.click(); // Commented out to avoid actual download behavior in valid browser
            }

        } catch (error) {
            toast.error(`Failed to connect to ${provider.name}`);
        } finally {
            setConnectingId(null);
        }
    };

    const handleSync = async (providerId: string, days: number = 30) => {
        if (providerId !== 'square' && providerId !== 'comerzzia') return;
        setTestingId(providerId); // Reuse testing state for loading spinner
        try {
            const providerName = providerId === 'square' ? 'Square' : 'Comerzzia';
            toast.loading(`Syncing data from ${providerName} (last ${days} days)...`, { id: "sync-pos" });
            const user = JSON.parse(localStorage.getItem('user') || '{}');
            const userId = user.uid || 'test-user';

            const baseUrl = mcpClient.getBaseUrl();
            const url = providerId === 'square'
                ? `${baseUrl}/sync/square`
                : `${baseUrl}/sync/comerzzia`;

            console.log("Calling Sync:", url, "Days:", days);

            const body = providerId === 'square'
                ? {
                    userId,
                    days,
                    accessToken: squareConfig.accessToken,
                    locationId: squareConfig.locationId
                }
                : {
                    userId,
                    days,
                    apiKey: comerzziaConfig.apiKey,
                    apiBaseUrl: comerzziaConfig.apiBaseUrl,
                    storeIds: comerzziaConfig.storeIds.split(',').map(s => s.trim()).filter(Boolean),
                };

            const res = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });

            const data = await res.json();

            if (data.success) {
                const summary = providerId === 'comerzzia' && data.summary
                    ? `${data.summary.sales} sales, ${data.summary.products} products, ${data.summary.inventory} inventory items`
                    : `${data.salesCount || data.count || 0} records`;
                toast.success(`Synced ${summary} from ${providerName}!`, { id: "sync-pos" });
            } else {
                toast.error(`Sync failed: ${data.message || data.error}`, { id: "sync-pos" });
            }

        } catch (e) {
            console.error("Sync error:", e);
            toast.error("Failed to trigger sync. Check network/server.", { id: "sync-pos" });
        } finally {
            setTestingId(null);
        }
    };

    const handleDisconnect = (providerId: string) => {
        setProviders(prev =>
            prev.map(p =>
                p.id === providerId
                    ? { ...p, connected: false }
                    : p
            )
        );
        if (providerId === 'square') {
            setSquareConfig({ open: false, accessToken: '', locationId: '' });
        }
        if (providerId === 'comerzzia') {
            setComerzziaConfig({ open: false, apiKey: '', apiBaseUrl: 'https://api.comerzzia.com/v1', storeIds: '' });
        }
        toast.info("Provider disconnected");
    };

    // Helper icon for Shopify since we didn't import it (using Store as fallback or define local)
    function ShoppingBagIcon(props: any) {
        return <Store {...props} />;
    }

    const cloudProviders = providers.filter(p => p.type === "cloud");
    const legacyProviders = providers.filter(p => p.type === "legacy");

    return (
        <>
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Point of Sale (POS) Connections</DialogTitle>
                        <DialogDescription>
                            Connect your transaction systems to feed real-time sales data into Negentropy AI.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-8">
                        {/* Cloud POS Section */}
                        <div>
                            <div className="flex items-center gap-2 mb-4">
                                <MonitorSmartphone className="h-5 w-5 text-primary" />
                                <h3 className="text-lg font-semibold">Cloud POS Integrations</h3>
                                <Badge variant="secondary">
                                    {cloudProviders.filter(p => p.connected).length} Connected
                                </Badge>
                            </div>

                            <div className="grid gap-3">
                                {cloudProviders.map((provider) => {
                                    const isConnecting = connectingId === provider.id;

                                    return (
                                        <Card key={provider.id} className="relative overflow-hidden">
                                            <CardContent className="p-4">
                                                <div className="flex items-center justify-between">
                                                    <div className="flex-1">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-12 h-12 rounded-lg bg-white border border-gray-200 flex items-center justify-center p-1 shadow-sm overflow-hidden">
                                                                {provider.logoUrl ? (
                                                                    <img
                                                                        src={provider.logoUrl}
                                                                        alt={`${provider.name} logo`}
                                                                        className="w-full h-full object-contain"
                                                                        onError={(e) => {
                                                                            (e.target as HTMLElement).style.display = 'none';
                                                                            // Fallback handled by parent div style or distinct icon
                                                                        }}
                                                                    />
                                                                ) : (
                                                                    <provider.icon className="h-6 w-6 text-gray-500" />
                                                                )}

                                                            </div>
                                                            <div>
                                                                <div className="flex items-center gap-2">
                                                                    <h4 className="font-semibold text-base">{provider.name}</h4>
                                                                    {provider.connected ? (
                                                                        <Badge variant="default" className="bg-green-500 gap-1">
                                                                            <Check className="h-3 w-3" /> Connected
                                                                        </Badge>
                                                                    ) : (
                                                                        <Badge variant="outline">Not Connected</Badge>
                                                                    )}
                                                                </div>
                                                                <p className="text-sm text-muted-foreground mt-1">
                                                                    {provider.description}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-2">
                                                        {!provider.connected ? (
                                                            <Button
                                                                onClick={() => handleConnect(provider.id)}
                                                                disabled={isConnecting}
                                                                className="gap-2 min-w-[120px]"
                                                            >
                                                                {isConnecting ? (
                                                                    <>
                                                                        <Loader2 className="h-4 w-4 animate-spin" />
                                                                        Connecting
                                                                    </>
                                                                ) : (
                                                                    <>
                                                                        <Link2 className="h-4 w-4" />
                                                                        Connect
                                                                    </>
                                                                )}
                                                            </Button>
                                                        ) : (
                                                            <div className="flex flex-col items-end gap-2">
                                                                <div className="flex gap-2">
                                                                    {provider.id === 'square' && (
                                                                        <div className="flex items-center gap-2">
                                                                            <select
                                                                                className="h-9 w-32 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                                                                id="sync-days"
                                                                                defaultValue="30"
                                                                            >
                                                                                <option value="30">30 Days</option>
                                                                                <option value="90">3 Months</option>
                                                                                <option value="365">1 Year</option>
                                                                                <option value="730">2 Years</option>
                                                                            </select>
                                                                            <Button variant="outline" size="sm" onClick={() => {
                                                                                const days = (document.getElementById('sync-days') as HTMLSelectElement).value;
                                                                                handleSync(provider.id, parseInt(days));
                                                                            }} disabled={!!testingId}>
                                                                                {testingId === provider.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Download className="h-3 w-3 mr-1" />}
                                                                                Sync Now
                                                                            </Button>
                                                                        </div>
                                                                    )}
                                                                    <Button variant="outline" size="sm" onClick={() => handleTestConnection(provider.id)} disabled={!!testingId}>
                                                                        {testingId === provider.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Play className="h-3 w-3 mr-1" />}
                                                                        Test
                                                                    </Button>
                                                                    <Button
                                                                        variant="destructive"
                                                                        size="sm"
                                                                        onClick={() => handleDisconnect(provider.id)}
                                                                    >
                                                                        <X className="h-4 w-4" />
                                                                    </Button>
                                                                </div>
                                                                <p className="text-xs text-muted-foreground">Syncing large history may take time.</p>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Legacy POS Section */}
                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                            <div className="flex items-center gap-2 mb-4">
                                <Terminal className="h-5 w-5 text-blue-600" />
                                <h3 className="text-lg font-semibold text-slate-900">Legacy & On-Premise Systems</h3>
                            </div>

                            <p className="text-sm text-slate-600 mb-4">
                                For older systems without cloud APIs (Micros, Maitre'D, Local SQL), install our secure local agent.
                            </p>

                            <div className="grid gap-3">
                                {legacyProviders.map((provider) => {
                                    const isConnecting = connectingId === provider.id;

                                    if (provider.id === "swiftpos" && !provider.connected) {
                                        return (
                                            <Card key={provider.id} className="border-red-200 shadow-sm bg-red-50/50">
                                                <CardContent className="p-4">
                                                    <div className="flex items-start gap-4">
                                                        <div className="w-12 h-12 rounded-lg bg-red-100 flex items-center justify-center border border-red-200 shrink-0">
                                                            <Server className="h-6 w-6 text-red-600" />
                                                        </div>
                                                        <div className="flex-1 space-y-4">
                                                            <div>
                                                                <h4 className="font-semibold text-base flex items-center gap-2">
                                                                    SwiftPOS Integration
                                                                    <Badge variant="outline" className="border-red-200 text-red-700 bg-red-50">Hybrid Mode</Badge>
                                                                </h4>
                                                                <p className="text-sm text-muted-foreground mt-1">
                                                                    Choose your connection method based on network topology.
                                                                </p>
                                                            </div>

                                                            <div className="bg-white p-4 rounded-lg border border-red-100 space-y-3">
                                                                <div className="flex items-center gap-2 mb-2">
                                                                    <Globe className="h-4 w-4 text-red-600" />
                                                                    <span className="font-medium text-sm">Option A: Direct Cloud API (Public IP required)</span>
                                                                </div>
                                                                <div className="grid gap-2">
                                                                    <div className="grid gap-1">
                                                                        <Label htmlFor="api-url" className="text-xs">API URL</Label>
                                                                        <Input
                                                                            id="api-url"
                                                                            placeholder="https://api.resort.com/swiftpos"
                                                                            className="h-8"
                                                                            value={swiftCredentials.apiUrl}
                                                                            onChange={(e) => setSwiftCredentials({ ...swiftCredentials, apiUrl: e.target.value })}
                                                                        />
                                                                    </div>
                                                                    <div className="grid grid-cols-2 gap-2">
                                                                        <div className="grid gap-1">
                                                                            <Label htmlFor="client-id" className="text-xs">Client ID</Label>
                                                                            <Input
                                                                                id="client-id"
                                                                                type="password"
                                                                                placeholder="••••••"
                                                                                className="h-8"
                                                                                value={swiftCredentials.clientId}
                                                                                onChange={(e) => setSwiftCredentials({ ...swiftCredentials, clientId: e.target.value })}
                                                                            />
                                                                        </div>
                                                                        <div className="grid gap-1">
                                                                            <Label htmlFor="client-secret" className="text-xs">Client Secret</Label>
                                                                            <Input
                                                                                id="client-secret"
                                                                                type="password"
                                                                                placeholder="••••••"
                                                                                className="h-8"
                                                                                value={swiftCredentials.clientSecret}
                                                                                onChange={(e) => setSwiftCredentials({ ...swiftCredentials, clientSecret: e.target.value })}
                                                                            />
                                                                        </div>
                                                                    </div>
                                                                    <Button
                                                                        size="sm"
                                                                        className="w-full bg-red-600 hover:bg-red-700 text-white mt-1"
                                                                        onClick={handleSwiftConnect}
                                                                        disabled={isConnecting || !swiftCredentials.apiUrl}
                                                                    >
                                                                        {isConnecting ? <Loader2 className="h-3 w-3 animate-spin mr-2" /> : <Link2 className="h-3 w-3 mr-2" />}
                                                                        Connect via Cloud API
                                                                    </Button>
                                                                </div>
                                                            </div>

                                                            <div className="flex items-center gap-3 p-3 bg-slate-100 rounded-lg border border-slate-200">
                                                                <div className="flex-1">
                                                                    <div className="flex items-center gap-2">
                                                                        <Lock className="h-3.5 w-3.5 text-slate-600" />
                                                                        <span className="font-medium text-sm text-slate-700">Option B: Secure Local Agent</span>
                                                                    </div>
                                                                    <p className="text-xs text-slate-500">For servers behind firewalls (No Public IP).</p>
                                                                </div>
                                                                <Button
                                                                    variant="outline"
                                                                    size="sm"
                                                                    className="h-8 border-slate-300 text-slate-700 bg-white"
                                                                    onClick={() => handleConnect(provider.id)}
                                                                >
                                                                    <Download className="h-3 w-3 mr-2" />
                                                                    Download Executable
                                                                </Button>
                                                            </div>

                                                        </div>
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        );
                                    }

                                    return (
                                        <Card key={provider.id} className="border-blue-200 shadow-sm">
                                            <CardContent className="p-4">
                                                <div className="flex items-center justify-between">
                                                    <div className="flex-1">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center border border-blue-200">
                                                                <Server className="h-6 w-6 text-blue-600" />
                                                            </div>
                                                            <div>
                                                                <div className="flex items-center gap-2">
                                                                    <h4 className="font-semibold text-base">{provider.name}</h4>
                                                                    {provider.connected && (
                                                                        <Badge variant="default" className="bg-green-500 gap-1">
                                                                            <Check className="h-3 w-3" /> Active
                                                                        </Badge>
                                                                    )}
                                                                </div>
                                                                <p className="text-sm text-muted-foreground mt-1">
                                                                    {provider.description}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div>
                                                        {!provider.connected ? (
                                                            <Button
                                                                onClick={() => handleConnect(provider.id)}
                                                                disabled={isConnecting}
                                                                variant="outline"
                                                                className="border-blue-200 hover:bg-blue-50 text-blue-700 min-w-[140px]"
                                                            >
                                                                {isConnecting ? (
                                                                    <>
                                                                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                                                        Downloading...
                                                                    </>
                                                                ) : (
                                                                    <>
                                                                        <Download className="h-4 w-4 mr-2" />
                                                                        Download Agent
                                                                    </>
                                                                )}
                                                            </Button>
                                                        ) : (
                                                            <Button
                                                                variant="destructive"
                                                                size="sm"
                                                                onClick={() => handleDisconnect(provider.id)}
                                                            >
                                                                Disconnect Agent
                                                            </Button>
                                                        )}
                                                    </div>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-4 border-t">
                            <Button variant="ghost" onClick={() => onOpenChange(false)}>
                                Close
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Square Connection Dialog */}
            <Dialog open={squareConfig.open} onOpenChange={(open) => setSquareConfig(prev => ({ ...prev, open }))}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <div className="p-1 bg-black rounded text-white flex items-center justify-center w-8 h-8">
                                <Store className="w-5 h-5" />
                            </div>
                            Conectar con Square
                        </DialogTitle>
                        <DialogDescription>
                            Configura tus credenciales de Square POS.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="sq-loc-name">Nombre de la Sede</Label>
                            <Input id="sq-loc-name" placeholder="Ej: Negocio principal" />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="sq-app-id">Application ID</Label>
                            <Input id="sq-app-id" placeholder="sq0idp-..." />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="sq-token">Access Token</Label>
                            <Input
                                id="sq-token"
                                type="password"
                                placeholder="EAAAl..."
                                value={squareConfig.accessToken}
                                onChange={(e) => setSquareConfig(prev => ({ ...prev, accessToken: e.target.value }))}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="sq-loc-id">Location ID</Label>
                            <Input
                                id="sq-loc-id"
                                placeholder="L..."
                                value={squareConfig.locationId}
                                onChange={(e) => setSquareConfig(prev => ({ ...prev, locationId: e.target.value }))}
                            />
                        </div>

                        <div className="bg-blue-50 p-3 rounded-md text-sm text-blue-700 flex gap-2">
                            <div className="shrink-0 mt-0.5">ℹ️</div>
                            <div>Obtén tus credenciales en el Square Developer Dashboard.</div>
                        </div>

                        <div className="bg-green-50 p-3 rounded-md text-sm text-green-700 flex gap-2 items-start border border-green-100">
                            <div className="shrink-0 mt-0.5">🛡️</div>
                            <div>Tus datos se almacenan cifrados y solo se usan para la sincronización operativa.</div>
                        </div>
                    </div>
                    <div className="flex justify-between">
                        <Button variant="outline">Probar Conexión</Button>
                        <div className="flex gap-2">
                            <Button variant="ghost" onClick={() => setSquareConfig(prev => ({ ...prev, open: false }))}>Cancelar</Button>
                            <Button onClick={handleSquareSave} className="bg-emerald-600 hover:bg-emerald-700">Guardar</Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Comerzzia Connection Dialog */}
            <Dialog open={comerzziaConfig.open} onOpenChange={(open) => setComerzziaConfig(prev => ({ ...prev, open }))}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <div className="p-1 bg-gradient-to-br from-orange-500 to-orange-700 rounded text-white flex items-center justify-center w-8 h-8">
                                <Store className="w-5 h-5" />
                            </div>
                            Conectar con Comerzzia POS
                        </DialogTitle>
                        <DialogDescription>
                            Configura tus credenciales de Comerzzia para multi-tienda.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="cz-api-url">API Base URL</Label>
                            <Input
                                id="cz-api-url"
                                placeholder="https://api.comerzzia.com/v1"
                                value={comerzziaConfig.apiBaseUrl}
                                onChange={(e) => setComerzziaConfig(prev => ({ ...prev, apiBaseUrl: e.target.value }))}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="cz-api-key">API Key</Label>
                            <Input
                                id="cz-api-key"
                                type="password"
                                placeholder="sk_live_..."
                                value={comerzziaConfig.apiKey}
                                onChange={(e) => setComerzziaConfig(prev => ({ ...prev, apiKey: e.target.value }))}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="cz-store-ids">Store IDs (separados por comas)</Label>
                            <Input
                                id="cz-store-ids"
                                placeholder="store_001,store_002,store_003"
                                value={comerzziaConfig.storeIds}
                                onChange={(e) => setComerzziaConfig(prev => ({ ...prev, storeIds: e.target.value }))}
                            />
                            <p className="text-xs text-muted-foreground">
                                Deja vacío para sincronizar todas las tiendas automáticamente
                            </p>
                        </div>

                        <div className="bg-blue-50 p-3 rounded-md text-sm text-blue-700 flex gap-2">
                            <div className="shrink-0 mt-0.5">ℹ️</div>
                            <div>Obtén tu API Key en el panel de Comerzzia Developer Dashboard.</div>
                        </div>

                        <div className="bg-green-50 p-3 rounded-md text-sm text-green-700 flex gap-2 items-start border border-green-100">
                            <div className="shrink-0 mt-0.5">🛡️</div>
                            <div>Tus credenciales se almacenan cifradas. Cumplimos con GDPR (sin datos personales de clientes).</div>
                        </div>
                    </div>
                    <div className="flex justify-between">
                        <Button
                            variant="outline"
                            onClick={() => {
                                toast.info("Probando conexión con Comerzzia...");
                                // TODO: Implement test connection
                            }}
                        >
                            Probar Conexión
                        </Button>
                        <div className="flex gap-2">
                            <Button variant="ghost" onClick={() => setComerzziaConfig(prev => ({ ...prev, open: false }))}>Cancelar</Button>
                            <Button
                                onClick={handleComerzziaSave}
                                className="bg-orange-600 hover:bg-orange-700"
                                disabled={!comerzziaConfig.apiKey || !comerzziaConfig.apiBaseUrl}
                            >
                                Guardar
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}
