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
    getDoc,
    updateDoc,
    increment,
    deleteDoc,
    writeBatch
} from "firebase/firestore";
import { callGemini } from "@/lib/gemini";
import { forecastCacheService } from "./forecastCacheService";
import { predictiveAnalyticsService } from "./predictiveAnalyticsService";
import { dashboardAnalyticsService } from "./dashboardAnalyticsService";
import { weatherService } from "./weatherService";

import { smartAuditService } from "./smartAuditService";
import { performanceEngineService } from "./performanceEngineService";

export interface ChatMessage {
    id: string;
    role: 'user' | 'model';
    text: string;
    timestamp: any;
}

export type ChatComponentType = 'product_card' | 'action_card' | 'chart_card' | 'product_carousel' | 'money_card' | 'batch_action_card' | 'predictor_card' | 'compliance_card' | 'alert_carousel' | 'waste_card' | 'dashboard_summary' | 'risk_engine' | 'top_products_card' | 'alerts_card' | 'product_sales_prediction' | 'demand_forecast_card' | 'optimal_pricing_card' | 'audit_route_card' | 'operational_tasks' | 'auto_diagnosis' | 'product_lifecycle_card' | 'inventory_optimizer_card';

export interface ChatResponse {
    text: string;
    component?: {
        type: ChatComponentType;
        data: any;
    };
}

export interface ChatSession {
    id: string;
    title: string;
    createdAt: any;
    lastMessage?: string;
}

