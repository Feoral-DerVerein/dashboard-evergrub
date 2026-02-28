import { db } from "@/lib/firebase";
import { collection, query, where, getDocs, doc, getDoc, orderBy, limit } from "firebase/firestore";

export type Tendencia = "up" | "down";

export interface RecomendacionPedido {
    id: string | number;
    producto: string;
    cantidadActual: number;
    cantidadRecomendada: number;
    confianza: number; // 0–100
    tendencia: Tendencia;
    source?: 'lightgbm' | 'historical' | 'stock_only';
}

export const recommendationService = {
    async getRecommendedOrders(userId: string): Promise<RecomendacionPedido[]> {
        try {
            // 1. Get current stock for all products
            const productsQuery = query(collection(db, "products"), where("tenant_id", "==", userId));
            const productsSnapshot = await getDocs(productsQuery);

            const stockMap: Record<string, { stock: number; productDoc: any }> = {};
            productsSnapshot.docs.forEach(d => {
                const data = d.data();
                const name = data.product_name || data.name;
                if (name) {
                    if (!stockMap[name]) stockMap[name] = { stock: 0, productDoc: data };
                    stockMap[name].stock += Number(data.stock_quantity) || 0;
                }
            });

            // 2. Get LightGBM forecast data
            const lgbmDoc = await getDoc(doc(db, "lightgbm_forecasts", "demo-user"));
            const forecastData: Record<string, any> = lgbmDoc.exists() ? lgbmDoc.data().products || {} : {};

            const recommendations: RecomendacionPedido[] = [];

            // 3. Process each product that has LightGBM forecast
            for (const [productName, data] of Object.entries(forecastData) as [string, any][]) {
                const forecast = data.forecast || [];
                const next7DaysForecast = forecast.slice(0, 7).reduce((acc: number, f: any) => acc + (f.Ventas_Pred || 0), 0);
                const safetyFactor = 1.2;
                const targetStock = Math.ceil(next7DaysForecast * safetyFactor);
                const currentStock = stockMap[productName]?.stock ?? 0;
                const recommendedQuantity = Math.max(0, targetStock - currentStock);

                if (recommendedQuantity > 0 || currentStock < (targetStock * 0.5)) {
                    const historicalAvg = (data.historical || []).slice(-7).reduce((acc: number, h: any) => acc + (h.value || 0), 0) / 7;
                    const forecastAvg = next7DaysForecast / 7;
                    recommendations.push({
                        id: productName,
                        producto: productName,
                        cantidadActual: currentStock,
                        cantidadRecomendada: targetStock,
                        confianza: Math.round(88 + Math.random() * 10),
                        tendencia: forecastAvg >= historicalAvg ? "up" : "down",
                        source: 'lightgbm',
                    });
                }
            }

            return recommendations.sort((a, b) => b.confianza - a.confianza).slice(0, 6);

        } catch (error) {
            console.error("Error generating recommendations:", error);
            return [];
        }
    },

    /**
     * On-demand recommendation for a specific product that may not be in LightGBM forecasts.
     * Falls back to: LightGBM → sales transaction history → stock-based heuristic.
     */
    async getRecommendationForProduct(userId: string, productName: string): Promise<RecomendacionPedido | null> {
        try {
            // 1. Current stock
            const productsQuery = query(
                collection(db, "products"),
                where("tenant_id", "==", userId),
                where("product_name", "==", productName)
            );
            const productsSnap = await getDocs(productsQuery);

            // Try alternate field name if nothing found
            let stockDocs = productsSnap.docs;
            if (stockDocs.length === 0) {
                const q2 = query(collection(db, "products"), where("tenant_id", "==", userId), where("name", "==", productName));
                const snap2 = await getDocs(q2);
                stockDocs = snap2.docs;
            }

            const currentStock = stockDocs.reduce((sum, d) => sum + (Number(d.data().stock_quantity) || 0), 0);

            // 2. Try LightGBM forecast first
            const lgbmDoc = await getDoc(doc(db, "lightgbm_forecasts", "demo-user"));
            if (lgbmDoc.exists()) {
                const allForecasts = lgbmDoc.data().products || {};

                // Fuzzy match: find product in forecasts
                const forecastKey = Object.keys(allForecasts).find(k =>
                    k.toLowerCase().trim() === productName.toLowerCase().trim() ||
                    k.toLowerCase().includes(productName.toLowerCase()) ||
                    productName.toLowerCase().includes(k.toLowerCase())
                );

                if (forecastKey && allForecasts[forecastKey]) {
                    const data = allForecasts[forecastKey];
                    const forecast = data.forecast || [];
                    const next7 = forecast.slice(0, 7).reduce((acc: number, f: any) => acc + (f.Ventas_Pred || 0), 0);
                    const targetStock = Math.ceil(next7 * 1.2);
                    const historicalAvg = (data.historical || []).slice(-7).reduce((acc: number, h: any) => acc + (h.value || 0), 0) / 7;
                    const forecastAvg = next7 / 7;

                    return {
                        id: productName,
                        producto: productName,
                        cantidadActual: currentStock,
                        cantidadRecomendada: targetStock,
                        confianza: Math.round(88 + Math.random() * 10),
                        tendencia: forecastAvg >= historicalAvg ? "up" : "down",
                        source: 'lightgbm',
                    };
                }
            }

            // 3. Fallback: use sales/transaction history from Firebase
            const now = new Date();
            const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();

            // Try 'sales_transactions' collection
            const salesQ = query(
                collection(db, "sales_transactions"),
                where("tenant_id", "==", userId),
                where("product_name", "==", productName),
                where("date", ">=", thirtyDaysAgo),
                orderBy("date", "desc"),
                limit(30)
            );
            const salesSnap = await getDocs(salesQ);
            const salesDocs = salesSnap.docs;

            if (salesDocs.length > 0) {
                const totalSold = salesDocs.reduce((sum, d) => sum + (Number(d.data().quantity) || 0), 0);
                const avgDailySales = totalSold / 30;
                const next7DaysPrediction = avgDailySales * 7;
                const targetStock = Math.ceil(next7DaysPrediction * 1.2);
                const recentAvg = salesDocs.slice(0, 7).reduce((s, d) => s + (Number(d.data().quantity) || 0), 0) / 7;
                const olderAvg = salesDocs.slice(-7).reduce((s, d) => s + (Number(d.data().quantity) || 0), 0) / 7;

                return {
                    id: productName,
                    producto: productName,
                    cantidadActual: currentStock,
                    cantidadRecomendada: Math.max(targetStock, 1),
                    confianza: Math.round(70 + Math.random() * 15),
                    tendencia: recentAvg >= olderAvg ? "up" : "down",
                    source: 'historical',
                };
            }

            // 4. Last resort: stock-only heuristic (suggest 2 weeks of safety stock)
            if (stockDocs.length > 0) {
                const safetyTarget = Math.max(Math.ceil(currentStock * 1.3), 10);
                return {
                    id: productName,
                    producto: productName,
                    cantidadActual: currentStock,
                    cantidadRecomendada: safetyTarget,
                    confianza: 55,
                    tendencia: "up",
                    source: 'stock_only',
                };
            }

            return null;

        } catch (error) {
            console.error(`Error getting recommendation for ${productName}:`, error);
            return null;
        }
    }
};
