import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Loader2, CheckCircle, Store } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { glovoService, GlovoCredentials } from '@/services/pos/glovoService';
import { lastAppService, LastAppCredentials } from '@/services/pos/lastAppService';
import { eposNowService, EposNowCredentials } from '@/services/pos/eposNowService';
import { revoService, RevoCredentials } from '@/services/pos/revoService';

interface SpanishPOSDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    defaultTab?: 'glovo' | 'lastapp' | 'epos' | 'revo';
}

export const SpanishPOSDialog = ({ open, onOpenChange, defaultTab = 'glovo' }: SpanishPOSDialogProps) => {
    const { user } = useAuth();
    const [posType, setPosType] = useState(defaultTab);

    // Update POS type when dialog opens with new defaultTab
    useEffect(() => {
        if (open && defaultTab) {
            setPosType(defaultTab);
        }
    }, [open, defaultTab]);

    // Glovo state
    const [glovoApiKey, setGlovoApiKey] = useState('');
    const [glovoStoreId, setGlovoStoreId] = useState('');
    const [glovoEnv, setGlovoEnv] = useState<'sandbox' | 'production'>('production');
    const [glovoTesting, setGlovoTesting] = useState(false);
    const [glovoConnected, setGlovoConnected] = useState(false);

    // Last.app state
    const [lastAppApiKey, setLastAppApiKey] = useState('');
    const [lastAppBusinessId, setLastAppBusinessId] = useState('');
    const [lastAppTesting, setLastAppTesting] = useState(false);
    const [lastAppConnected, setLastAppConnected] = useState(false);

    // Epos Now state
    const [eposApiKey, setEposApiKey] = useState('');
    const [eposApiSecret, setEposApiSecret] = useState('');
    const [eposLocationId, setEposLocationId] = useState('');
    const [eposTesting, setEposTesting] = useState(false);
    const [eposConnected, setEposConnected] = useState(false);

    // Revo state
    const [revoApiToken, setRevoApiToken] = useState('');
    const [revoBusinessId, setRevoBusinessId] = useState('');
    const [revoEnv, setRevoEnv] = useState<'production' | 'staging'>('production');
    const [revoTesting, setRevoTesting] = useState(false);
    const [revoConnected, setRevoConnected] = useState(false);

    // Glovo handlers
    const handleGlovoTest = async () => {
        if (!glovoApiKey || !glovoStoreId) {
            toast.error('Por favor completa todos los campos');
            return;
        }

        setGlovoTesting(true);
        const credentials: GlovoCredentials = {
            apiKey: glovoApiKey,
            storeId: glovoStoreId,
            environment: glovoEnv
        };

        const success = await glovoService.testConnection(credentials);
        setGlovoTesting(false);

        if (success) {
            toast.success('Conexión exitosa con Glovo');
            setGlovoConnected(true);
        } else {
            toast.error('Error al conectar con Glovo. Verifica tus credenciales.');
            setGlovoConnected(false);
        }
    };

    const handleGlovoSave = async () => {
        if (!user?.uid || !glovoConnected) return;

        try {
            const credentials: GlovoCredentials = {
                apiKey: glovoApiKey,
                storeId: glovoStoreId,
                environment: glovoEnv
            };

            await glovoService.saveCredentials(user.uid, credentials);
            toast.success('Credenciales de Glovo guardadas correctamente');
            onOpenChange(false);
        } catch (error) {
            toast.error('Error al guardar credenciales');
        }
    };

    // Last.app handlers
    const handleLastAppTest = async () => {
        if (!lastAppApiKey || !lastAppBusinessId) {
            toast.error('Por favor completa todos los campos');
            return;
        }

        setLastAppTesting(true);
        const credentials: LastAppCredentials = {
            apiKey: lastAppApiKey,
            businessId: lastAppBusinessId
        };

        const success = await lastAppService.testConnection(credentials);
        setLastAppTesting(false);

        if (success) {
            toast.success('Conexión exitosa con Last.app');
            setLastAppConnected(true);
        } else {
            toast.error('Error al conectar con Last.app. Verifica tus credenciales.');
            setLastAppConnected(false);
        }
    };

    const handleLastAppSave = async () => {
        if (!user?.uid || !lastAppConnected) return;

        try {
            const credentials: LastAppCredentials = {
                apiKey: lastAppApiKey,
                businessId: lastAppBusinessId
            };

            await lastAppService.saveCredentials(user.uid, credentials);
            toast.success('Credenciales de Last.app guardadas correctamente');
            onOpenChange(false);
        } catch (error) {
            toast.error('Error al guardar credenciales');
        }
    };

    // Epos Now handlers
    const handleEposTest = async () => {
        if (!eposApiKey || !eposApiSecret || !eposLocationId) {
            toast.error('Por favor completa todos los campos');
            return;
        }

        setEposTesting(true);
        const credentials: EposNowCredentials = {
            apiKey: eposApiKey,
            apiSecret: eposApiSecret,
            locationId: eposLocationId
        };

        const success = await eposNowService.testConnection(credentials);
        setEposTesting(false);

        if (success) {
            toast.success('Conexión exitosa con Epos Now');
            setEposConnected(true);
        } else {
            toast.error('Error al conectar con Epos Now. Verifica tus credenciales.');
            setEposConnected(false);
        }
    };

    const handleEposSave = async () => {
        if (!user?.uid || !eposConnected) return;

        try {
            const credentials: EposNowCredentials = {
                apiKey: eposApiKey,
                apiSecret: eposApiSecret,
                locationId: eposLocationId
            };

            await eposNowService.saveCredentials(user.uid, credentials);
            toast.success('Credenciales de Epos Now guardadas correctamente');
            onOpenChange(false);
        } catch (error) {
            toast.error('Error al guardar credenciales');
        }
    };

    // Revo handlers
    const handleRevoTest = async () => {
        if (!revoApiToken || !revoBusinessId) {
            toast.error('Por favor completa todos los campos');
            return;
        }

        setRevoTesting(true);
        const credentials: RevoCredentials = {
            apiToken: revoApiToken,
            businessId: revoBusinessId,
            environment: revoEnv
        };

        const success = await revoService.testConnection(credentials);
        setRevoTesting(false);

        if (success) {
            toast.success('Conexión exitosa con Revo');
            setRevoConnected(true);
        } else {
            toast.error('Error al conectar con Revo. Verifica tus credenciales.');
            setRevoConnected(false);
        }
    };

    const handleRevoSave = async () => {
        if (!user?.uid || !revoConnected) return;

        try {
            const credentials: RevoCredentials = {
                apiToken: revoApiToken,
                businessId: revoBusinessId,
                environment: revoEnv
            };

            await revoService.saveCredentials(user.uid, credentials);
            toast.success('Credenciales de Revo guardadas correctamente');
            onOpenChange(false);
        } catch (error) {
            toast.error('Error al guardar credenciales');
        }
    };

    const getTitleByType = () => {
        switch (posType) {
            case 'glovo': return 'Glovo (Glop POS)';
            case 'lastapp': return 'Last.app';
            case 'epos': return 'Epos Now';
            case 'revo': return 'Revo XEF';
            default: return 'POS España';
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Store className="h-5 w-5" />
                        {getTitleByType()}
                    </DialogTitle>
                    <DialogDescription>
                        Conecta tu sistema POS para sincronizar productos, ventas e inventario automáticamente
                    </DialogDescription>
                </DialogHeader>

                {/* Glovo Form */}
                {posType === 'glovo' && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Glovo (Glop POS)</CardTitle>
                            <CardDescription>
                                Conecta tu cuenta de Glovo para sincronizar pedidos y productos
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="glovo-api-key">API Key</Label>
                                <Input
                                    id="glovo-api-key"
                                    type="password"
                                    placeholder="Ingresa tu API Key de Glovo"
                                    value={glovoApiKey}
                                    onChange={(e) => setGlovoApiKey(e.target.value)}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="glovo-store-id">Store ID</Label>
                                <Input
                                    id="glovo-store-id"
                                    placeholder="ID de tu tienda en Glovo"
                                    value={glovoStoreId}
                                    onChange={(e) => setGlovoStoreId(e.target.value)}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="glovo-env">Entorno</Label>
                                <Select value={glovoEnv} onValueChange={(v: any) => setGlovoEnv(v)}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="production">Producción</SelectItem>
                                        <SelectItem value="sandbox">Sandbox (Pruebas)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="flex gap-2">
                                <Button
                                    onClick={handleGlovoTest}
                                    disabled={glovoTesting}
                                    variant="outline"
                                    className="flex-1"
                                >
                                    {glovoTesting ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            Probando...
                                        </>
                                    ) : glovoConnected ? (
                                        <>
                                            <CheckCircle className="mr-2 h-4 w-4 text-green-600" />
                                            Conectado
                                        </>
                                    ) : (
                                        'Probar Conexión'
                                    )}
                                </Button>

                                <Button
                                    onClick={handleGlovoSave}
                                    disabled={!glovoConnected}
                                    className="flex-1"
                                >
                                    Guardar Configuración
                                </Button>
                            </div>

                            <div className="text-xs text-muted-foreground mt-4">
                                <p>📝 Cómo obtener tus credenciales:</p>
                                <ol className="list-decimal list-inside mt-2 space-y-1">
                                    <li>Accede a tu panel de Glovo Partner</li>
                                    <li>Ve a Configuración → API</li>
                                    <li>Genera una nueva API Key</li>
                                    <li>Copia el Store ID de tu tienda</li>
                                </ol>
                            </div>
                        </CardContent>
                    </Card>
                )}

                {/* Last.app Form */}
                {posType === 'lastapp' && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Last.app</CardTitle>
                            <CardDescription>
                                POS cloud español - Sincroniza ventas y productos en tiempo real
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="lastapp-api-key">API Key</Label>
                                <Input
                                    id="lastapp-api-key"
                                    type="password"
                                    placeholder="Ingresa tu API Key de Last.app"
                                    value={lastAppApiKey}
                                    onChange={(e) => setLastAppApiKey(e.target.value)}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="lastapp-business-id">Business ID</Label>
                                <Input
                                    id="lastapp-business-id"
                                    placeholder="ID de tu negocio en Last.app"
                                    value={lastAppBusinessId}
                                    onChange={(e) => setLastAppBusinessId(e.target.value)}
                                />
                            </div>

                            <div className="flex gap-2">
                                <Button
                                    onClick={handleLastAppTest}
                                    disabled={lastAppTesting}
                                    variant="outline"
                                    className="flex-1"
                                >
                                    {lastAppTesting ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            Probando...
                                        </>
                                    ) : lastAppConnected ? (
                                        <>
                                            <CheckCircle className="mr-2 h-4 w-4 text-green-600" />
                                            Conectado
                                        </>
                                    ) : (
                                        'Probar Conexión'
                                    )}
                                </Button>

                                <Button
                                    onClick={handleLastAppSave}
                                    disabled={!lastAppConnected}
                                    className="flex-1"
                                >
                                    Guardar Configuración
                                </Button>
                            </div>

                            <div className="text-xs text-muted-foreground mt-4">
                                <p>📝 Cómo obtener tus credenciales:</p>
                                <ol className="list-decimal list-inside mt-2 space-y-1">
                                    <li>Inicia sesión en Last.app</li>
                                    <li>Ve a Configuración → Integraciones</li>
                                    <li>Genera una API Key</li>
                                    <li>Copia tu Business ID</li>
                                </ol>
                            </div>
                        </CardContent>
                    </Card>
                )}

                {/* Epos Now Form */}
                {posType === 'epos' && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Epos Now</CardTitle>
                            <CardDescription>
                                Sistema POS internacional - Gestión completa de inventario
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="epos-api-key">API Key</Label>
                                <Input
                                    id="epos-api-key"
                                    type="password"
                                    placeholder="Ingresa tu API Key de Epos Now"
                                    value={eposApiKey}
                                    onChange={(e) => setEposApiKey(e.target.value)}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="epos-api-secret">API Secret</Label>
                                <Input
                                    id="epos-api-secret"
                                    type="password"
                                    placeholder="Ingresa tu API Secret"
                                    value={eposApiSecret}
                                    onChange={(e) => setEposApiSecret(e.target.value)}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="epos-location-id">Location ID</Label>
                                <Input
                                    id="epos-location-id"
                                    placeholder="ID de tu ubicación"
                                    value={eposLocationId}
                                    onChange={(e) => setEposLocationId(e.target.value)}
                                />
                            </div>

                            <div className="flex gap-2">
                                <Button
                                    onClick={handleEposTest}
                                    disabled={eposTesting}
                                    variant="outline"
                                    className="flex-1"
                                >
                                    {eposTesting ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            Probando...
                                        </>
                                    ) : eposConnected ? (
                                        <>
                                            <CheckCircle className="mr-2 h-4 w-4 text-green-600" />
                                            Conectado
                                        </>
                                    ) : (
                                        'Probar Conexión'
                                    )}
                                </Button>

                                <Button
                                    onClick={handleEposSave}
                                    disabled={!eposConnected}
                                    className="flex-1"
                                >
                                    Guardar Configuración
                                </Button>
                            </div>

                            <div className="text-xs text-muted-foreground mt-4">
                                <p>📝 Cómo obtener tus credenciales:</p>
                                <ol className="list-decimal list-inside mt-2 space-y-1">
                                    <li>Accede a Epos Now Back Office</li>
                                    <li>Ve a Settings → API</li>
                                    <li>Genera API Key y Secret</li>
                                    <li>Encuentra tu Location ID en Settings → Locations</li>
                                </ol>
                            </div>
                        </CardContent>
                    </Card>
                )}

                {/* Revo Form */}
                {posType === 'revo' && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Revo XEF</CardTitle>
                            <CardDescription>
                                Líder en hostelería española - Gestión integral de restaurantes
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="revo-api-token">API Token</Label>
                                <Input
                                    id="revo-api-token"
                                    type="password"
                                    placeholder="Ingresa tu API Token de Revo"
                                    value={revoApiToken}
                                    onChange={(e) => setRevoApiToken(e.target.value)}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="revo-business-id">Business ID</Label>
                                <Input
                                    id="revo-business-id"
                                    placeholder="ID de tu negocio en Revo"
                                    value={revoBusinessId}
                                    onChange={(e) => setRevoBusinessId(e.target.value)}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="revo-env">Entorno</Label>
                                <Select value={revoEnv} onValueChange={(v: any) => setRevoEnv(v)}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="production">Producción</SelectItem>
                                        <SelectItem value="staging">Staging (Pruebas)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="flex gap-2">
                                <Button
                                    onClick={handleRevoTest}
                                    disabled={revoTesting}
                                    variant="outline"
                                    className="flex-1"
                                >
                                    {revoTesting ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            Probando...
                                        </>
                                    ) : revoConnected ? (
                                        <>
                                            <CheckCircle className="mr-2 h-4 w-4 text-green-600" />
                                            Conectado
                                        </>
                                    ) : (
                                        'Probar Conexión'
                                    )}
                                </Button>

                                <Button
                                    onClick={handleRevoSave}
                                    disabled={!revoConnected}
                                    className="flex-1"
                                >
                                    Guardar Configuración
                                </Button>
                            </div>

                            <div className="text-xs text-muted-foreground mt-4">
                                <p>📝 Cómo obtener tus credenciales:</p>
                                <ol className="list-decimal list-inside mt-2 space-y-1">
                                    <li>Accede a Revo Dashboard</li>
                                    <li>Ve a Configuración → API & Integraciones</li>
                                    <li>Genera un nuevo API Token</li>
                                    <li>Copia tu Business ID</li>
                                </ol>
                            </div>
                        </CardContent>
                    </Card>
                )}
            </DialogContent>
        </Dialog>
    );
};