export const geminiService = {
    // --- SESSION MANAGEMENT ---

    async createSession(userId: string, firstMessage?: string): Promise<string> {
        try {
            // Generate title from first message or default
            let title = "Nueva Conversación";
            if (firstMessage) {
                const words = firstMessage.split(' ').slice(0, 5).join(' ');
                title = words.length < firstMessage.length ? `${words}...` : words;
            }

            const sessionsRef = collection(db, "users", userId, "chat_sessions");
            const docRef = await addDoc(sessionsRef, {
                title,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
                messagesCount: 0
            });

            return docRef.id;
        } catch (error) {
            console.error("Error creating session:", error);
            throw error;
        }
    },

    async getSessions(userId: string): Promise<ChatSession[]> {
        try {
            const sessionsRef = collection(db, "users", userId, "chat_sessions");
            const q = query(sessionsRef, orderBy("updatedAt", "desc"), limit(20));
            const snapshot = await getDocs(q);

            return snapshot.docs.map(doc => ({
                id: doc.id,
                title: doc.data().title || "Chat sin título",
                createdAt: doc.data().createdAt?.toDate() || new Date(),
                lastMessage: doc.data().lastMessage
            }));
        } catch (error) {
            console.error("Error fetching sessions:", error);
            return [];
        }
    },

    async deleteSession(userId: string, sessionId: string): Promise<void> {
        if (!userId || !sessionId) return;
        try {
            // Delete messages subcollection first (Firestore doesn't auto-cascade)
            const messagesRef = collection(db, 'users', userId, 'chat_sessions', sessionId, 'messages');
            const messagesSnap = await getDocs(messagesRef);

            const batch = writeBatch(db);
            messagesSnap.docs.forEach((doc) => {
                batch.delete(doc.ref);
            });

            // Delete session document
            const sessionRef = doc(db, 'users', userId, 'chat_sessions', sessionId);
            batch.delete(sessionRef);

            await batch.commit();
            console.log(`✅ Session ${sessionId} deleted successfully`);
        } catch (error) {
            console.error("Error deleting session:", error);
            throw error;
        }
    },

    async loadSessionMessages(userId: string, sessionId: string): Promise<ChatMessage[]> {
        try {
            const messagesRef = collection(db, "users", userId, "chat_sessions", sessionId, "messages");
            const q = query(messagesRef, orderBy("timestamp", "asc"));
            const snapshot = await getDocs(q);

            return snapshot.docs.map(doc => {
                const data = doc.data();
                return {
                    id: doc.id,
                    role: data.role,
                    text: data.text,
                    timestamp: data.timestamp?.toDate() || new Date(),
                    component: data.component // Include persisted component data
                };
            });
        } catch (error) {
            console.error("Error fetching session messages:", error);
            return [];
        }
    },

    // --- MESSAGE HANDLING ---

    // Deprecated: Old single-stream loader
    async loadChatHistory(userId: string): Promise<ChatMessage[]> {
        // Fallback for compatibility, return empty or migrate if needed
        return [];
    },

    async saveMessage(userId: string, message: Partial<ChatMessage>, sessionId?: string) {
        try {
            if (!sessionId) {
                console.warn("Saving message without sessionId (legacy mode)");
                // Legacy save to global collection (optional: keep or remove)
                await addDoc(collection(db, "negentropy_chats"), {
                    userId,
                    role: message.role,
                    text: message.text,
                    timestamp: serverTimestamp()
                });
                return;
            }

            // Save to sub-collection
            const messagesRef = collection(db, "users", userId, "chat_sessions", sessionId, "messages");
            await addDoc(messagesRef, {
                role: message.role,
                text: message.text,
                component: (message as any).component || null, // Persist UI component data if any
                timestamp: serverTimestamp()
            });

            // Update session metadata
            const sessionRef = doc(db, "users", userId, "chat_sessions", sessionId);
            await updateDoc(sessionRef, {
                lastMessage: message.text?.slice(0, 50) + "...",
                updatedAt: serverTimestamp(),
                messagesCount: increment(1)
            });

        } catch (error) {
            console.error("Error saving message:", error);
        }
    },

    async sendMessage(history: ChatMessage[], message: string, userId?: string, sessionId?: string): Promise<ChatResponse> {
        try {
            // 1. Guardar mensaje del usuario
            if (userId && sessionId) {
                await this.saveMessage(userId, { role: 'user', text: message }, sessionId);
            } else if (userId) {
                // Fallback legacy
                await this.saveMessage(userId, { role: 'user', text: message });
            }

            // 2. OBTENER CONTEXTO COMPLETO DE FIREBASE + NIXTLA
            let businessContext = "";
            let salesData: any[] = []; // Scope lifted for chart generation

            // Variables for new analytics features (scope lifted for token handlers)
            let wasteData: any = null;
            let dashboardData: any = null;
            let riskEngineData: any = null;
            let topProductsData: any[] = [];
            let alertsData: any[] = [];

            if (userId) {
                try {
                    console.log("🔍 Fetching complete business context...");
                    const startTime = performance.now();

                    // ===== PARALLEL DATA FETCHING (Optimization #1) =====
                    // Execute all Firebase queries in parallel instead of serially
                    const [salesSnap, productsSnap, donationsSnap, marketplaceSnap] = await Promise.all([
                        // VENTAS
                        getDocs(query(collection(db, "sales"), where("tenant_id", "==", userId), limit(100))),
                        // PRODUCTOS
                        getDocs(query(collection(db, "products"), where("tenant_id", "==", userId))),
                        // DONACIONES
                        getDocs(query(collection(db, "donations"), where("tenant_id", "==", userId), limit(50))),
                        // MARKETPLACE
                        getDocs(query(collection(db, "marketplace_notifications"), limit(20)))
                    ]);

                    const fetchTime = performance.now() - startTime;
                    console.log(`⚡ Parallel fetch completed in ${fetchTime.toFixed(0)}ms`);

                    // ===== PROCESS SALES DATA =====
                    salesData = salesSnap.docs.map(d => d.data());
                    const totalRevenue = salesData.reduce((acc, curr) => acc + (curr.total || 0), 0);
                    const totalSales = salesData.length;
                    const avgSale = totalSales > 0 ? totalRevenue / totalSales : 0;

                    // ===== PROCESS PRODUCTS DATA =====
                    const products = productsSnap.docs.map(d => ({ id: d.id, ...d.data() }));

                    // Stock total y valor
                    const totalStock = products.reduce((acc: number, p: any) => acc + (p.quantity || 0), 0);
                    const inventoryValue = products.reduce((acc: number, p: any) =>
                        acc + ((p.quantity || 0) * (p.price || 0)), 0
                    );

                    // ===== SALES AGGREGATION PER PRODUCT =====
                    const productSalesMap = new Map<string, { count: number, revenue: number }>();

                    salesData.forEach((sale: any) => {
                        if (sale.products && Array.isArray(sale.products)) {
                            sale.products.forEach((item: any) => {
                                // Try to match by ID first, then name
                                const key = item.id || item.productId || item.name;
                                if (!key) return;

                                const current = productSalesMap.get(key) || { count: 0, revenue: 0 };
                                const qty = Number(item.quantity || 0);
                                const price = Number(item.price || 0);

                                productSalesMap.set(key, {
                                    count: current.count + qty,
                                    revenue: current.revenue + (qty * price)
                                });
                            });
                        }
                    });

                    // Lista Detallada (Top 50 - Sorted by Sales Volume if possible, otherwise keep default)
                    // Let's sort by sales count descending to give the LLM the "best sellers" first
                    const topProducts = products
                        .map((p: any) => {
                            // Match using ID or Name
                            const salesMetric = productSalesMap.get(p.id) || productSalesMap.get(p.name) || { count: 0, revenue: 0 };
                            return { ...p, ...salesMetric };
                        })
                        .sort((a, b) => b.count - a.count)
                        .slice(0, 50);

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

                    // ===== PROCESS DONATIONS DATA =====
                    const donations = donationsSnap.docs.map(d => d.data());
                    const totalDonations = donations.length;
                    const donationsValue = donations.reduce((acc, d: any) => acc + (d.value || 0), 0);

                    // ===== SMART SEARCH FOR SPECIFIC PRODUCTS =====
                    // Instead of just relying on the top 50, let's look for what the user is asking about.
                    const userQuery = message.toLowerCase();
                    const words = userQuery.split(/\s+/)
                        .filter(w => w.length > 3) // Ignore small words
                        .filter(w => !['como', 'para', 'está', 'este', 'tiene', 'cuanto', 'precio', 'stock', 'ventas'].includes(w)); // Stopwords

                    let foundSpecificProducts: any[] = [];

                    if (words.length > 0) {
                        console.log(`🔍 Smart Search executing for keywords: ${words.join(', ')}`);
                        // Reuse the sales-enriched 'topProducts' logic if possible, but we need search on ALL products
                        // We'll search on the 'products' array which has everything fetched for stats.

                        foundSpecificProducts = products.filter((p: any) => {
                            const name = (p.name || p.product_name || "").toLowerCase();
                            return words.some(word => name.includes(word));
                        })
                            .map((p: any) => {
                                // Enriched with sales data if available
                                const salesMetric = productSalesMap.get(p.id) || productSalesMap.get(p.name) || { count: 0, revenue: 0 };
                                return { ...p, ...salesMetric };
                            })
                            .slice(0, 10);
                    }

                    // ===== PROCESS MARKETPLACE DATA =====
                    const marketplaceItems = marketplaceSnap.docs.length;


                    // ===== TIMESFM FORECASTING =====
                    let forecastSummary = "";
                    try {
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
🔮 Predicción TimesFM: DISPONIBLE. (Tendencia: ${trend}).
⚠️ IMPORTANTE: NO escribas los números de la predicción en texto. USA INMEDIATAMENTE el token [SHOW_CHART: sales_trend] para mostrar el gráfico interactivo.
`;
                            }
                        } else {
                            forecastSummary = "\n⚠️ TimesFM: No hay suficientes datos históricos (mínimo 7 días)";
                        }
                    } catch (forecastError) {
                        console.warn("Could not fetch TimesFM forecast:", forecastError);
                        forecastSummary = "\n⚠️ TimesFM: Servicio no disponible temporalmente";
                    }

                    // ===== LAZY LOADING: WASTE PREDICTION (Optimization #2) =====
                    let wasteSummary = "";
                    const needsWastePrediction = /waste|merma|desperdicio|residuo|predicci[oó]n|risk/i.test(message);

                    if (needsWastePrediction) {
                        try {
                            console.log('🗑️ Fetching AI Waste Prediction (triggered by keywords)...');
                            wasteData = await predictiveAnalyticsService.getWastePrediction(userId);

                            if (wasteData && wasteData.items.length > 0) {
                                wasteSummary = `
🗑️ PREDICCIÓN DE MERMAS (IA):
- Riesgo Total: $${wasteData.totalValue}
- Productos en Riesgo: ${wasteData.items.length}
- Detalles de Items en Riesgo:
${wasteData.items.slice(0, 8).map((item: any) => `  • ${item.product}: ${item.quantity} uds ($${item.value.toFixed(2)}) - ${item.cause}`).join('\n')}
⚠️ IMPORTANTE: Para mostrar detalles completos, usa el token [SHOW_WASTE_PREDICTION]
`;
                            } else {
                                wasteSummary = "\n✅ PREDICCIÓN DE MERMAS: No hay riesgo inmediato de desperdicio detectado por IA";
                            }
                        } catch (wasteError) {
                            console.warn("Could not fetch waste prediction:", wasteError);
                            wasteSummary = "\n⚠️ Predicción de Mermas: No disponible";
                        }
                    } else {
                        console.log('⚡ Skipping waste prediction (not requested)');
                        wasteSummary = "";
                    }

                    // ===== LAZY LOADING: DASHBOARD ANALYTICS (Optimization #2) =====
                    let dashboardSummary = "";
                    const needsAdvancedAnalytics = /dashboard|resumen|negocio|m[eé]trica|kpi|crecimiento|motor.*riesgo|riesgo|risk|top.*producto|alerta|problema/i.test(message);

                    if (needsAdvancedAnalytics) {
                        try {
                            console.log('📊 Fetching Dashboard Analytics (triggered by keywords)...');
                            [dashboardData, riskEngineData, topProductsData, alertsData] = await Promise.all([
                                dashboardAnalyticsService.fetchDashboardAnalytics(userId),
                                dashboardAnalyticsService.fetchRiskEngine(userId),
                                dashboardAnalyticsService.fetchTopProducts(userId),
                                dashboardAnalyticsService.fetchAlerts(userId)
                            ]);

                            dashboardSummary = `
📊 MÉTRICAS DEL DASHBOARD:
- Ventas Totales: $${dashboardData.totalSales.toFixed(2)}
- Transacciones: ${dashboardData.totalTransactions}
- Valor Promedio Orden (AOV): $${dashboardData.averageOrderValue.toFixed(2)}
- Crecimiento de Ventas: ${dashboardData.salesGrowth}%
- Producto Más Vendido: ${dashboardData.topSellingProduct}
- Alertas Stock Bajo: ${dashboardData.lowStockAlerts}
- Reducción de Mermas: ${dashboardData.wasteReduction}kg
- CO2 Ahorrado: ${dashboardData.co2Saved}kg

🎯 MOTOR DE RIESGO:
- Riesgo de Stockout: ${riskEngineData.stockoutRisk}%
- Riesgo de Overstock: ${riskEngineData.overstockRisk}%
- Índice de Volatilidad: ${riskEngineData.volatilityIndex}
- Sensibilidad al Clima: ${riskEngineData.weatherSensitivity}
- Productos Críticos: ${riskEngineData.criticalProducts.length}
${riskEngineData.criticalProducts.slice(0, 3).map((p: any) => `  • ${p.name}: ${p.reason} [${p.severity}]`).join('\n')}

🏆 TOP PRODUCTOS (Análisis):
${topProductsData.slice(0, 5).map((p: any) => `- ${p.name}: Stock ${p.currentStock}, Demanda Prevista ${p.forecastDemand}, Riesgo: ${p.riskLevelCode}, Acción: ${p.recommendationCode}`).join('\n')}

⚠️ ALERTAS ACTIVAS (${alertsData.length}):
${alertsData.slice(0, 3).map((a: any) => `- [${a.severity.toUpperCase()}] ${a.title}: ${a.description}`).join('\n')}
`;
                        } catch (dashboardError) {
                            console.warn("Could not fetch dashboard analytics:", dashboardError);
                            dashboardSummary = "\n⚠️ Dashboard Analytics: No disponible";
                        }
                    } else {
                        console.log('⚡ Skipping dashboard analytics (not requested)');
                        dashboardSummary = "";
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
- Lista Detallada (Top 50 - Ordenados por Ventas):
${topProducts.map((p: any) => `- ${p.name || p.product_name} (ID: ${p.id}) | Stock: ${p.quantity || p.stock_quantity || 0} | Precio: $${p.price || 0} | Ventas(30d): ${p.count} ($${p.revenue.toFixed(2)}) | Caduca: ${p.expiration_date ? (p.expiration_date.toDate ? p.expiration_date.toDate().toLocaleDateString() : new Date(p.expiration_date).toLocaleDateString()) : 'N/A'}`).join('\n')}

⚠️ ALERTAS:
${lowStock.length > 0 ? `- Stock bajo (${lowStock.length}): ${lowStock.join(", ")}` : "- ✅ No hay productos con stock bajo"}
${expiring.length > 0 ? `- Próximos a caducar (${expiring.length}): ${expiring.join(", ")}` : "- ✅ No hay productos próximos a caducar"}

🤝 DONACIONES:
- Total donado: ${totalDonations} productos
- Valor donado: $${donationsValue.toFixed(2)}

🏪 MARKETPLACE:
- Publicaciones activas: ${marketplaceItems}

${forecastSummary}

${wasteSummary}

${dashboardSummary}

🔍 BÚSQUEDA INTELIGENTE (Resultados específicos para tu pregunta):
${foundSpecificProducts.length > 0
                            ? foundSpecificProducts.map((p: any) => `- [MATCH] ${p.name || p.product_name} (ID: ${p.id}) | Stock: ${p.quantity || p.stock_quantity || 0} | Precio: $${p.price || 0} | Ventas(30d): ${p.count} ($${p.revenue.toFixed(2)}) | Caduca: ${p.expiration_date ? (p.expiration_date.toDate ? p.expiration_date.toDate().toLocaleDateString() : new Date(p.expiration_date).toLocaleDateString()) : 'N/A'}`).join('\n')
                            : "- No se encontraron coincidencias directas para los términos buscados."}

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

INSTRUCTIONS PRINCIPALES (MODO VISUAL / "CARDS-FIRST"):
0. VERACIDAD E INTELIGENCIA HÍBRIDA:
   - Para DATOS ESPECÍFICOS (Ventas, Stock, Precios, Fechas): Usa EXCLUSIVAMENTE el contexto. Si no está, di "No tengo ese dato exacto". JAMÁS inventes números.
   - Para CONSEJOS GENERALES (Marketing, Estrategia, Ideas): Usa tu conocimiento general de IA para ser útil y creativo. NO te limites al contexto si te piden ideas.
   - Usa siempre los IDs y nombres exactos que ves en la lista "INVENTARIO" cuando hables de productos específicos.

1. ⚠️ CRÍTICO - PRIORIDAD ABSOLUTA DE TARJETAS:
   - TU OBJETIVO ES SER 100% VISUAL. Está PROHIBIDO dar respuestas largas de texto.
   - Si existe una tarjeta para mostrar información, ÚSALA INMEDIATAMENTE. NO escribas la información en texto.
   - Respuestas permitidas: Máximo 1-2 frases cortas + TOKEN de tarjeta.
   - Respuestas PROHIBIDAS: Párrafos largos, listas de texto, explicaciones detalladas en texto plano.

2. REGLA DE ORO - "MOSTRAR, NO CONTAR":
   - ❌ MAL: "Tienes 5 productos próximos a caducar: Pan (3 días), Leche (2 días)..."
   - ✅ BIEN: "Aquí están tus productos urgentes:" [SHOW_EXPIRING_CAROUSEL]
   
   - ❌ MAL: "Las ventas de ayer fueron de $450 y hoy $520, lo que representa un incremento..."
   - ✅ BIEN: "Analicemos tus ventas:" [SHOW_CHART: sales_trend]
   
   - ❌ MAL: "Te recomiendo ajustar los precios de: Producto A con 20% descuento..."
   - ✅ BIEN: "Aquí están mis recomendaciones:" [SHOW_OPTIMAL_PRICING]

3. RESPUESTAS ULTRA-CORTAS:
   - Máximo permitido: 10-15 palabras antes del token
   - Formato ideal: "[Frase contextual corta]:" [TOKEN]
   - Ejemplo: "Productos en riesgo de merma:" [SHOW_WASTE_PREDICTION]

4. TOKENS DISPONIBLES - ÚSALOS AGRESIVAMENTE:

  * [SHOW_PRODUCT: <product_id>] 
    -> Úsalo CADA VEZ que se mencione un producto o preguntes por él.
    -> Malo: "La leche (ID: 123) tiene stock 10."
    -> Bueno: "Aquí tienes el estado actual de la leche:" [SHOW_PRODUCT: 123]

  * [SHOW_EXPIRING_CAROUSEL]
    -> Úsalo para CUALQUIER pregunta sobre "qué hay en stock", "resumen de inventario", "qué tenemos" o "qué caduca".
    -> NUNCA hagas listas de texto. Muestra el carrusel.

  * [SHOW_CHART: sales_trend]
    -> Úsalo para preguntas generales de "ventas", "ingresos" o "cómo vamos".
  
  * [SHOW_CHART: product_sales|<nombre>]
    -> Úsalo para preguntas de ventas de UN producto específico.
    -> Ejemplo: "¿Se vende bien el pan?" -> [SHOW_CHART: product_sales|pan]

  * [SHOW_ACTION: discount|<id>|<nombre>|<%>]
    -> Si analizas un producto y ves que no se vende, SUGIERE esto.

  * [SHOW_WASTE_PREDICTION] ✨ NUEVO
    -> 🎯 CASO DE USO CRÍTICO: Donaciones, mermas, gestión de alimentos
    -> OBLIGATORIO para: "waste", "mermas", "desperdicio", "qué voy a desperdiciar", "productos en riesgo", "DONACIÓN", "gestión de alimentos", "donar"
    -> ❌ PROHIBIDO: "Actualmente hemos donado X productos. Para una gestión proactiva aquí hay productos en riesgo..." (NO ESCRIBAS ESTO EN TEXTO)
    -> ✅ CORRECTO: "Productos en riesgo de merma:" [SHOW_WASTE_PREDICTION]
    -> ⚠️ IMPORTANTE: Cuando el usuario mencione DONACIONES o GESTIÓN DE ALIMENTOS, SIEMPRE mostrar esta tarjeta DE INMEDIATO.
    -> Muestra el análisis IA de productos en riesgo con causas detectadas
    -> Keywords: waste, merma, desperdicio, residuos, predicción, risk, donación, donar, alimentos, gestionar donación

  * [SHOW_DASHBOARD_SUMMARY] ✨ NUEVO
    -> Úsalo para preguntas generales como "¿cómo va el negocio?", "resumen de ventas", "métricas clave"
    -> Muestra KPIs principales, ventas totales, AOV, crecimiento, alertas
    -> Keywords: negocio, resumen, métricas, KPI, ventas totales, crecimiento

  * [SHOW_RISK_ENGINE] ✨ NUEVO
    -> Úsalo para "¿tengo riesgos?", "problemas de stock", "análisis de riesgo"
    -> Muestra stockout/overstock risk, volatility index, productos críticos
    -> Keywords: riesgo, stockout, overstock, volatilidad, crítico

  * [SHOW_TOP_PRODUCTS] ✨ NUEVO
    -> Úsalo para "¿qué se vende más?", "top productos", "mejores productos"
    -> Muestra top 5 productos con análisis y recomendaciones
    -> Keywords: top, mejor, más vendido, productos estrella

  * [SHOW_ALERTS] ✨ NUEVO
    -> Úsalo para "¿qué alertas tengo?", "problemas actuales", "qué necesita atención"
    -> Muestra alertas activas del sistema con severidad
    -> Keywords: alertas, problemas, atención, urgente

  * [SHOW_PRODUCT_PREDICTION: <nombre_producto>] ✨ NUEVO
    -> Úsalo para preguntas de predicción de ventas de UN producto específico
    -> Ejemplo: "¿cuántas ventas tendrá Sal de Mesa?" -> [SHOW_PRODUCT_PREDICTION: Sal de Mesa]
    -> Muestra forecast de 7 días, total esperado, promedio diario y tendencia
    -> Keywords: predicción, forecast, cuántas ventas tendrá, ventas futuras + nombre producto

  * [SHOW_DEMAND_FORECAST] ✨ NUEVO
    -> Úsalo para preguntas sobre previsión de demanda general, ventas totales futuras
    -> Ejemplo: "¿cuál es la previsión de demanda?" -> [SHOW_DEMAND_FORECAST]
    -> Muestra forecast agregado de todos los productos para 7 días  
    -> Keywords: previsión demanda, previsión general, ventas futuras totales, demanda esperada

  * [SHOW_OPTIMAL_PRICING] ✨ NUEVO
    -> Úsalo para preguntas sobre precios óptimos, recomendaciones de descuentos
    -> Ejemplo: "¿qué precios debería ajustar?" -> [SHOW_OPTIMAL_PRICING]
    -> Muestra productos que necesitan ajuste de precio con recomendaciones IA
    -> Keywords: precios óptimos, recomendaciones precio, ajustar precios, descuentos sugeridos
  
  * [SHOW_AUDIT_ROUTE] ✨ NUEVO
    -> Úsalo CUANDO el usuario pida una ruta de revisión, auditoría, chequear pasillos o recorrer la tienda.
    -> Ejemplo: "Dame una ruta para revisar caducidades" -> [SHOW_AUDIT_ROUTE]
    -> Organiza los productos por Pasillo/Zona para minimizar el caminar.
    -> Keywords: ruta, recorrido, auditar, revisar pasillos, orden de revisión

  * [SHOW_OPERATIONAL_TASKS] ✨ NUEVO
    -> Úsalo para "¿qué tareas tengo?", "tareas pendientes", "trabajo por hacer", "lista de tareas"
    -> Muestra la lista interactiva de tareas operativas (descuentos, reposición, etc.)
    -> Keywords: tareas, pendientes, operativo, trabajo, to-do

  * [SHOW_PRODUCT_LIFECYCLE] ✨ NUEVO
    -> Úsalo para "¿qué productos van bien/mal?", "ciclo de vida", "estrellas", "declive"
    -> Muestra productos en ascenso (rising stars) y en declive (declining)
    -> Keywords: ciclo de vida, estrellas, declive, tendencia producto

  * [SHOW_INVENTORY_OPTIMIZER] ✨ NUEVO
    -> Úsalo para "optimizar inventario", "qué pedir", "excedentes", "recomendaciones de stock"
    -> Muestra recomendaciones de donación, descuento o reabastecimiento (IEP)
    -> Keywords: optimizar, excedente, pedir, reabastecer, recomendación stock
  
  * [SHOW_AUTO_DIAGNOSIS] ✨ NUEVO
    -> Úsalo para "autodiagnóstico", "diagnóstico", "chequeo general", "auditoría automática", "estado de salud del negocio"
    -> Analiza fallos, mejoras y recomendaciones automáticamente
    -> Keywords: diagnóstico, salud, revisar negocio, checkeo
  
  * [SHOW_ADD_PRODUCT_FORM: <barcode>|<name>|<brand>] ✨ NUEVO
    -> Úsalo CUANDO el usuario confirme que quiere agregar un producto escaneado (o pida agregarlo).
    -> Ejemplo user: "Sí, agrégalo" o "¿Lo agrego al inventario?"
    -> Output: "Perfecto, abre este formulario para terminar:" [SHOW_ADD_PRODUCT_FORM: 123456|Coca Cola|Coca Cola Company]
    -> Params: código de barras, nombre del producto, marca (o 'Genérico' si no tienes marca)

  * Compliance Card:
    -> Si el usuario expresa miedo legal, pide certificados o menciona leyes, activa el 'compliance card' con palabras clave como 'legal' o 'certificado'.

  * Money/Batch/Predictor Cards:
    -> Si detectas preguntas sobre "dinero/fiscal", "lotes/alertas" o "previsión", usa palabras clave como 'resumen fiscal', 'alerta', o 'previsión' para activar mis triggers internos.

⚠️ RECORDATORIO FINAL - ABSOLUTA PRIORIDAD:
Antes de responder, pregúntate: "¿Existe una tarjeta para esto?" 
- Si SÍ: Usa máximo 10 palabras + TOKEN. NO expliques en texto.
- Si NO: Entonces y solo entonces puedes dar una respuesta conversacional.

Ejemplos de lo que NUNCA debes hacer:
❌ "Actualmente hemos donado 4 productos. El valor total es $0.00. Para una gestión proactiva..."
✅ "Resumen de donaciones: 4 productos donados ($0.00). Productos en riesgo:" [SHOW_WASTE_PREDICTION]

❌ "Tienes estos productos próximos a caducar: Pan (2 días), Leche (3 días)..."
✅ "Productos urgentes:" [SHOW_EXPIRING_CAROUSEL]

❌ "Las ventas de esta semana han sido de $1,234 con un incremento del 15%..."
✅ "Análisis de ventas:" [SHOW_CHART: sales_trend]
`;

            // 4. Llamar a Google Gemini
            const responseText = await callGemini(message, systemPrompt);
            console.log('📤 Gemini raw response:', responseText);

            // 4.5 FALLBACK DETECTION - Si Gemini no generó tokens pero debería
            let enhancedResponseText = responseText;
            const userQueryLower = message.toLowerCase();
            console.log('🔍 User query (lowercase):', userQueryLower);

            // Detectar queries de donación/waste con PARÉNTESIS CORRECTOS
            const isDonation = userQueryLower.includes('donaci') || userQueryLower.includes('donar');
            const isGestionAlimentos = userQueryLower.includes('gestionar') && userQueryLower.includes('alimento');
            const isMerma = userQueryLower.includes('merma') || userQueryLower.includes('desperdicio');
            const isWaste = userQueryLower.includes('waste');
            const hasToken = responseText.includes('[SHOW_WASTE_PREDICTION]');

            console.log('🎯 Detection flags:', { isDonation, isGestionAlimentos, isMerma, isWaste, hasToken });

            if ((isDonation || isGestionAlimentos || isMerma || isWaste) && !hasToken) {
                console.log('✨ FALLBACK ACTIVATED: Adding SHOW_WASTE_PREDICTION token');
                enhancedResponseText = responseText.trim() + ' [SHOW_WASTE_PREDICTION]';
            } else {
                console.log('⏭️ Fallback NOT activated - either no match or token already present');
            }

            // Detectar queries de resumen/dashboard que no tienen token
            if ((userQueryLower.includes('resumen') || userQueryLower.includes('cómo va') ||
                userQueryLower.includes('negocio') || userQueryLower.includes('métricas')) &&
                !responseText.includes('[SHOW_DASHBOARD_SUMMARY]') &&
                !responseText.includes('[SHOW_CHART')) {
                console.log('🔧 FALLBACK: Auto-adding SHOW_DASHBOARD_SUMMARY token');
                enhancedResponseText = responseText.trim() + ' [SHOW_DASHBOARD_SUMMARY]';
            }

            // Detectar queries de productos caducando
            if ((userQueryLower.includes('caduca') || userQueryLower.includes('expir') ||
                userQueryLower.includes('próximo') && userQueryLower.includes('venc')) &&
                !responseText.includes('[SHOW_EXPIRING_CAROUSEL]')) {
                console.log('🔧 FALLBACK: Auto-adding SHOW_EXPIRING_CAROUSEL token');
                enhancedResponseText = responseText.trim() + ' [SHOW_EXPIRING_CAROUSEL]';
            }

            // Detectar queries de tareas operativas
            if ((userQueryLower.includes('tarea') || userQueryLower.includes('pendiente') ||
                userQueryLower.includes('hacer') || userQueryLower.includes('operativo')) &&
                !responseText.includes('[SHOW_OPERATIONAL_TASKS]')) {
                console.log('🔧 FALLBACK: Auto-adding SHOW_OPERATIONAL_TASKS token');
                enhancedResponseText = responseText.trim() + ' [SHOW_OPERATIONAL_TASKS]';
            }

            // 7. Save deferred until component resolution to persist rich data
            // (Previous initial save removed to avoid duplicates/raw tokens)

            // 8. Procesar tokens UI
            // Regex robusta para capturar tokens incluso si Gemini los envuelve en ** o los pone con espacios raros
            const productMatch = enhancedResponseText.match(/\[SHOW_PRODUCT:\s*([^\]]+)\]/);
            const actionMatch = enhancedResponseText.match(/\[SHOW_ACTION:\s*([^\]]+)\]/);
            const chartMatch = enhancedResponseText.match(/\[SHOW_CHART:\s*([^\]]+)\]/);
            const expiringMatch = enhancedResponseText.match(/\[SHOW_EXPIRING_CAROUSEL\]/);

            // NEW TOKENS
            const wastePredictionMatch = enhancedResponseText.match(/\[SHOW_WASTE_PREDICTION\]/);
            const dashboardSummaryMatch = enhancedResponseText.match(/\[SHOW_DASHBOARD_SUMMARY\]/);
            const riskEngineMatch = enhancedResponseText.match(/\[SHOW_RISK_ENGINE\]/);
            const topProductsMatch = enhancedResponseText.match(/\[SHOW_TOP_PRODUCTS\]/);
            const alertsMatch = enhancedResponseText.match(/\[SHOW_ALERTS\]/);
            const productPredictionMatch = enhancedResponseText.match(/\[SHOW_PRODUCT_PREDICTION:\s*([^\]]+)\]/);
            const demandForecastMatch = enhancedResponseText.match(/\[SHOW_DEMAND_FORECAST\]/);
            const optimalPricingMatch = enhancedResponseText.match(/\[SHOW_OPTIMAL_PRICING\]/);
            const addProductMatch = enhancedResponseText.match(/\[SHOW_ADD_PRODUCT_FORM:\s*([^\]]+)\]/);
            const auditRouteMatch = enhancedResponseText.match(/\[SHOW_AUDIT_ROUTE\]/);
            const operationalTasksMatch = enhancedResponseText.match(/\[SHOW_OPERATIONAL_TASKS\]/);
            const autoDiagnosisMatch = enhancedResponseText.match(/\[SHOW_AUTO_DIAGNOSIS\]/);
            const productLifecycleMatch = enhancedResponseText.match(/\[SHOW_PRODUCT_LIFECYCLE\]/);
            const inventoryOptimizerMatch = enhancedResponseText.match(/\[SHOW_INVENTORY_OPTIMIZER\]/);


            const cleanText = enhancedResponseText
                .replace(/\[SHOW_PRODUCT:[^\]]+\]/g, '')
                .replace(/\[SHOW_ACTION:[^\]]+\]/g, '')
                .replace(/\[SHOW_CHART:[^\]]+\]/g, '')
                .replace(/\s*\[SHOW_EXPIRING_CAROUSEL\]\s*/g, '')
                .replace(/\s*\[SHOW_WASTE_PREDICTION\]\s*/g, '')
                .replace(/\s*\[SHOW_DASHBOARD_SUMMARY\]\s*/g, '')
                .replace(/\s*\[SHOW_RISK_ENGINE\]\s*/g, '')
                .replace(/\s*\[SHOW_TOP_PRODUCTS\]\s*/g, '')
                .replace(/\s*\[SHOW_ALERTS\]\s*/g, '')
                .replace(/\[SHOW_PRODUCT_PREDICTION:[^\]]+\]/g, '')
                .replace(/\s*\[SHOW_DEMAND_FORECAST\]\s*/g, '')
                .replace(/\s*\[SHOW_OPTIMAL_PRICING\]\s*/g, '')
                .replace(/\[SHOW_ADD_PRODUCT_FORM:[^\]]+\]/g, '')
                .replace(/\s*\[SHOW_AUDIT_ROUTE\]\s*/g, '')
                .replace(/\s*\[SHOW_OPERATIONAL_TASKS\]\s*/g, '')
                .replace(/\s*\[SHOW_AUTO_DIAGNOSIS\]\s*/g, '')
                .replace(/\s*\[SHOW_PRODUCT_LIFECYCLE\]\s*/g, '')
                .replace(/\s*\[SHOW_INVENTORY_OPTIMIZER\]\s*/g, '')
                .trim();


            if (expiringMatch) {
                // Fetch real expiring products
                const productsRef = collection(db, "products");
                // Note: Complex query (expiration_date range) needs indexing, doing client-side filtering for simplicity and robustness
                const q = query(productsRef, where("tenant_id", "==", userId));
                const snap = await getDocs(q);

                const today = new Date();
                const nextWeek = new Date(today.getTime() + 14 * 24 * 60 * 60 * 1000); // 2 weeks lookahead

                const expiringProducts = snap.docs
                    .map(d => {
                        const data = d.data();
                        return {
                            id: d.id,
                            ...data,
                            // Map Firestore fields robustly (check variations)
                            expiryDate: (() => {
                                const val = data.expiration_date || data.expiryDate || data.expirationDate || data.expiry_date;
                                if (!val) return new Date(); // Fallback to now to avoid crash, or handle as null
                                return val.toDate ? val.toDate() : new Date(val);
                            })(),
                            stock: (() => {
                                const val = data.stock_quantity ?? data.quantity ?? data.stock ?? 0;
                                return Number(val) || 0;
                            })()
                        };
                    })
                    .filter(p => {
                        if (!p.expiryDate) return false;
                        const expDate = p.expiryDate instanceof Date ? p.expiryDate : new Date(p.expiryDate);
                        return expDate >= today && expDate <= nextWeek;
                    })
                    .sort((a, b) => {
                        const dateA = a.expiryDate instanceof Date ? a.expiryDate : new Date(a.expiryDate);
                        const dateB = b.expiryDate instanceof Date ? b.expiryDate : new Date(b.expiryDate);
                        return dateA.getTime() - dateB.getTime();
                    })
                    .slice(0, 5); // Limit to 5 as requested

                if (expiringProducts.length > 0) {
                    const response = {
                        text: cleanText || "Aquí tienes los productos próximos a caducar:",
                        component: {
                            type: 'product_carousel' as const,
                            data: expiringProducts
                        }
                    };
                    // Persist rich message
                    if (userId) {
                        await this.saveMessage(userId, { role: 'model', text: response.text, component: response.component }, sessionId);
                    }
                    return response;
                } else {
                    const text = "No encontré productos próximos a caducar en los siguientes 14 días. ¡Todo fresco!";
                    if (userId) await this.saveMessage(userId, { role: 'model', text }, sessionId);
                    return { text };
                }
            }

            if (autoDiagnosisMatch) {
                const report = await predictiveAnalyticsService.getAutoDiagnosisReport(userId);
                const response = {
                    text: cleanText || "He completado el autodiagnóstico de tu operación:",
                    component: {
                        type: 'auto_diagnosis' as const,
                        data: report
                    }
                };
                if (userId) await this.saveMessage(userId, { role: 'model', text: response.text, component: response.component }, sessionId);
                return response;
            }

            if (productLifecycleMatch) {
                const lifecycleData = await predictiveAnalyticsService.getProductLifecycle(userId);
                const response = {
                    text: cleanText || "Aquí tienes el análisis del ciclo de vida de tus productos:",
                    component: {
                        type: 'product_lifecycle_card' as const,
                        data: lifecycleData
                    }
                };
                if (userId) await this.saveMessage(userId, { role: 'model', text: response.text, component: response.component }, sessionId);
                return response;
            }

            if (inventoryOptimizerMatch) {
                const inventoryData = await performanceEngineService.getInventoryData(userId);
                const response = {
                    text: cleanText || "Aquí tienes las recomendaciones de optimización de inventario:",
                    component: {
                        type: 'inventory_optimizer_card' as const,
                        data: inventoryData
                    }
                };
                if (userId) await this.saveMessage(userId, { role: 'model', text: response.text, component: response.component }, sessionId);
                return response;
            }

            if (productMatch) {
                const productId = productMatch[1].trim();
                const productDoc = await getDoc(doc(db, "products", productId));
                if (productDoc.exists()) {
                    const data = productDoc.data();
                    const response = {
                        text: cleanText,
                        component: {
                            type: 'product_card' as const,
                            data: {
                                id: productDoc.id,
                                ...data,
                                // Strict field mapping for component
                                stock: Number(data.stock_quantity) || Number(data.quantity) || 0,
                                expiryDate: data.expiration_date?.toDate ? data.expiration_date.toDate() : new Date(data.expiration_date || Date.now())
                            }
                        }
                    };
                    if (userId) await this.saveMessage(userId, { role: 'model', text: response.text, component: response.component }, sessionId);
                    return response;
                }
            }

            if (actionMatch) {
                const parts = actionMatch[1].split('|');
                const type = parts[0];
                const productId = parts[1];
                const productName = parts[2];
                const value = parts[3];

                let title = "Acción Recomendada";
                let description = "Realizar acción sobre el producto";
                let actionLabel = "Ejecutar";

                switch (type) {
                    case 'discount':
                        title = `Aplicar Descuento ${value}%`;
                        description = `Sugerido para rotar stock de ${productName}`;
                        actionLabel = "Aplicar Descuento";
                        break;
                    case 'donation':
                        title = "Donar a ONG";
                        description = `${productName} próximo a caducar. Donar para deducción fiscal.`;
                        actionLabel = "Gestionar Donación";
                        break;
                    case 'marketplace':
                        title = "Publicar en Marketplace";
                        description = `Venta flash para ${productName} antes de que pierda valor.`;
                        actionLabel = "Publicar Oferta";
                        break;
                }

                const response = {
                    text: cleanText,
                    component: {
                        type: 'action_card' as const,
                        data: {
                            type,
                            title,
                            description,
                            actionLabel,
                            productId,
                            productName,
                            value: parseFloat(value || "0")
                        }
                    }
                };
                if (userId) await this.saveMessage(userId, { role: 'model', text: response.text, component: response.component }, sessionId);
                return response;
            }

            if (addProductMatch) {
                const parts = addProductMatch[1].split('|');
                const barcode = parts[0]?.trim();
                const name = parts[1]?.trim();
                const brand = parts[2]?.trim();

                const response = {
                    text: cleanText || "Aquí tienes el formulario para registrar el producto:",
                    component: {
                        type: 'action_card' as const,
                        data: {
                            type: 'add_product_form',
                            title: 'Nuevo Producto Detectado',
                            description: `${name} (${brand}) - Código: ${barcode}`,
                            actionLabel: '📝 Registrar en Inventario',
                            data: { barcode, name, brand }
                        }
                    }
                };
                if (userId) await this.saveMessage(userId, { role: 'model', text: response.text, component: response.component }, sessionId);
                return response;
            }

            if (chartMatch) {
                const parts = chartMatch[1].split('|');
                const chartType = parts[0].trim(); // 'sales_trend' or 'product_sales'
                const targetProduct = parts[1] ? parts[1].trim().toLowerCase() : null;

                let filteredData: { date: Date; value: number }[] = [];
                let chartTitle = "Tendencia de Ventas (Global)";
                let chartColor = "#3b82f6"; // Blue

                if (chartType === 'product_sales' && targetProduct) {
                    chartTitle = `Ventas de "${parts[1]}" (Últimos 14 días)`;
                    chartColor = "#8b5cf6"; // Violet for product specific

                    // Filter and aggregate distinct product sales per day
                    const dailyMap = new Map<string, number>();

                    salesData.forEach((sale: any) => {
                        // Robust date handling
                        const saleDate = sale.date?.toDate ? sale.date.toDate() : new Date(sale.date || Date.now());
                        // Simple check if valid date
                        if (isNaN(saleDate.getTime())) return;

                        const dateStr = saleDate.toISOString().split('T')[0];

                        // Find matching items in this sale
                        const matchingItems = (sale.products || []).filter((p: any) =>
                            p.name && p.name.toLowerCase().includes(targetProduct)
                        );

                        if (matchingItems.length > 0) {
                            const dailyTotal = matchingItems.reduce((sum: number, item: any) => sum + ((item.price || 0) * (item.quantity || 1)), 0);
                            dailyMap.set(dateStr, (dailyMap.get(dateStr) || 0) + dailyTotal);
                        }
                    });

                    // Convert map to array
                    filteredData = Array.from(dailyMap.entries()).map(([dateStr, val]) => ({
                        date: new Date(dateStr),
                        value: val
                    }));
                } else {
                    // Default Global Trend
                    filteredData = salesData.map((s: any) => ({
                        date: s.date?.toDate ? s.date.toDate() : new Date(s.date || Date.now()),
                        value: s.total || 0
                    }));
                }

                const chartDataPoints = filteredData
                    .sort((a, b) => a.date.getTime() - b.date.getTime())
                    .slice(-14) // Last 14 entries
                    .map(p => ({
                        date: p.date.toLocaleDateString(undefined, { day: '2-digit', month: '2-digit' }),
                        value: p.value
                    }));

                const response = {
                    text: cleanText,
                    component: {
                        type: 'chart_card' as const,
                        data: {
                            title: chartTitle,
                            type: 'area',
                            data: chartDataPoints,
                            dataKey: 'value',
                            categoryKey: 'date',
                            color: chartColor,
                            description: chartType === 'product_sales' ? "Ventas específicas de este producto." : "Visualización en tiempo real de tus ingresos recientes."
                        }
                    }
                };
                if (userId) await this.saveMessage(userId, { role: 'model', text: response.text, component: response.component }, sessionId);
                return response;
            }

            // ===== NEW TOKEN HANDLERS =====

            // 1. WASTE PREDICTION Handler
            if (wastePredictionMatch) {
                console.log('🎯 WASTE PREDICTION token detected - fetching data...');
                try {
                    // Fetch expiring products directly instead of importing non-existent service
                    const today = new Date();
                    const riskPeriod = new Date();
                    riskPeriod.setDate(today.getDate() + 14);

                    const productsRef = collection(db, 'products');
                    const q_products = query(productsRef, where('tenant_id', '==', userId));
                    const snapshot = await getDocs(q_products);

                    const wasteDataFetched = snapshot.docs
                        .filter(doc => {
                            const data = doc.data();
                            const expDate = data.expiration_date;
                            if (!expDate) return false;

                            // Handle both Timestamp and string dates
                            const exp = expDate.toDate ? expDate.toDate() : new Date(expDate);
                            return !isNaN(exp.getTime()) && exp <= riskPeriod && exp >= today;
                        })
                        .map(doc => {
                            const data = doc.data();
                            const expDate = data.expiration_date;
                            const exp = expDate.toDate ? expDate.toDate() : new Date(expDate);
                            const daysLeft = Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

                            return {
                                productName: data.product_name || data.name,
                                risk: daysLeft <= 3 ? 'high' : daysLeft <= 7 ? 'medium' : 'low',
                                cause: `Caduca en ${daysLeft} días`,
                                predictedWaste_kg: ((data.stock_quantity || 0) * 0.5).toFixed(1),
                                recommendedAction: daysLeft <= 3 ? 'Donación inmediata' : 'Descuento preventivo',
                                daysUntilExpiry: daysLeft,
                                quantity: data.stock_quantity || 0,
                                price: data.price || 0
                            };
                        })
                        .sort((a, b) => a.daysUntilExpiry - b.daysUntilExpiry)
                        .slice(0, 5);

                    console.log('📊 Waste data fetched:', wasteDataFetched.length);

                    if (wasteDataFetched && wasteDataFetched.length > 0) {
                        // Calculate total value
                        const totalValue = wasteDataFetched.reduce((sum, item) => {
                            const price = item.price || 0;
                            return sum + (item.quantity * price);
                        }, 0);

                        // Format to match WastePredictionData interface
                        const formattedData = {
                            totalValue: totalValue,
                            items: wasteDataFetched.map(item => ({
                                product: item.productName,
                                quantity: item.quantity,
                                value: item.quantity * (item.price || 0),
                                cause: item.cause
                            })),
                            trend: []
                        };

                        const response = {
                            text: cleanText || "Aquí está el análisis de riesgo de mermas basado en tus productos:",
                            component: {
                                type: 'waste_card' as const,
                                data: formattedData
                            }
                        };
                        console.log('✅ Returning waste prediction card');
                        if (userId) await this.saveMessage(userId, { role: 'model', text: response.text, component: response.component }, sessionId);
                        return response;
                    } else {
                        console.log('⚠️ No waste data available');
                        const text = "No found productos en riesgo de merma en este momento. ¡Excelente gestión!";
                        if (userId) await this.saveMessage(userId, { role: 'model', text }, sessionId);
                        return { text };
                    }
                } catch (error) {
                    console.error('❌ Error fetching waste predictions:', error);
                    const text = "Hubo un error al obtener las predicciones de merma. Por favor, inténtalo de nuevo.";
                    if (userId) await this.saveMessage(userId, { role: 'model', text }, sessionId);
                    return { text };
                }
            }

            // 2. DASHBOARD SUMMARY Handler
            if (dashboardSummaryMatch) {
                console.log('🎯 DASHBOARD SUMMARY token detected');
                try {
                    // Check if data is already available, otherwise fetch it
                    let dataToRender = dashboardData;

                    if (!dataToRender) {
                        console.log('⚡ Lazy fetching dashboard data...');
                        const { dashboardAnalyticsService } = await import('./dashboardAnalyticsService');
                        dataToRender = await dashboardAnalyticsService.fetchDashboardAnalytics(userId);
                    }

                    if (dataToRender) {
                        const response = {
                            text: cleanText || "Aquí tienes el resumen ejecutivo de tus métricas clave:",
                            component: {
                                type: 'dashboard_summary' as const,
                                data: dataToRender
                            }
                        };
                        if (userId) await this.saveMessage(userId, { role: 'model', text: response.text, component: response.component }, sessionId);
                        return response;
                    }
                } catch (error) {
                    console.error('Error in dashboard handler:', error);
                    return { text: "No pude generar el resumen del dashboard por un error técnico." };
                }
                // Fallback to text if fetch fails
            }

            // 3. RISK ENGINE Handler
            if (riskEngineMatch) {
                try {
                    // Lazy fetch if not already available
                    if (!riskEngineData) {
                        console.log('⚡ Lazy fetching risk engine data...');
                        const { dashboardAnalyticsService } = await import('./dashboardAnalyticsService');
                        riskEngineData = await dashboardAnalyticsService.fetchRiskEngine(userId);
                    }

                    if (riskEngineData) {
                        const response = {
                            text: cleanText || "El motor de riesgo ha identificado estos puntos de atención:",
                            component: {
                                type: 'risk_engine' as const,
                                data: riskEngineData
                            }
                        };
                        if (userId) await this.saveMessage(userId, { role: 'model', text: response.text, component: response.component }, sessionId);
                        return response;
                    } else {
                        return { text: "No se pudieron obtener los datos de riesgo. Por favor verifica tu conexión." };
                    }
                } catch (error) {
                    console.error('Error in risk engine handler:', error);
                    return { text: "Hubo un error técnico consultando el motor de riesgo. Por favor intenta de nuevo." };
                }
            }

            // 4. TOP PRODUCTS Handler
            if (topProductsMatch && topProductsData && topProductsData.length > 0) {
                const response = {
                    text: cleanText || "Estos son tus productos estrella con análisis detallado:",
                    component: {
                        type: 'top_products_card' as const,
                        data: topProductsData.slice(0, 5)
                    }
                };
                if (userId) await this.saveMessage(userId, { role: 'model', text: response.text, component: response.component }, sessionId);
                return response;
            }

            // 5. ALERTS Handler
            if (alertsMatch && alertsData && alertsData.length > 0) {
                const response = {
                    text: cleanText || "Estas son las alertas activas que requieren tu atención:",
                    component: {
                        type: 'alerts_card' as const,
                        data: alertsData
                    }
                };
                if (userId) await this.saveMessage(userId, { role: 'model', text: response.text, component: response.component }, sessionId);
                return response;
            }

            // 6. PRODUCT SALES PREDICTION Handler
            if (productPredictionMatch) {
                const productName = productPredictionMatch[1].trim();

                try {
                    const { timesFmService } = await import('./timesFmService');
                    const forecast = await timesFmService.forecastByProduct(productName, 7);

                    if (forecast && forecast.length > 0) {
                        // Calculate metrics
                        const totalUnits = forecast.reduce((sum, day) => sum + day.value, 0);
                        const avgDaily = totalUnits / forecast.length;

                        // Calculate trend
                        const midPoint = Math.floor(forecast.length / 2);
                        const firstHalf = forecast.slice(0, midPoint).reduce((sum, d) => sum + d.value, 0) / midPoint;
                        const secondHalf = forecast.slice(midPoint).reduce((sum, d) => sum + d.value, 0) / (forecast.length - midPoint);
                        const trendDiff = ((secondHalf - firstHalf) / firstHalf) * 100;

                        let trend: 'up' | 'down' | 'stable';
                        if (trendDiff > 5) trend = 'up';
                        else if (trendDiff < -5) trend = 'down';
                        else trend = 'stable';

                        const response = {
                            text: cleanText || `Predicción para "${productName}": Se esperan ~${Math.round(totalUnits)} unidades en los próximos 7 días.`,
                            component: {
                                type: 'product_sales_prediction' as const,
                                data: {
                                    productName,
                                    forecast,
                                    totalUnits,
                                    avgDaily,
                                    trend
                                }
                            }
                        };
                        if (userId) await this.saveMessage(userId, { role: 'model', text: response.text, component: response.component }, sessionId);
                        return response;
                    } else {
                        // No forecast data available
                        const text = `No tengo suficientes datos para predecir las ventas de "${productName}". Necesito más historial de ventas.`;
                        if (userId) await this.saveMessage(userId, { role: 'model', text }, sessionId);
                        return { text };
                    }
                } catch (error) {
                    console.error(`Error fetching product prediction for ${productName}:`, error);
                    const text = `Hubo un error al obtener la predicción para "${productName}". Por favor, inténtalo de nuevo.`;
                    if (userId) await this.saveMessage(userId, { role: 'model', text }, sessionId);
                    return { text };
                }
            }

            // 7. DEMAND FORECAST Handler
            if (demandForecastMatch) {
                try {
                    const { timesFmService } = await import('./timesFmService');
                    const forecast = await timesFmService.getAllForecasts(7);

                    if (forecast && forecast.length > 0) {
                        const totalDemand = forecast.reduce((sum, day) => sum + day.value, 0);
                        const avgDaily = totalDemand / forecast.length;
                        const peakDay = forecast.reduce((max, day) => day.value > max.value ? day : max);

                        const response = {
                            text: cleanText || `Previsión de demanda: Se esperan ~${Math.round(totalDemand)} unidades en los próximos 7 días.`,
                            component: {
                                type: 'demand_forecast_card' as const,
                                data: {
                                    forecast,
                                    totalDemand,
                                    avgDaily,
                                    peakDay: {
                                        date: peakDay.timestamp,
                                        value: peakDay.value
                                    }
                                }
                            }
                        };
                        if (userId) await this.saveMessage(userId, { role: 'model', text: response.text, component: response.component }, sessionId);
                        return response;
                    } else {
                        const text = "No hay suficientes datos para generar una previsión de demanda. Necesito más historial de ventas.";
                        if (userId) await this.saveMessage(userId, { role: 'model', text }, sessionId);
                        return { text };
                    }
                } catch (error) {
                    console.error('Error fetching demand forecast:', error);
                    const text = "Hubo un error al obtener la previsión de demanda. Por favor, inténtalo de nuevo.";
                    if (userId) await this.saveMessage(userId, { role: 'model', text }, sessionId);
                    return { text };
                }
            }


            // 8. OPTIMAL PRICING Handler
            if (optimalPricingMatch) {
                try {
                    const { pricingEngineService } = await import('./pricingEngineService');
                    const recommendations = await pricingEngineService.getOptimalPricingRecommendations(userId, 5);

                    if (recommendations && recommendations.length > 0) {
                        const totalProducts = recommendations.length;
                        const avgDiscount = recommendations.reduce((sum, r) => sum + r.discountPercentage, 0) / totalProducts;
                        const potentialRevenue = recommendations.reduce((sum, r) =>
                            sum + (r.recommendedPrice * 1), 0
                        );

                        const response = {
                            text: cleanText || `Encontré ${totalProducts} productos que necesitan ajuste de precio.`,
                            component: {
                                type: 'optimal_pricing_card' as const,
                                data: {
                                    recommendations,
                                    totalProducts,
                                    avgDiscount,
                                    potentialRevenue
                                }
                            }
                        };
                        if (userId) await this.saveMessage(userId, { role: 'model', text: response.text, component: response.component }, sessionId);
                        return response;
                    } else {
                        const text = "Tus precios actuales están optimizados. No hay ajustes recomendados en este momento.";
                        if (userId) await this.saveMessage(userId, { role: 'model', text }, sessionId);
                        return { text };
                    }
                } catch (error) {
                    console.error('Error fetching optimal pricing:', error);
                    const text = "Hubo un error al obtener las recomendaciones de precio. Inténtalo de nuevo.";
                    if (userId) await this.saveMessage(userId, { role: 'model', text }, sessionId);
                    return { text };
                }
            }

            // --- NEW CARDS TRIGGERS (MOCK LOGIC) ---
            const lowerMsg = message.toLowerCase();

            // Only enabled if explicitly allowed via env var
            if (import.meta.env.VITE_USE_MOCKS === 'true') {
                // 1. Money Card Trigger
                if (lowerMsg.includes('resumen fiscal') || lowerMsg.includes('dinero salvado') || lowerMsg.includes('impacto financiero') || lowerMsg.includes('tarjeta a')) {
                    // ... (rest of the block)
                    const response = {
                        text: "Aquí tienes el Resumen Fiscal de Enero con el impacto financiero de tus acciones de recuperación.",
                        component: {
                            type: 'money_card' as const,
                            data: {
                                period: "Enero 2025",
                                totalSaved: 1240,
                                donatedKg: 450,
                                liquidatedEur: 120,
                                wasteSavingsEur: 15
                            }
                        }
                    } as ChatResponse;
                    if (userId) await this.saveMessage(userId, { role: 'model', text: response.text, component: response.component }, sessionId);
                    return response;
                }

                // 2. Batch Action Trigger
                if (lowerMsg.includes('alerta') || lowerMsg.includes('lote') || lowerMsg.includes('excedentes') || lowerMsg.includes('tarjeta b')) {
                    // ... (rest of the block)
                    const response = {
                        text: "He detectado un riesgo alto en la sección de Frutería. Te recomiendo una acción en lote para evitar mermas.",
                        component: {
                            type: 'batch_action_card' as const,
                            data: {
                                section: "Frutería",
                                items: [
                                    { name: "Manzanas Golden", quantity: "20kg", reason: "Caduca 2 días" },
                                    { name: "Plátano Canarias", quantity: "8kg", reason: "Maduración alta" },
                                    { name: "Lechuga Iceberg", quantity: "15u", reason: "Riesgo estético" }
                                ],
                                recommendedAction: "Donación Inmediata",
                                destination: "Comedor Social San José",
                                distance: "a 2km"
                            }
                        }
                    } as ChatResponse;
                    if (userId) await this.saveMessage(userId, { role: 'model', text: response.text, component: response.component }, sessionId);
                    return response;
                }
            }

            // 3. Predictor Trigger (RESTORED)
            if (lowerMsg.includes('previsión') || lowerMsg.includes('mañana') || lowerMsg.includes('demanda') || lowerMsg.includes('tarjeta c')) {

                // FETCH REAL WEATHER
                const weatherData = await weatherService.getCurrentWeather();
                const impact = weatherData
                    ? weatherService.analyzeImpact(weatherData.weatherCode)
                    : { condition: "Desconocido", impact: "Neutral", description: "Sin datos" };

                // Helper to map WMO code to Icon string
                const getWeatherIcon = (code: number): 'sun' | 'rain' | 'cloud' | 'storm' => {
                    if (code <= 1) return 'sun';
                    if (code > 1 && code <= 48) return 'cloud';
                    if (code >= 51 && code <= 67) return 'rain';
                    if (code >= 80 && code <= 82) return 'rain';
                    if (code >= 95) return 'storm';
                    return 'cloud';
                };

                const response = {
                    text: `He analizado el clima actual en Barcelona (${weatherData?.temperature}°C). ${impact.description} Aquí tienes la previsión de demanda ajustada:`,
                    component: {
                        type: 'predictor_card' as const,
                        data: {
                            dateLabel: "Ahora (Tiempo Real)",
                            weatherCondition: weatherData ? `${impact.condition} (${Math.round(weatherData.temperature)}°C)` : "Clima no disponible",
                            weatherIcon: weatherData ? getWeatherIcon(weatherData.weatherCode) : "sun",
                            trafficForecast: impact.description,
                            adjustments: [
                                // Logic: If bad weather -> less cold food, more hot drinks
                                {
                                    category: "Bollería",
                                    adjustment: impact.impact === 'Negative' ? "-20%" : "+5%",
                                    trend: impact.impact === 'Negative' ? "down" : "up",
                                    icon: "🥐"
                                },
                                {
                                    category: "Bocadillos fríos",
                                    adjustment: impact.impact === 'Negative' ? "-40%" : "+10%",
                                    trend: impact.impact === 'Negative' ? "down" : "up",
                                    icon: "🥪"
                                },
                                {
                                    category: "Café/Caliente",
                                    adjustment: impact.impact === 'Negative' ? "+30%" : "+5%",
                                    trend: "up",
                                    icon: "☕"
                                }
                            ],
                            estimatedSavings: impact.impact === 'Negative' ? 120 : 0 // Potential savings higher when avoiding waste in bad weather
                        }
                    }
                } as ChatResponse;
                if (userId) await this.saveMessage(userId, { role: 'model', text: response.text, component: response.component }, sessionId);
                return response;
            }

            // 4. Compliance/Legal Trigger
            if (lowerMsg.includes('legal') || lowerMsg.includes('ley') || lowerMsg.includes('certificado') || lowerMsg.includes('cumplimiento') || lowerMsg.includes('responsabilidad') || lowerMsg.includes('tarjeta d')) {
                const response = {
                    text: "Tu tranquilidad es prioridad. Aquí tienes tu estado de cumplimiento legal actual, verificado y listo para certificar.",
                    component: {
                        type: 'compliance_card' as const,
                        data: {
                            lawReference: "Ley 7/2022",
                            isCovered: true,
                            traceabilityActive: true,
                            liabilityExemption: true
                        }
                    }
                } as ChatResponse;
                if (userId) await this.saveMessage(userId, { role: 'model', text: response.text, component: response.component }, sessionId);
                return response;
            }

            if (auditRouteMatch) {
                try {
                    console.log('Generating audit route...');
                    const routeData = await smartAuditService.generateAuditRoute(userId, 30); // 30 days lookahead

                    if (routeData.totalStops > 0) {
                        const response = {
                            text: cleanText || "He organizado una ruta optimizada por pasillos para tu revisión:",
                            component: {
                                type: 'audit_route_card' as const,
                                data: routeData
                            }
                        };
                        if (userId) await this.saveMessage(userId, { role: 'model', text: response.text, component: response.component }, sessionId);
                        return response;
                    } else {
                        const text = "No hay productos críticos para revisar en los próximos 30 días. ¡Todo en orden!";
                        if (userId) await this.saveMessage(userId, { role: 'model', text }, sessionId);
                        return { text };
                    }
                } catch (error) {
                    console.error("Error generating audit route:", error);
                    const text = "Hubo un error calculando la ruta óptima.";
                    return { text };
                }
            }

            // 9. OPERATIONAL TASKS Handler
            if (operationalTasksMatch) {
                try {
                    console.log('Fetching operational tasks...');
                    const { OperationalTaskService } = await import('./operationalTaskService');
                    // Fetch pending and in_progress tasks
                    const [pendingTasks, inProgressTasks] = await Promise.all([
                        OperationalTaskService.getTasks(userId, 'pending'),
                        OperationalTaskService.getTasks(userId, 'in_progress')
                    ]);
                    const tasks = [...pendingTasks, ...inProgressTasks];

                    if (tasks && tasks.length >= 0) { // Allow empty list to show "All clear" state
                        const response = {
                            text: cleanText || (tasks.length > 0 ? "Aquí tienes tus tareas operativas (pendientes y en curso):" : "No tienes tareas activas en este momento. ¡Buen trabajo!"),
                            component: {
                                type: 'operational_tasks' as const,
                                data: {
                                    tasks: tasks
                                }
                            }
                        };
                        if (userId) await this.saveMessage(userId, { role: 'model', text: response.text, component: response.component }, sessionId);
                        return response;
                    } else {
                        return { text: "No pude acceder a la lista de tareas." };
                    }
                } catch (error) {
                    console.error("Error fetching operational tasks:", error);
                    const text = "Hubo un error al obtener las tareas operativas.";
                    return { text };
                }
            }

            return { text: cleanText };

        } catch (error: any) {
            console.error("Error en Gemini:", error);
            return {
                text: `⚠️ Error al conectar con Aladdin: ${error.message || "Conexión fallida"}`
            };
        }
    },


};
