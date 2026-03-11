import React, { useState } from 'react';
import { db } from '@/lib/firebase';
import { useAuth } from '@/context/AuthContext';
import { collection, query, where, getDocs, setDoc, doc, addDoc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Database } from 'lucide-react';
import { toast } from 'sonner';

export function InjectDataButton() {
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);

    const injectData = async () => {
        if (!user?.uid) {
            toast.error("Debes iniciar sesión primero");
            return;
        }

        setLoading(true);
        toast.info("Iniciando inyección de datos (LightGBM & histórico)...");

        try {
            const userId = user.uid;

            // 1. Obtener productos activos
            const productsSnap = await getDocs(query(collection(db, 'products'), where('tenant_id', '==', userId)));
            const existingProducts = productsSnap.docs.map(d => ({
                id: d.id,
                name: d.data().product_name || d.data().name,
                stock: Number(d.data().stock_quantity) || Number(d.data().quantity) || 0,
            })).filter(p => p.name);

            if (existingProducts.length === 0) {
                toast.error("No se encontraron productos. Añade algunos primero.");
                setLoading(false);
                return;
            }

            // 2. Definir perfiles base
            const profiles = [
                { keywords: ['aceite', 'vegetal'], avgDaily: 3.5, trend: 1.15 },
                { keywords: ['leche', 'milk'], avgDaily: 8.0, trend: 1.05 },
                { keywords: ['yogur', 'yogurt'], avgDaily: 5.5, trend: 0.95 },
                { keywords: ['pan', 'bread', 'baguette'], avgDaily: 12.0, trend: 1.10 },
                { keywords: ['croissant'], avgDaily: 7.0, trend: 1.20 },
                { keywords: ['manzana', 'apple'], avgDaily: 6.0, trend: 0.90 },
                { keywords: ['plátano', 'banana'], avgDaily: 9.0, trend: 1.0 },
                { keywords: ['tomate', 'tomato'], avgDaily: 7.5, trend: 1.05 },
                { keywords: ['lechuga', 'lettuce'], avgDaily: 4.5, trend: 0.85 },
                { keywords: ['pollo', 'chicken'], avgDaily: 5.0, trend: 1.10 },
                { keywords: ['carne', 'meat', 'beef'], avgDaily: 4.0, trend: 0.95 },
                { keywords: ['arroz', 'rice'], avgDaily: 3.0, trend: 1.0 },
                { keywords: ['pasta'], avgDaily: 4.0, trend: 1.05 },
                { keywords: ['queso', 'cheese'], avgDaily: 3.5, trend: 1.15 },
                { keywords: ['zumo', 'juice', 'naranja'], avgDaily: 6.0, trend: 1.10 },
                { keywords: ['canelones', 'lasagna', 'pasta'], avgDaily: 3.0, trend: 0.90 },
                { keywords: ['bolsa', 'sorpresa'], avgDaily: 2.0, trend: 1.25 },
            ];

            const getProfile = (productName) => {
                const lower = String(productName).toLowerCase();
                for (const p of profiles) {
                    if (p.keywords.some(k => lower.includes(k))) return p;
                }
                return { avgDaily: 4.0, trend: 1.0 };
            };

            const generateTimeSeries = (productName, avgDailySales, trend = 1.0) => {
                const historical = [];
                const forecast = [];
                const today = new Date();

                for (let i = 60; i >= 1; i--) {
                    const date = new Date(today);
                    date.setDate(date.getDate() - i);
                    const noise = 1 + (Math.random() - 0.5) * 0.3;
                    const weekendBoost = [0, 6].includes(date.getDay()) ? 1.3 : 1.0;
                    const value = Math.max(0, Math.round(avgDailySales * noise * weekendBoost));
                    historical.push({ ds: date.toISOString().split('T')[0], value, product: productName });
                }

                const baseForForecast = avgDailySales * trend;
                for (let i = 1; i <= 7; i++) {
                    const date = new Date(today);
                    date.setDate(date.getDate() + i);
                    const noise = 1 + (Math.random() - 0.5) * 0.2;
                    const weekendBoost = [0, 6].includes(date.getDay()) ? 1.25 : 1.0;
                    const pred = Math.max(0, Math.round(baseForForecast * noise * weekendBoost * 10) / 10);
                    forecast.push({ ds: date.toISOString().split('T')[0], Ventas_Pred: pred, yhat_lower: pred * 0.75, yhat_upper: pred * 1.35 });
                }

                return { historical, forecast };
            };

            // 3. Escribir lightgbm_forecasts
            const productsForForecast = {};
            for (const product of existingProducts) {
                const profile = getProfile(product.name);
                productsForForecast[product.name] = generateTimeSeries(product.name, profile.avgDaily, profile.trend);
            }

            const extraProducts = ['Zumo Naranja 1L', 'Aceite Vegetal', 'Pan de Molde', 'Yogur Griego'];
            for (const name of extraProducts) {
                if (!productsForForecast[name]) {
                    const profile = getProfile(name);
                    productsForForecast[name] = generateTimeSeries(name, profile.avgDaily, profile.trend);
                }
            }

            await setDoc(doc(db, 'lightgbm_forecasts', userId), {
                userId,
                updatedAt: new Date().toISOString(),
                products: productsForForecast,
            });

            // 4. Escribir sales_transactions
            const txRef = collection(db, 'sales_transactions');
            const today = new Date();
            for (const product of existingProducts) {
                const profile = getProfile(product.name);
                for (let i = 30; i >= 1; i--) {
                    const date = new Date(today);
                    date.setDate(date.getDate() - i);
                    if (Math.random() > 0.15) {
                        const noise = 1 + (Math.random() - 0.5) * 0.4;
                        const quantity = Math.max(1, Math.round(profile.avgDaily * noise));
                        await addDoc(txRef, {
                            tenant_id: userId,
                            product_name: product.name,
                            quantity,
                            date: date.toISOString(),
                            created_at: date.toISOString(),
                            amount: quantity * 2.5 // Fake price
                        });
                    }
                }
            }

            toast.success("¡Datos inyectados exitosamente! Recarga la página.");
        } catch (error) {
            console.error(error);
            toast.error("Error al inyectar datos: " + error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Button
            onClick={injectData}
            disabled={loading}
            variant="outline"
            className="flex items-center gap-2 border-emerald-500 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 absolute top-4 right-4 z-50"
        >
            <Database className="w-4 h-4" />
            {loading ? "Inyectando..." : "Inyectar Datos LightGBM"}
        </Button>
    );
}
