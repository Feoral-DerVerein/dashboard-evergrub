import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { apiKeysService, ApiKeyData } from "@/services/apiKeysService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Copy, Key, RefreshCw, ShieldAlert, Terminal, Server, Store, Download } from "lucide-react";
import { POSConnectionDialog } from "@/components/POSConnectionDialog";

const DeveloperSettings = () => {
    const { user } = useAuth();
    const [apiKey, setApiKey] = useState<ApiKeyData | null>(null);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [isPOSDialogOpen, setIsPOSDialogOpen] = useState(false);

    useEffect(() => {
        if (user?.uid) {
            loadKey();
        }
    }, [user]);

    const loadKey = async () => {
        if (!user?.uid) return;
        setLoading(true);
        const key = await apiKeysService.getApiKey(user.uid);
        setApiKey(key);
        setLoading(false);
    };

    const handleGenerateKey = async () => {
        if (!user?.uid) return;
        setGenerating(true);
        const newKey = await apiKeysService.generateApiKey(user.uid);
        if (newKey) {
            setApiKey(newKey);
            toast.success("API Key generada correctamente");
        } else {
            toast.error("Error al generar API Key");
        }
        setGenerating(false);
    };

    const handleCopy = (text: string, label: string) => {
        navigator.clipboard.writeText(text);
        toast.success(`${label} copiado al portapapeles`);
    };

    return (
        <div className="p-6 space-y-8 max-w-5xl mx-auto">
            <div>
                <h1 className="text-3xl font-bold text-foreground mb-2">Panel de Desarrolladores</h1>
                <p className="text-muted-foreground">
                    Gestiona tus credenciales de API para integrar sistemas externos (TPV, ERP, etc.)
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Credentials Management */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Key className="w-5 h-5" />
                            Credenciales de API
                        </CardTitle>
                        <CardDescription>
                            Usa estas claves para autenticar tu integración. <span className="text-red-500 font-medium">No compartas tu Secret Key.</span>
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        {!loading && (
                            <>
                                {apiKey && apiKey.status === 'active' ? (
                                    <div className="space-y-4">

                                        {/* Public Client ID */}
                                        <div className="space-y-1">
                                            <label className="text-xs font-medium text-gray-500 uppercase">Client ID (Público)</label>
                                            <div className="relative">
                                                <Input
                                                    readOnly
                                                    value={apiKey.clientId || "Generando..."}
                                                    className="font-mono bg-gray-50 pr-10 text-sm"
                                                />
                                                <Button
                                                    size="icon"
                                                    variant="ghost"
                                                    className="absolute right-0 top-0 h-full text-gray-500 hover:text-gray-900"
                                                    onClick={() => handleCopy(apiKey.clientId || "", "Client ID")}
                                                >
                                                    <Copy className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        </div>

                                        {/* Private Secret Key */}
                                        <div className="space-y-1">
                                            <label className="text-xs font-medium text-gray-500 uppercase">Secret Key (Privado)</label>
                                            <div className="relative">
                                                <Input
                                                    readOnly
                                                    value={apiKey.key}
                                                    className="font-mono bg-gray-50 pr-10 text-sm"
                                                    type="password"
                                                />
                                                <Button
                                                    size="icon"
                                                    variant="ghost"
                                                    className="absolute right-0 top-0 h-full text-gray-500 hover:text-gray-900"
                                                    onClick={() => handleCopy(apiKey.key, "Secret Key")}
                                                >
                                                    <Copy className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        </div>

                                        {/* Webhook Signing Secret */}
                                        <div className="space-y-1">
                                            <label className="text-xs font-medium text-gray-500 uppercase">Webhook Signing Secret</label>
                                            <div className="relative">
                                                <Input
                                                    readOnly
                                                    value={apiKey.webhookSecret || "Generando..."}
                                                    className="font-mono bg-gray-50 pr-10 text-sm"
                                                    type="password"
                                                />
                                                <Button
                                                    size="icon"
                                                    variant="ghost"
                                                    className="absolute right-0 top-0 h-full text-gray-500 hover:text-gray-900"
                                                    onClick={() => handleCopy(apiKey.webhookSecret || "", "Webhook Secret")}
                                                >
                                                    <Copy className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between text-xs text-gray-500 pt-2">
                                            <span>Generada: {new Date(apiKey.createdAt).toLocaleDateString()}</span>
                                            <span className="text-green-600 font-medium bg-green-50 px-2 py-0.5 rounded-full ring-1 ring-green-100">Activa</span>
                                        </div>

                                        <div className="pt-4 border-t">
                                            <Button variant="outline" className="w-full text-red-600 border-red-200 hover:bg-red-50" onClick={handleGenerateKey} disabled={generating}>
                                                <RefreshCw className="w-4 h-4 mr-2" />
                                                Rotar Credenciales (Revoca anteriores)
                                            </Button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="text-center py-8 space-y-4">
                                        <div className="p-4 bg-gray-50 rounded-full w-16 h-16 mx-auto flex items-center justify-center">
                                            <ShieldAlert className="w-8 h-8 text-gray-400" />
                                        </div>
                                        <div>
                                            <h3 className="font-medium text-gray-900">No tienes credenciales activas</h3>
                                            <p className="text-sm text-gray-500 mt-1">Genera un par de claves para empezar.</p>
                                        </div>
                                        <Button onClick={handleGenerateKey} disabled={generating}>
                                            {generating ? "Generando..." : "Generar Credenciales"}
                                        </Button>
                                    </div>
                                )}
                            </>
                        )}
                    </CardContent>
                </Card>

                {/* MCP Integration */}
                <Card className="border-blue-200 bg-blue-50/50">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-blue-900">
                            <Server className="w-5 h-5 text-blue-600" />
                            Universal POS Connector (MCP)
                        </CardTitle>
                        <CardDescription className="text-blue-700">
                            Conecta tus sistemas de punto de venta directamente usando el Protocolo de Contexto de Modelo (MCP).
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex flex-col lg:flex-row gap-4">
                            <Button
                                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white h-auto py-4 whitespace-normal text-left justify-start"
                                onClick={() => setIsPOSDialogOpen(true)}
                            >
                                <Store className="w-5 h-5 mr-3 flex-shrink-0" />
                                <div className="flex flex-col">
                                    <span className="font-semibold">Conectar Cloud POS</span>
                                    <span className="text-xs font-normal opacity-90">Square, Shopify, Clover</span>
                                </div>
                            </Button>
                            <Button
                                variant="outline"
                                className="flex-1 border-blue-200 text-blue-700 hover:bg-blue-100 h-auto py-4 whitespace-normal text-left justify-start"
                                onClick={() => {
                                    const link = document.createElement('a');
                                    link.href = 'http://localhost:3001/download/negentropy-agent-installer.exe';
                                    link.download = 'negentropy-agent-installer.exe';
                                    link.click();
                                    toast.success("Iniciando descarga del Agente Local...");
                                }}
                            >
                                <Download className="w-5 h-5 mr-3 flex-shrink-0" />
                                <div className="flex flex-col">
                                    <span className="font-semibold">Descargar Agente Local</span>
                                    <span className="text-xs font-normal opacity-90">Para sistemas Windows Legacy</span>
                                </div>
                            </Button>
                        </div>
                        <p className="text-xs text-blue-600/80">
                            El servidor MCP actúa como un puente universal entre tu hardware local y Negentropy AI.
                            Requiere una API Key activa.
                        </p>
                    </CardContent>
                </Card>

                {/* Danger Zone */}
                <Card className="border-red-200 bg-red-50/10">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-red-900">
                            <ShieldAlert className="w-5 h-5 text-red-600" />
                            Zona de Peligro
                        </CardTitle>
                        <CardDescription className="text-red-700">
                            Acciones destructivas e irreversibles.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button
                            variant="destructive"
                            className="w-full justify-start"
                            onClick={async () => {
                                if (!user?.uid) return;
                                if (confirm("¿ESTÁS SEGURO? Esto borrará TODAS las ventas, productos e inventario de la base de datos para empezar de cero.")) {
                                    try {
                                        toast.loading("Eliminando datos...", { id: 'wiping' });
                                        const { clearUserData } = await import("@/services/dataClearer");
                                        await clearUserData(user.uid);
                                        toast.success("Proyecto limpiado correctamente", { id: 'wiping' });

                                        // Optional: Reload
                                        setTimeout(() => window.location.reload(), 1500);
                                    } catch (e) {
                                        console.error(e);
                                        toast.error("Error al limpiar datos", { id: 'wiping' });
                                    }
                                }
                            }}
                        >
                            <RefreshCw className="w-5 h-5 mr-3" />
                            <div className="flex flex-col items-start">
                                <span className="font-semibold">Resetear Proyecto (Wipe Data)</span>
                                <span className="text-xs font-normal opacity-90">Elimina ventas, productos y desconecta integraciones</span>
                            </div>
                        </Button>
                    </CardContent>
                </Card>

                {/* API Documentation */}
                <div className="lg:col-span-2">
                    <Card className="bg-slate-900 text-slate-100 border-slate-800">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-white">
                                <Terminal className="w-5 h-5 text-green-400" />
                                Documentación API
                            </CardTitle>
                            <CardDescription className="text-slate-400">
                                Base URL: <code className="text-blue-300">https://us-central1-negentropyai.cloudfunctions.net/api</code>
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">

                            {/* Endpoint: Sales */}
                            <div>
                                <h4 className="text-sm font-semibold text-green-400 mb-2">POST /api/v1/ingest/sales</h4>
                                <p className="text-xs text-slate-400 mb-3">Envía transacciones de venta</p>
                                <div className="bg-slate-950 p-4 rounded-lg font-mono text-xs overflow-x-auto border border-slate-800">
                                    <pre className="text-slate-300">{`curl -X POST https://us-central1-negentropyai.cloudfunctions.net/api/api/v1/ingest/sales \\
  -H "Authorization: Bearer ${apiKey?.key || 'YOUR_SECRET_KEY'}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "sale_date": "2024-03-20T14:30:00Z",
    "total_amount": 25.50,
    "products": [
      {"name": "Latte", "qty": 2, "price": 4.50}
    ],
    "payment_method": "card"
  }'`}</pre>
                                </div>
                            </div>

                            {/* Endpoint: Inventory */}
                            <div>
                                <h4 className="text-sm font-semibold text-green-400 mb-2">POST /api/v1/ingest/inventory</h4>
                                <p className="text-xs text-slate-400 mb-3">Actualiza niveles de inventario</p>
                                <div className="bg-slate-950 p-4 rounded-lg font-mono text-xs overflow-x-auto border border-slate-800">
                                    <pre className="text-slate-300">{`curl -X POST https://us-central1-negentropyai.cloudfunctions.net/api/api/v1/ingest/inventory \\
  -H "Authorization: Bearer ${apiKey?.key || 'YOUR_SECRET_KEY'}" \\
  -d '{
    "product_id": "SKU-12345",
    "product_name": "Café Colombia",
    "quantity": 47
  }'`}</pre>
                                </div>
                            </div>

                            {/* Endpoint: Products */}
                            <div>
                                <h4 className="text-sm font-semibold text-green-400 mb-2">POST /api/v1/ingest/products</h4>
                                <p className="text-xs text-slate-400 mb-3">Sincroniza catálogo de productos</p>
                                <div className="bg-slate-950 p-4 rounded-lg font-mono text-xs overflow-x-auto border border-slate-800">
                                    <pre className="text-slate-300">{`curl -X POST https://us-central1-negentropyai.cloudfunctions.net/api/api/v1/ingest/products \\
  -H "Authorization: Bearer ${apiKey?.key || 'YOUR_SECRET_KEY'}" \\
  -d '{
    "product_id": "SKU-12345",
    "name": "Café Colombia Premium",
    "category": "Bebidas",
    "price": 4.50,
    "cost": 2.20
  }'`}</pre>
                                </div>
                            </div>

                            {/* Endpoint: Raw */}
                            <div>
                                <h4 className="text-sm font-semibold text-green-400 mb-2">POST /api/v1/ingest/raw</h4>
                                <p className="text-xs text-slate-400 mb-3">Envía cualquier tipo de dato</p>
                                <div className="bg-slate-950 p-4 rounded-lg font-mono text-xs overflow-x-auto border border-slate-800">
                                    <pre className="text-slate-300">{`curl -X POST https://us-central1-negentropyai.cloudfunctions.net/api/api/v1/ingest/raw \\
  -H "Authorization: Bearer ${apiKey?.key || 'YOUR_SECRET_KEY'}" \\
  -d '{
    "data_type": "shift_report",
    "shift_start": "2024-03-20T08:00:00Z",
    "total_sales": 450.00,
    "transactions": 32
  }'`}</pre>
                                </div>
                            </div>

                        </CardContent>
                    </Card>
                </div>
            </div>


            <POSConnectionDialog
                open={isPOSDialogOpen}
                onOpenChange={setIsPOSDialogOpen}
            />
        </div >
    );
};

export default DeveloperSettings;
