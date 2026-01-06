import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';
import { db } from '@/lib/firebase';
import { collection, addDoc } from 'firebase/firestore';
import { ArrowLeft, Loader2, Zap, CheckCircle } from 'lucide-react';

const QuickDataInjector = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [isInjecting, setIsInjecting] = useState(false);
    const [injectedCount, setInjectedCount] = useState(0);
    const [isComplete, setIsComplete] = useState(false);

    const injectSalesData = async () => {
        if (!user?.uid) {
            toast.error('No user logged in');
            return;
        }

        setIsInjecting(true);
        setInjectedCount(0);
        setIsComplete(false);

        try {
            console.log('🚀 Starting quick data injection...');
            console.log('User ID:', user.uid);

            const salesData = [];
            const now = new Date();

            // Generate 60 sales over last 30 days
            for (let i = 0; i < 60; i++) {
                const daysAgo = Math.floor(Math.random() * 30);
                const date = new Date(now);
                date.setDate(date.getDate() - daysAgo);

                salesData.push({
                    tenant_id: user.uid,
                    sale_date: date.toISOString(),
                    created_at: date.toISOString(),
                    total_price: Math.floor(Math.random() * 100) + 20,
                    amount: Math.floor(Math.random() * 100) + 20,
                    products: [
                        {
                            name: 'Producto Test ' + Math.floor(Math.random() * 10),
                            quantity: Math.floor(Math.random() * 5) + 1,
                            price: Math.floor(Math.random() * 30) + 10
                        }
                    ],
                    payment_method: ['credit_card', 'debit_card', 'cash'][Math.floor(Math.random() * 3)],
                    status: 'completed'
                });
            }

            console.log(`📊 Generated ${salesData.length} sales records`);

            // Insert into Firestore
            let successCount = 0;
            const salesCollection = collection(db, 'sales');

            for (const sale of salesData) {
                try {
                    await addDoc(salesCollection, sale);
                    successCount++;
                    setInjectedCount(successCount);
                } catch (error) {
                    console.error('Error inserting sale:', error);
                }
            }

            console.log(`✅ Successfully inserted ${successCount} sales!`);

            setIsComplete(true);
            toast.success(`¡Éxito! ${successCount} ventas inyectadas`, {
                description: 'Ahora ve al dashboard para ver las predicciones de Nixtla',
            });

        } catch (error) {
            console.error('Error in injection:', error);
            toast.error('Error al inyectar datos', {
                description: error instanceof Error ? error.message : 'Error desconocido',
            });
        } finally {
            setIsInjecting(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-100 p-6 flex items-center justify-center">
            <Card className="max-w-2xl w-full shadow-2xl">
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle className="text-3xl font-bold text-purple-900 flex items-center gap-2">
                                <Zap className="h-8 w-8 text-yellow-500" />
                                Inyección Rápida de Datos
                            </CardTitle>
                            <CardDescription className="text-lg mt-2">
                                Genera datos de prueba para ver las predicciones de Nixtla
                            </CardDescription>
                        </div>
                        <Button
                            variant="outline"
                            onClick={() => navigate('/kpi')}
                            className="flex items-center gap-2"
                        >
                            <ArrowLeft className="h-4 w-4" />
                            Dashboard
                        </Button>
                    </div>
                </CardHeader>

                <CardContent className="space-y-6">
                    {/* Info Section */}
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <h3 className="font-semibold text-blue-900 mb-2">📊 Qué se va a crear:</h3>
                        <ul className="space-y-1 text-sm text-blue-800">
                            <li>✅ <strong>60 ventas</strong> distribuidas en los últimos 30 días</li>
                            <li>✅ Valores aleatorios entre <strong>$20 - $120</strong></li>
                            <li>✅ Productos variados con cantidades aleatorias</li>
                            <li>✅ Datos listos para <strong>predicciones de Nixtla</strong></li>
                        </ul>
                    </div>

                    {/* User Info */}
                    {user && (
                        <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                            <p className="text-sm text-green-800">
                                <strong>Usuario:</strong> {user.email}
                            </p>
                            <p className="text-xs text-green-600 mt-1">
                                Los datos se asociarán a tu cuenta
                            </p>
                        </div>
                    )}

                    {/* Progress */}
                    {isInjecting && (
                        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                            <div className="flex items-center gap-3">
                                <Loader2 className="h-6 w-6 animate-spin text-purple-600" />
                                <div>
                                    <p className="font-semibold text-purple-900">
                                        Inyectando datos...
                                    </p>
                                    <p className="text-sm text-purple-600">
                                        {injectedCount} / 60 ventas creadas
                                    </p>
                                </div>
                            </div>
                            <div className="mt-3 bg-purple-200 rounded-full h-2 overflow-hidden">
                                <div
                                    className="bg-purple-600 h-full transition-all duration-300"
                                    style={{ width: `${(injectedCount / 60) * 100}%` }}
                                />
                            </div>
                        </div>
                    )}

                    {/* Success */}
                    {isComplete && (
                        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                            <div className="flex items-center gap-3">
                                <CheckCircle className="h-6 w-6 text-green-600" />
                                <div>
                                    <p className="font-semibold text-green-900">
                                        ¡Datos inyectados correctamente!
                                    </p>
                                    <p className="text-sm text-green-600">
                                        {injectedCount} ventas creadas exitosamente
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Action Button */}
                    <Button
                        onClick={injectSalesData}
                        disabled={isInjecting}
                        className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white py-6 text-lg font-semibold"
                        size="lg"
                    >
                        {isInjecting ? (
                            <>
                                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                Inyectando {injectedCount}/60...
                            </>
                        ) : isComplete ? (
                            <>
                                <CheckCircle className="mr-2 h-5 w-5" />
                                Inyectar Nuevamente
                            </>
                        ) : (
                            <>
                                <Zap className="mr-2 h-5 w-5" />
                                Inyectar 60 Ventas de Prueba
                            </>
                        )}
                    </Button>

                    {/* Next Steps */}
                    {isComplete && (
                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                            <h3 className="font-semibold text-yellow-900 mb-2">🎯 Próximos pasos:</h3>
                            <ol className="space-y-2 text-sm text-yellow-800">
                                <li>1. Click en "Dashboard" arriba</li>
                                <li>2. Busca la sección "Resumen de Previsión"</li>
                                <li>3. Deberías ver valores en lugar de $0.00</li>
                                <li>4. Las predicciones de Nixtla estarán activas</li>
                            </ol>
                            <Button
                                onClick={() => navigate('/kpi')}
                                className="w-full mt-4 bg-yellow-600 hover:bg-yellow-700"
                            >
                                Ir al Dashboard Ahora →
                            </Button>
                        </div>
                    )}

                    {/* Warning */}
                    <p className="text-xs text-gray-500 text-center">
                        ⚠️ Página temporal de testing. Se eliminará después de las pruebas.
                    </p>
                </CardContent>
            </Card>
        </div>
    );
};

export default QuickDataInjector;
