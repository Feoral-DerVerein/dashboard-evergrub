import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useSquareConnection } from '@/hooks/useSquareConnection';
import { testSquareConnection } from '@/services/squareService';
import { db } from "@/lib/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import {
  CheckCircle2,
  XCircle,
  Loader2,
  Settings,
  Copy,
  Link as LinkIcon,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';

const SquareDashboard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const { connection, loading, error, disconnect, updateConnectionStatus } = useSquareConnection();
  const [isTesting, setIsTesting] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const webhookUrl = `${window.location.protocol}//${window.location.host}/api/webhooks/square/${user?.uid || 'demo'}`;

  const handleCopyWebhookUrl = () => {
    navigator.clipboard.writeText(webhookUrl);
    toast({
      title: "Copiado",
      description: "URL de Webhook copiada al portapapeles",
    });
  };

  const handleTestConnection = async () => {
    if (!connection) return;
    setIsTesting(true);
    try {
      const result = await testSquareConnection({
        application_id: connection.application_id,
        access_token: connection.access_token,
        location_id: connection.location_id,
      });

      if (result.success) {
        await updateConnectionStatus('connected', result.locationName);
        toast({
          title: "Conexión Exitosa",
          description: `Conectado a ${result.locationName}`,
        });
      } else {
        throw new Error(result.error || "Error al conectar con Square");
      }
    } catch (error) {
      toast({
        title: "Error de Conexión",
        description: error instanceof Error ? error.message : "Error desconocido",
        variant: "destructive",
      });
    } finally {
      setIsTesting(false);
    }
  };

  const handleDisconnect = async () => {
    setIsDisconnecting(true);
    try {
      await disconnect();
      toast({
        title: "Desconectado",
        description: "Se ha eliminado la conexión con Square.",
      });
      navigate('/import');
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo desconectar de Square",
        variant: "destructive",
      });
    } finally {
      setIsDisconnecting(false);
    }
  };

  const handleSyncCatalog = async () => {
    if (!connection || !user) return;

    setIsSyncing(true);
    try {
      // 1. Fetch from Square
      const { squareService } = await import('@/services/squareService');
      const result = await squareService.getProducts({
        application_id: connection.application_id,
        access_token: connection.access_token,
        location_id: connection.location_id,
      });

      if (!result.success || !result.products) {
        throw new Error(result.error || "Failed to fetch products from Square");
      }

      // 2. Transform and Save to Firestore
      const productsRef = collection(db, "products");
      let count = 0;

      for (const item of result.products) {
        if (item.type === "ITEM") {
          const itemData = item.item_data;
          const variation = itemData.variations?.[0]?.item_variation_data;

          const price = variation?.price_money?.amount
            ? (Number(variation.price_money.amount) / 100)
            : 0;

          await addDoc(productsRef, {
            tenant_id: user.uid,
            user_id: user.uid,
            product_name: itemData.name || "Unnamed Item",
            name: itemData.name || "Unnamed Item", // Double save for compatibility
            description: itemData.description || "",
            price: price,
            stock_quantity: 100, // Number
            quantity: 100, // Number, double save
            category: itemData.category_id || "Square Import",
            brand: "Square",
            expiration_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
            expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
            image: "https://images.unsplash.com/photo-1550989460-0adf9ea622e2?q=80&w=1000&auto=format&fit=crop",
            sku: variation?.sku || item.id,
            created_at: serverTimestamp(),
            source: "square"
          });
          count++;
        }
      }

      toast({
        title: "Sync Complete",
        description: `Successfully imported ${count} products from Square.`,
      });

    } catch (error) {
      console.error(error);
      toast({
        title: "Sync Failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
    } finally {
      setIsSyncing(false);
    }
  };

  // ... (rest of the component)

  // Add the button in the UI next to Dashboard title or in a new card
  // Replacing the header section to include the button:
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Square POS Integration</h1>
            <p className="text-gray-600 mt-1">Manage your Square connection and settings</p>
          </div>
          <Button
            variant="outline"
            onClick={() => navigate('/square-settings')}
          >
            <Settings className="h-4 w-4 mr-2" />
            Settings
          </Button>
        </div>

        {/* ... Rest of the cards ... */}

        {/* Connection Status Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className='flex items-center gap-4'>
                <CardTitle>Connection Status</CardTitle>
                <Badge
                  variant={connection?.connection_status === 'connected' ? 'default' : 'destructive'}
                  className={connection?.connection_status === 'connected' ? 'bg-green-500' : ''}
                >
                  {connection?.connection_status === 'connected' ? (
                    <><CheckCircle2 className="h-3 w-3 mr-1" /> Connected</>
                  ) : (
                    <><XCircle className="h-3 w-3 mr-1" /> Disconnected</>
                  )}
                </Badge>
              </div>
              <Button
                variant="default"
                size="sm"
                onClick={handleSyncCatalog}
                disabled={isSyncing || connection.connection_status !== 'connected'}
              >
                {isSyncing ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <RefreshCw className="h-4 w-4 mr-2" />}
                Sync Catalog
              </Button>
            </div>
            <CardDescription>
              {connection.location_name || 'Square Location'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm text-gray-600">Location ID</Label>
                <p className="font-mono text-sm mt-1">{connection.location_id}</p>
              </div>
              <div>
                <Label className="text-sm text-gray-600">Last Tested</Label>
                <p className="text-sm mt-1">
                  {connection.last_tested_at
                    ? new Date(connection.last_tested_at).toLocaleString()
                    : 'Never'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* API Configuration Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <LinkIcon className="h-5 w-5" />
              API Configuration
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Application ID</Label>
              <Input
                value={connection.application_id}
                readOnly
                className="font-mono text-sm"
              />
            </div>

            <div className="space-y-2">
              <Label>Access Token</Label>
              <Input
                value="••••••••••••••••"
                readOnly
                type="password"
                className="font-mono text-sm"
              />
            </div>

            <div className="space-y-2">
              <Label>Webhook URL (for n8n integration)</Label>
              <div className="flex gap-2">
                <Input
                  value={webhookUrl}
                  readOnly
                  className="font-mono text-sm"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleCopyWebhookUrl}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="flex gap-2 pt-4">
              <Button
                onClick={handleTestConnection}
                disabled={isTesting}
                className="flex-1"
              >
                {isTesting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Testing...
                  </>
                ) : (
                  'Test Connection'
                )}
              </Button>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="destructive"
                    disabled={isDisconnecting}
                    className="flex-1"
                  >
                    {isDisconnecting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Disconnecting...
                      </>
                    ) : (
                      'Disconnect'
                    )}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Disconnect from Square?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will remove your Square credentials and disconnect the integration.
                      You'll need to reconnect to use Square features again.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDisconnect}>
                      Disconnect
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </CardContent>
        </Card>

        {/* Info Card */}
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="pt-6">
            <div className="flex gap-3">
              <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-blue-900">
                <p className="font-medium mb-1">Next Steps</p>
                <p>
                  Configure webhook notifications and auto-sync settings in the Settings page.
                  Use the webhook URL above to set up n8n integration for real-time synchronization.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SquareDashboard;
