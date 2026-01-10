import { db } from "@/lib/firebase";
import {
    serverTimestamp,
    collection,
    query,
    where,
    orderBy,
    limit,
    getDocs,
    addDoc,
    doc,
    getDoc
} from "firebase/firestore";
import { callOpenAI } from "@/lib/openai";
import { forecastCacheService } from "./forecastCacheService";

export interface ChatMessage {
    id: string;
    role: 'user' | 'model';
    text: string;
    timestamp: any;
}

export interface ChatResponse {
    text: string;
    component?: {
        type: 'product_card' | 'action_card' | 'chart_card';
        data: any;
    };
}

export const geminiService = {
    async loadChatHistory(userId: string): Promise<ChatMessage[]> {
        try {
            const chatRef = collection(db, "negentropy_chats");
            const q = query(
                chatRef,
                where("userId", "==", userId),
                orderBy("timestamp", "asc"),
                limit(50)
            );

            const querySnapshot = await getDocs(q);
            return querySnapshot.docs.map(doc => {
                const data = doc.data();
                return {
                    id: doc.id,
                    role: data.role,
                    text: data.text,
                    timestamp: data.timestamp?.toDate() || new Date()
                };
            });
        } catch (error) {
            console.error("Error loading chat history:", error);
            return [];
        }
    },

    async saveMessage(userId: string, message: Partial<ChatMessage>) {
        try {
            await addDoc(collection(db, "negentropy_chats"), {
                userId,
                role: message.role,
                text: message.text,
                timestamp: serverTimestamp()
            });
        } catch (error) {
            console.error("Error saving message:", error);
        }
    },

    async sendMessage(history: ChatMessage[], message: string, userId?: string): Promise<ChatResponse> {
        try {
            // 1. Guardar mensaje del usuario
            if (userId) {
                await this.saveMessage(userId, { role: 'user', text: message });
            }

            // 2. OBTENER CONTEXTO COMPLETO DE FIREBASE + NIXTLA
            let businessContext = "";

            if (userId) {
                try {
                    console.log("🔍 Fetching complete business context...");

                    // ===== VENTAS =====
                    const salesRef = collection(db, "sales");
                    const salesQ = query(salesRef, where("tenant_id", "==", userId), limit(100));
                    const salesSnap = await getDocs(salesQ);
                    const salesData = salesSnap.docs.map(d => d.data());

                    const totalRevenue = salesData.reduce((acc, curr) => acc + (curr.total || 0), 0);
                    const totalSales = salesData.length;
                    const avgSale = totalSales > 0 ? totalRevenue / totalSales : 0;

                    // ===== PRODUCTOS =====
                    const productsRef = collection(db, "products");
                    const productsQ = query(productsRef, where("tenant_id", "==", userId));
                    const productsSnap = await getDocs(productsQ);
                    const products = productsSnap.docs.map(d => ({ id: d.id, ...d.data() }));

                    // Stock total y valor
                    const totalStock = products.reduce((acc: number, p: any) => acc + (p.quantity || 0), 0);
                    const inventoryValue = products.reduce((acc: number, p: any) =>
                        acc + ((p.quantity || 0) * (p.price || 0)), 0
                    );

                    // Productos con stock bajo
                    const lowStock = products
                        .filter((p: any) => (p.quantity || 0) < 10)
                        .map((p: any) => `${p.name} (${p.quantity} unidades)`)
                        .slice(0, 5);

                    // Productos próximos a caducar
                    const today = new Date();
                    const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);

                    const expiring = products
                        .filter((p: any) => {
                            if (!p.expiration_date) return false;
                            const expDate = p.expiration_date.toDate ? p.expiration_date.toDate() : new Date(p.expiration_date);
                            return expDate >= today && expDate <= nextWeek;
                        })
                        .map((p: any) => `${p.name} (caduca pronto)`)
                        .slice(0, 5);

                    // ===== DONACIONES =====
                    const donationsRef = collection(db, "donations");
                    const donationsQ = query(donationsRef, where("tenant_id", "==", userId), limit(50));
                    const donationsSnap = await getDocs(donationsQ);
                    const donations = donationsSnap.docs.map(d => d.data());

                    const totalDonations = donations.length;
                    const donationsValue = donations.reduce((acc, d: any) => acc + (d.value || 0), 0);

                    // ===== MARKETPLACE =====
                    const marketplaceRef = collection(db, "marketplace_notifications");
                    const marketplaceQ = query(marketplaceRef, limit(20));
                    const marketplaceSnap = await getDocs(marketplaceQ);
                    const marketplaceItems = marketplaceSnap.docs.length;

                    // ===== NIXTLA FORECASTING =====
                    let forecastSummary = "";
                    try {
                        // Preparar historial de ventas para Nixtla
                        const last30Days = salesData
                            .filter((s: any) => s.date)
                            .sort((a: any, b: any) => {
                                const dateA = a.date.toDate ? a.date.toDate() : new Date(a.date);
                                const dateB = b.date.toDate ? b.date.toDate() : new Date(b.date);
                                return dateA.getTime() - dateB.getTime();
                            })
                            .slice(-30)
                            .map((s: any) => {
                                const date = s.date.toDate ? s.date.toDate() : new Date(s.date);
                                return {
                                    date: date.toISOString().split('T')[0],
                                    value: s.total || 0
                                };
                            });

                        if (last30Days.length >= 7) {
                            const forecast = await forecastCacheService.getForecast(userId, last30Days, 7, 'D');

                            if (forecast && forecast.length > 0) {
                                const projectedRevenue = forecast.reduce((sum, f) => sum + f.value, 0);
                                const avgForecast = projectedRevenue / forecast.length;
                                const trend = avgForecast > avgSale ? "al alza ↗️" : "a la baja ↘️";

                                forecastSummary = `
🔮 Predicción Nixtla (próximos 7 días):
- Ingresos proyectados: $${projectedRevenue.toFixed(2)}
- Venta diaria promedio proyectada: $${avgForecast.toFixed(2)}
- Tendencia: ${trend}
`;
                            }
                        } else {
                            forecastSummary = "\n⚠️ Nixtla: No hay suficientes datos históricos (mínimo 7 días)";
                        }
                    } catch (forecastError) {
                        console.warn("Could not fetch Nixtla forecast:", forecastError);
                        forecastSummary = "\n⚠️ Nixtla: Servicio no disponible temporalmente";
                    }

                    // ===== CONSTRUCCIÓN DEL CONTEXTO =====
                    businessContext = `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📊 CONTEXTO COMPLETO DEL NEGOCIO (Tiempo Real)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

💰 VENTAS:
- Total de ventas: ${totalSales}
- Ingresos totales: $${totalRevenue.toFixed(2)}
- Venta promedio: $${avgSale.toFixed(2)}

📦 INVENTARIO:
- Total de productos: ${products.length}
- Unidades en stock: ${totalStock}
- Valor del inventario: $${inventoryValue.toFixed(2)}

⚠️ ALERTAS:
${lowStock.length > 0 ? `- Stock bajo (${lowStock.length}): ${lowStock.join(", ")}` : "- ✅ No hay productos con stock bajo"}
${expiring.length > 0 ? `- Próximos a caducar (${expiring.length}): ${expiring.join(", ")}` : "- ✅ No hay productos próximos a caducar"}

🤝 DONACIONES:
- Total donado: ${totalDonations} productos
- Valor donado: $${donationsValue.toFixed(2)}

🏪 MARKETPLACE:
- Publicaciones activas: ${marketplaceItems}

${forecastSummary}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`;
                    console.log("✅ Business context loaded successfully");

                } catch (contextError) {
                    console.warn("Error obteniendo contexto:", contextError);
                    businessContext = "[No se pudo cargar el contexto del negocio]";
                }
            }

            // 3. Construir system prompt con contexto
            const systemPrompt = `
Eres Aladdin, el asistente de IA experto en retail de Negentropy.

${businessContext}

INSTRUCCIONES:
- Responde de forma concisa y profesional en español
- Usa TODOS los datos del contexto para dar recomendaciones específicas
- Menciona números exactos y métricas cuando sea relevante
- Si recomiendas acciones, usa estos tokens al final:
  * [SHOW_PRODUCT: <product_id>] - Mostrar producto
  * [SHOW_ACTION: discount|<product_id>|<product_name>|<percentage>] - Sugerir descuento
  * [SHOW_CHART: sales_trend] - Mostrar gráfico
`;

            // 4. Llamar a OpenAI
            const responseText = await callOpenAI(message, systemPrompt);

            // 7. Guardar respuesta
            if (userId) {
                await this.saveMessage(userId, { role: 'model', text: responseText });
            }

            // 8. Procesar tokens UI
            const productMatch = responseText.match(/\[SHOW_PRODUCT:\s*([^\]]+)\]/);
            const actionMatch = responseText.match(/\[SHOW_ACTION:\s*([^\]]+)\]/);
            const chartMatch = responseText.match(/\[SHOW_CHART:\s*([^\]]+)\]/);

            let cleanText = responseText
                .replace(/\[SHOW_PRODUCT:[^\]]+\]/g, '')
                .replace(/\[SHOW_ACTION:[^\]]+\]/g, '')
                .replace(/\[SHOW_CHART:[^\]]+\]/g, '')
                .trim();

            if (productMatch) {
                const productId = productMatch[1].trim();
                const productDoc = await getDoc(doc(db, "products", productId));
                if (productDoc.exists()) {
                    return {
                        text: cleanText,
                        component: {
                            type: 'product_card',
                            data: { id: productDoc.id, ...productDoc.data() }
                        }
                    };
                }
            }

            if (actionMatch) {
                const [type, productId, productName, value] = actionMatch[1].split('|');
                return {
                    text: cleanText,
                    component: {
                        type: 'action_card',
                        data: {
                            type,
                            title: `Aplicar Descuento ${value}%`,
                            description: `Reducir precio de ${productName}`,
                            actionLabel: "Aplicar",
                            productId,
                            productName,
                            value: parseFloat(value || "0")
                        }
                    }
                };
            }

            if (chartMatch) {
                return {
                    text: cleanText,
                    component: {
                        type: 'chart_card',
                        data: {
                            title: "Tendencia de Ventas",
                            type: 'line',
                            data: [
                                { day: 'Lun', revenue: 1200 },
                                { day: 'Mar', revenue: 1350 },
                                { day: 'Mié', revenue: 1250 },
                                { day: 'Jue', revenue: 1500 },
                                { day: 'Vie', revenue: 1800 },
                                { day: 'Sáb', revenue: 2100 },
                                { day: 'Dom', revenue: 1900 },
                            ]
                        }
                    }
                };
            }

            return { text: cleanText };

        } catch (error: any) {
            console.error("Error en Gemini:", error);
            return {
                text: `⚠️ Error al conectar con Aladdin: ${error.message || "Conexión fallida"}`
            };
        }
    },

    async generateOnboardingAnalysis(userId: string, data: any[], type: string): Promise<void> {
        // Implementación futura si es necesaria
    }
};
