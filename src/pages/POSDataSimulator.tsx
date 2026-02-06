import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';
import { Calendar, Database, Zap, TrendingUp, Package, AlertCircle } from 'lucide-react';
import { POSDataGenerator } from '@/services/posDataGenerator';
import { db } from '@/lib/firebase';
import { collection, addDoc, writeBatch, doc, Timestamp } from 'firebase/firestore';

export default function POSDataSimulator() {
    const { user } = useAuth();
    const [generating, setGenerating] = useState(false);
    const [progress, setProgress] = useState(0);
    const [stats, setStats] = useState<any>(null);

    // Configuration state
    const [config, setConfig] = useState({
        startDate: new Date(new Date().setFullYear(new Date().getFullYear() - 1)).toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0],
        avgSalesPerDay: 100,
        storeName: 'Ametller Origen - Demo'
    });

    const handleGenerate = async () => {
        if (!user?.uid) {
            toast.error('Debes iniciar sesión primero');
            return;
        }

        setGenerating(true);
        setProgress(0);
        setStats(null);

        try {
            const generatorConfig = {
                startDate: new Date(config.startDate),
                endDate: new Date(config.endDate),
                productsCount: 50,
                avgSalesPerDay: config.avgSalesPerDay,
                tenantId: user.uid,
                storeName: config.storeName
            };

            toast.info('Generando datos POS...');

            // Step 1: Generate Products
            setProgress(10);
            const products = POSDataGenerator.generateProducts(generatorConfig);
            console.log(`✅ Generated ${products.length} products`);

            // Step 2: Upload Products to Firebase
            setProgress(20);
            toast.info(`Subiendo ${products.length} productos...`);

            const productBatch = writeBatch(db);
            products.forEach((product) => {
                const productRef = doc(collection(db, 'products'));
                productBatch.set(productRef, {
                    ...product,
                    created_at: Timestamp.now()
                });
            });
            await productBatch.commit();
            console.log('✅ Products uploaded');

            // Step 3: Generate Sales
            setProgress(40);
            toast.info('Generando ventas (esto puede tardar un momento)...');
            const sales = POSDataGenerator.generateSales(generatorConfig, products);
            console.log(`✅ Generated ${sales.length} sales`);

            // Step 4: Upload Sales in batches (Firestore batch limit = 500)
            setProgress(50);
            toast.info(`Subiendo ${sales.length} ventas...`);

            const BATCH_SIZE = 500;
            for (let i = 0; i < sales.length; i += BATCH_SIZE) {
                const batch = writeBatch(db);
                const chunk = sales.slice(i, i + BATCH_SIZE);

                chunk.forEach((sale) => {
                    const saleRef = doc(collection(db, 'sales'));
                    batch.set(saleRef, sale);
                });

                await batch.commit();
                setProgress(50 + Math.floor((i / sales.length) * 30));
            }
            console.log('✅ Sales uploaded');

            // Step 5: Generate Inventory Batches
            setProgress(85);
            const batches = POSDataGenerator.generateInventoryBatches(products, generatorConfig);
            console.log(`✅ Generated ${batches.length} inventory batches`);

            toast.info(`Subiendo ${batches.length} lotes de inventario...`);
            const batchBatch = writeBatch(db);
            batches.forEach((batch) => {
                const batchRef = doc(collection(db, 'inventory_batches'));
                batchBatch.set(batchRef, batch);
            });
            await batchBatch.commit();
            console.log('✅ Inventory batches uploaded');

            // Step 6: Generate Waste Events
            setProgress(95);
            const wasteEvents = POSDataGenerator.generateWasteEvents(products, sales, generatorConfig);
            console.log(`✅ Generated ${wasteEvents.length} waste events`);

            toast.info(`Subiendo ${wasteEvents.length} eventos de desperdicio...`);
            const wasteBatch = writeBatch(db);
            wasteEvents.forEach((waste) => {
                const wasteRef = doc(collection(db, 'waste_events'));
                wasteBatch.set(wasteRef, waste);
            });
            await wasteBatch.commit();
            console.log('✅ Waste events uploaded');

            // Complete
            setProgress(100);
            setStats({
                products: products.length,
                sales: sales.length,
                batches: batches.length,
                waste: wasteEvents.length,
                totalRevenue: sales.reduce((sum, s) => sum + s.total, 0).toFixed(2),
                avgTicket: (sales.reduce((sum, s) => sum + s.total, 0) / sales.length).toFixed(2)
            });

            toast.success('🎉 ¡Datos POS generados exitosamente!');
        } catch (error) {
            console.error('Error generating data:', error);
            toast.error('Error al generar datos. Ver consola.');
        } finally {
            setGenerating(false);
        }
    };

    return (
        <div className="container mx-auto p-6 max-w-4xl">
            <div className="mb-6">
                <h1 className="text-3xl font-bold text-gray-900 mb-2">POS Data Simulator</h1>
                <p className="text-gray-600">Genera 1 año completo de datos POS estilo Ametller para demos</p>
            </div>

            {/* Configuration Card */}
            <Card className="mb-6">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Database className="h-5 w-5" />
                        Configuración
                    </CardTitle>
                    <CardDescription>
                        Define los parámetros de generación de datos
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <Label htmlFor="startDate">Fecha Inicio</Label>
                            <Input
                                id="startDate"
                                type="date"
                                value={config.startDate}
                                onChange={(e) => setConfig({ ...config, startDate: e.target.value })}
                                disabled={generating}
                            />
                        </div>
                        <div>
                            <Label htmlFor="endDate">Fecha Fin</Label>
                            <Input
                                id="endDate"
                                type="date"
                                value={config.endDate}
                                onChange={(e) => setConfig({ ...config, endDate: e.target.value })}
                                disabled={generating}
                            />
                        </div>
                    </div>

                    <div>
                        <Label htmlFor="avgSales">Ventas Promedio por Día</Label>
                        <Input
                            id="avgSales"
                            type="number"
                            min="50"
                            max="300"
                            value={config.avgSalesPerDay}
                            onChange={(e) => setConfig({ ...config, avgSalesPerDay: parseInt(e.target.value) })}
                            disabled={generating}
                        />
                        <p className="text-xs text-gray-500 mt-1">
                            Se aplicarán patrones semanales y estacionales automáticamente
                        </p>
                    </div>

                    <div>
                        <Label htmlFor="storeName">Nombre de Tienda</Label>
                        <Input
                            id="storeName"
                            value={config.storeName}
                            onChange={(e) => setConfig({ ...config, storeName: e.target.value })}
                            disabled={generating}
                        />
                    </div>
                </CardContent>
            </Card>

            {/* Features Preview */}
            <div className="grid grid-cols-3 gap-4 mb-6">
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-3">
                            <Package className="h-8 w-8 text-blue-500" />
                            <div>
                                <div className="text-2xl font-bold">~50</div>
                                <div className="text-xs text-gray-500">Productos</div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-3">
                            <TrendingUp className="h-8 w-8 text-green-500" />
                            <div>
                                <div className="text-2xl font-bold">~36K</div>
                                <div className="text-xs text-gray-500">Ventas/Año</div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-3">
                            <Calendar className="h-8 w-8 text-purple-500" />
                            <div>
                                <div className="text-2xl font-bold">365</div>
                                <div className="text-xs text-gray-500">Días Continuos</div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Generate Button */}
            <Card className="mb-6">
                <CardContent className="pt-6">
                    <Button
                        onClick={handleGenerate}
                        disabled={generating || !user}
                        className="w-full h-12 text-lg"
                        size="lg"
                    >
                        {generating ? (
                            <>
                                <Zap className="mr-2 h-5 w-5 animate-pulse" />
                                Generando Datos...
                            </>
                        ) : (
                            <>
                                <Zap className="mr-2 h-5 w-5" />
                                Generar Datos POS
                            </>
                        )}
                    </Button>

                    {generating && (
                        <div className="mt-4">
                            <Progress value={progress} className="h-2" />
                            <p className="text-sm text-gray-500 text-center mt-2">{progress}% completado</p>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Results Card */}
            {stats && (
                <Card className="border-green-200 bg-green-50">
                    <CardHeader>
                        <CardTitle className="text-green-800 flex items-center gap-2">
                            <AlertCircle className="h-5 w-5" />
                            ¡Generación Completa!
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <div className="text-sm text-gray-600">Productos Creados</div>
                                <div className="text-2xl font-bold">{stats.products}</div>
                            </div>
                            <div>
                                <div className="text-sm text-gray-600">Ventas Generadas</div>
                                <div className="text-2xl font-bold">{stats.sales.toLocaleString()}</div>
                            </div>
                            <div>
                                <div className="text-sm text-gray-600">Lotes Inventario</div>
                                <div className="text-2xl font-bold">{stats.batches}</div>
                            </div>
                            <div>
                                <div className="text-sm text-gray-600">Eventos Desperdicio</div>
                                <div className="text-2xl font-bold">{stats.waste}</div>
                            </div>
                            <div>
                                <div className="text-sm text-gray-600">Ingresos Totales</div>
                                <div className="text-2xl font-bold text-green-600">€{parseFloat(stats.totalRevenue).toLocaleString()}</div>
                            </div>
                            <div>
                                <div className="text-sm text-gray-600">Ticket Promedio</div>
                                <div className="text-2xl font-bold">€{stats.avgTicket}</div>
                            </div>
                        </div>

                        <div className="mt-6 p-4 bg-white rounded-lg border border-green-200">
                            <h4 className="font-semibold mb-2 flex items-center gap-2">
                                <Zap className="h-4 w-4 text-yellow-500" />
                                Próximos Pasos
                            </h4>
                            <ul className="text-sm space-y-1 text-gray-700">
                                <li>✅ Ve al Dashboard y recarga la página (F5)</li>
                                <li>✅ Verifica que todas las tarjetas muestren datos reales</li>
                                <li>✅ Prueba el chatbot con preguntas sobre productos</li>
                                <li>✅ Revisa las predicciones en Analítica Predictiva</li>
                            </ul>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Warning */}
            <Card className="border-yellow-200 bg-yellow-50">
                <CardContent className="pt-6">
                    <div className="flex gap-3">
                        <AlertCircle className="h-5 w-5 text-yellow-600 shrink-0 mt-0.5" />
                        <div className="text-sm text-yellow-800">
                            <strong>Nota:</strong> Este proceso puede tardar 1-2 minutos dependiendo de la cantidad de datos.
                            Los datos se subirán a Firebase y estarán disponibles inmediatamente en el dashboard.
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
