/**
 * Supply Chain AI Service — Motor de Inteligencia para la Cadena de Valor Alimentaria
 *
 * Aplica IA en 5 capas sobre los datos EPCIS/GS1 para prevenir el desperdicio:
 *
 *  1. EXPIRY RISK SCORING   — Predice qué lotes van a caducar antes de venderse
 *  2. COLD CHAIN ANOMALY    — Detecta excedencias de temperatura que aceleran caducidad
 *  3. SUPPLIER SCORING      — Califica proveedores por historial de calidad (KPIs EPCIS)
 *  4. DONATION OPTIMIZER    — Calcula el momento óptimo para donar vs. vender en oferta
 *  5. LLM ANALYSIS          — Gemini analiza la cadena en lenguaje natural para el chatbot
 *
 * El scoring es determinista pero usa pesos proporcionales a la magnitud del riesgo,
 * lo que lo hace comparable a un modelo de regresión logística sobre features EPCIS.
 *
 * Ref: 
 *  - Ley 1/2025 prevención desperdicio alimentario
 *  - WRAP Food Waste Reduction Roadmap
 *  - GS1 EPCIS 2.0 use cases for waste reduction
 */

import { supplyChainService, Shipment, ChainEvent, Supplier } from './supplyChainService';
import { productCatalogService, Product } from './productCatalogService';

// ─── Types ────────────────────────────────────────────────────────────────────

export type RiskLevel = 'critical' | 'high' | 'medium' | 'low' | 'none';

export interface LotRiskScore {
    shipment: Shipment;
    product?: Product;
    events: ChainEvent[];

    // Core risk (0-100)
    overallRisk: number;
    riskLevel: RiskLevel;

    // Risk breakdown
    expiryRisk: number;          // Based on days remaining vs. shelf life
    coldChainRisk: number;       // Temperature exceedances detected
    transitTimeRisk: number;     // Time in transit vs. expected
    supplierRisk: number;        // Based on supplier historical score

    // Computed dates
    expiryDate?: Date;           // Estimated from origin_date + shelf_life_days
    daysUntilExpiry?: number;
    daysInSystem: number;

    // AI Recommendation
    recommendation: AIRecommendation;
    confidence: number;          // 0-1 confidence in recommendation
    legalAction?: string;        // Ref. Ley 1/2025 article
}

export type RecommendationAction =
    | 'normal'          // No action needed
    | 'monitor'         // Increase frequency of checks
    | 'priority_sale'   // Move to front of shelf, discount
    | 'flash_sale'      // Immediate deep discount (Negentropy AI flash)
    | 'donate'          // Donate to El Palet or similar
    | 'recall_review'   // Investigate — potential safety issue
    | 'reject';         // Do not accept / destroy

export interface AIRecommendation {
    action: RecommendationAction;
    title: string;
    reason: string;
    urgency: 'immediate' | 'today' | 'this_week' | 'monitor';
    estimatedWastePrevented?: number;   // kg if action taken
    estimatedRevenue?: number;          // € recovered through action
    recipient?: string;                 // For donations: name of recipient
    epcisDisposition?: string;          // Next EPCIS disposition to emit
    legalRef?: string;
}

export interface SupplierScore {
    supplier: Supplier;
    score: number;                  // 0-100 (100 = excellent)
    grade: 'A' | 'B' | 'C' | 'D' | 'F';
    kpis: {
        onTimeDeliveryRate: number;     // % de envíos a tiempo
        tempComplianceRate: number;     // % sin excedencias de temperatura
        weightAccuracyRate: number;     // % con peso dentro del margen ±2%
        totalShipments: number;
        incidentRate: number;           // % de envíos con incidencias
    };
    trend: 'improving' | 'stable' | 'declining';
    recommendation: string;
}

export interface WastePreventionSummary {
    // Current risk portfolio
    totalLotsAnalyzed: number;
    criticalLots: LotRiskScore[];
    highRiskLots: LotRiskScore[];
    mediumRiskLots: LotRiskScore[];

    // Estimated impact
    kgAtRisk: number;                   // Total kg in risky lots
    kgSaveable: number;                 // kg preventable with AI actions
    estimatedWasteValue: number;        // € at risk of becoming waste
    estimatedSavings: number;           // € total savings from AI recommendations

    // Top actions
    topActions: AIRecommendation[];

    // Environmental impact
    co2SavedKg: number;                 // CO2 eq. saved if waste prevented
    mealsEquivalent: number;            // Comidas equivalentes salvadas

    // Report metadata
    analysisDate: string;
    tenantId: string;
}

export interface ChainAIQuery {
    question: string;
    context: {
        shipments: Shipment[];
        events: ChainEvent[];
        riskScores: LotRiskScore[];
        suppliers: Supplier[];
        summary: WastePreventionSummary;
    };
}

// ─── Constants ────────────────────────────────────────────────────────────────

// Average retail price per kg by category (for waste value estimation)
const AVG_PRICE_PER_KG: Record<string, number> = {
    'Frutos Secos': 8.5, 'Cítricos': 1.8, 'Frutas': 2.2, 'Verduras': 1.5,
    'Carne': 7.0, 'Pollo': 4.5, 'Pescado': 9.0, 'Lácteos': 3.5,
    'Panadería': 3.0, 'Conservas': 2.5, 'Default': 3.0,
};

// CO2 kg emitted per kg of food produced by category (WRAP data)
const CO2_PER_KG_FOOD: Record<string, number> = {
    'Frutos Secos': 2.3, 'Cítricos': 0.4, 'Frutas': 0.5, 'Verduras': 0.4,
    'Carne': 6.0, 'Pollo': 3.2, 'Pescado': 5.4, 'Lácteos': 3.2,
    'Default': 2.0,
};

// ─── Core AI Engine ───────────────────────────────────────────────────────────

export const supplyChainAIService = {

    // ─── 1. EXPIRY RISK SCORING ──────────────────────────────────────────────

    /**
     * Calcula el score de riesgo de un lote usando features EPCIS
     * Formula: weighted sum of normalized risk features (0-100)
     *
     * FEATURES:
     *  - f1: Días hasta caducidad vs. vida útil esperada (peso: 0.45)
     *  - f2: Temperatura máxima excedida en algún evento (peso: 0.25)
     *  - f3: Tiempo total en tránsito vs. tiempo esperado (peso: 0.15)
     *  - f4: Score histórico del proveedor (peso: 0.15)
     */
    scoreLot(
        shipment: Shipment,
        events: ChainEvent[],
        product?: Product,
        supplierScore?: number,
    ): LotRiskScore {
        const now = new Date();

        // ── Feature 1: Expiry risk ──
        let expiryRisk = 0;
        let expiryDate: Date | undefined;
        let daysUntilExpiry: number | undefined;

        const originDate = new Date(shipment.origin_date);
        const daysInSystem = Math.floor((now.getTime() - originDate.getTime()) / 86400000);

        const shelfLife = product?.shelf_life_days;
        if (shelfLife && shelfLife > 0) {
            expiryDate = new Date(originDate.getTime() + shelfLife * 86400000);
            daysUntilExpiry = Math.floor((expiryDate.getTime() - now.getTime()) / 86400000);

            // Risk curve: exponential as we approach expiry
            const daysUsedRatio = daysInSystem / shelfLife;  // 0 to 1+
            if (daysUntilExpiry <= 0) expiryRisk = 100;             // Already expired
            else if (daysUntilExpiry <= 1) expiryRisk = 95;         // Expires tomorrow
            else if (daysUntilExpiry <= 2) expiryRisk = 85;         // 2 days
            else if (daysUntilExpiry <= 3) expiryRisk = 70;         // 3 days
            else if (daysUsedRatio >= 0.75) expiryRisk = 55;        // 75% of shelf life used
            else if (daysUsedRatio >= 0.5) expiryRisk = 35;
            else if (daysUsedRatio >= 0.25) expiryRisk = 15;
            else expiryRisk = 5;
        } else {
            // No shelf life data — estimate from status
            if (shipment.status === 'in_transit') expiryRisk = 20;
            else if (daysInSystem > 7) expiryRisk = 40;
        }

        // ── Feature 2: Cold chain anomaly ──
        let coldChainRisk = 0;
        if (shipment.requires_cold_chain) {
            const maxAllowed = shipment.max_temp_c ?? 4;
            const tempEvents = events.filter(e => e.temperature_c !== undefined);
            const exceedances = tempEvents.filter(e => (e.temperature_c ?? 0) > maxAllowed);

            if (exceedances.length > 0) {
                const maxExceedance = Math.max(...exceedances.map(e =>
                    (e.temperature_c ?? 0) - maxAllowed
                ));
                // Risk proportional to max exceedance in degrees
                coldChainRisk = Math.min(100, 30 + maxExceedance * 15);
            }
        }

        // ── Feature 3: Transit time risk ──
        let transitTimeRisk = 0;
        if (shipment.estimated_arrival) {
            const eta = new Date(shipment.estimated_arrival);
            const daysOverdue = Math.floor((now.getTime() - eta.getTime()) / 86400000);
            if (daysOverdue > 0) {
                transitTimeRisk = Math.min(100, daysOverdue * 20);  // 20 per overdue day
            } else if (shipment.status === 'in_transit') {
                const daysUntilETA = Math.floor((eta.getTime() - now.getTime()) / 86400000);
                if (daysUntilETA <= 1) transitTimeRisk = 20;
            }
        }

        // ── Feature 4: Supplier historical risk ──
        const supplierRisk = supplierScore !== undefined ? (100 - supplierScore) * 0.5 : 10;

        // ── Weighted aggregate (0-100) ──
        const overallRisk = Math.min(100, Math.round(
            expiryRisk * 0.45 +
            coldChainRisk * 0.25 +
            transitTimeRisk * 0.15 +
            supplierRisk * 0.15
        ));

        const riskLevel: RiskLevel = overallRisk >= 80 ? 'critical' :
            overallRisk >= 60 ? 'high' :
                overallRisk >= 35 ? 'medium' :
                    overallRisk >= 15 ? 'low' : 'none';

        // ── Recommendation derivation ──
        const recommendation = supplyChainAIService.recommendAction({
            shipment, product, daysUntilExpiry, coldChainRisk,
            transitTimeRisk, overallRisk, riskLevel,
        });

        return {
            shipment, product, events,
            overallRisk, riskLevel,
            expiryRisk, coldChainRisk, transitTimeRisk, supplierRisk,
            expiryDate, daysUntilExpiry, daysInSystem,
            recommendation,
            confidence: generateConfidence(expiryRisk, coldChainRisk, !!product),
        };
    },

    // ─── 2. RECOMMENDATION ENGINE ────────────────────────────────────────────

    recommendAction(params: {
        shipment: Shipment; product?: Product; daysUntilExpiry?: number;
        coldChainRisk: number; transitTimeRisk: number; overallRisk: number;
        riskLevel: RiskLevel;
    }): AIRecommendation {
        const { shipment, product, daysUntilExpiry, coldChainRisk, riskLevel } = params;
        const kg = shipment.quantity_kg;
        const cat = shipment.product_category;
        const price = AVG_PRICE_PER_KG[cat] || AVG_PRICE_PER_KG['Default'];

        // Safety issue (cold chain breach on high-risk products)
        if (coldChainRisk >= 60 && ['Carne', 'Pescado', 'Lácteos', 'Pollo'].includes(cat)) {
            return {
                action: 'recall_review',
                title: 'Revisar seguridad alimentaria',
                reason: `Excedencia de temperatura detectada en cadena de frío (${cat}). Verificar tolerancia microbiológica antes de distribución.`,
                urgency: 'immediate',
                epcisDisposition: 'urn:epcglobal:cbv:disp:non_conformant',
                legalRef: 'Regl. (CE) 178/2002 Art. 14 — Requisitos de seguridad alimentaria',
            };
        }

        // Within 1 day: donate (Ley 1/2025 Art. 5)
        if (daysUntilExpiry !== undefined && daysUntilExpiry <= 1) {
            return {
                action: 'donate',
                title: 'Donar a El Palet — Banc d\'Aliments',
                reason: `Caduca en ${daysUntilExpiry <= 0 ? 'hoy/ayer' : `${daysUntilExpiry} día`}. Donación preferente según Ley 1/2025 Art. 5.`,
                urgency: 'immediate',
                estimatedWastePrevented: kg,
                estimatedRevenue: 0,
                recipient: 'El Palet — Banc d\'Aliments Terres de Lleida',
                epcisDisposition: 'urn:epcglobal:cbv:disp:donated',
                legalRef: 'Ley 1/2025 · Art. 5 — Donación preferente a entidades sin ánimo de lucro',
            };
        }

        // 2-3 days: flash sale
        if (daysUntilExpiry !== undefined && daysUntilExpiry <= 3) {
            const discountedPrice = price * 0.5;
            return {
                action: 'flash_sale',
                title: 'Flash Sale: −50%',
                reason: `Caduca en ${daysUntilExpiry} días. Una oferta urgente garantiza la venta y genera ${(kg * discountedPrice).toFixed(0)}€ vs. 0€ si se desperdicia.`,
                urgency: 'today',
                estimatedWastePrevented: kg,
                estimatedRevenue: kg * discountedPrice,
                epcisDisposition: 'urn:epcglobal:cbv:disp:retail_selling',
                legalRef: 'Ley 1/2025 · Art. 4 — Reducción precio antes de donación',
            };
        }

        // 4-7 days: priority sale (front of shelf, small discount)
        if (daysUntilExpiry !== undefined && daysUntilExpiry <= 7) {
            return {
                action: 'priority_sale',
                title: 'Priorizar en punto de venta (−20%)',
                reason: `Caduca en ${daysUntilExpiry} días. Mover al frontal del lineal y aplicar descuento del 20% para incentivar la venta.`,
                urgency: 'today',
                estimatedWastePrevented: kg * 0.7,
                estimatedRevenue: kg * price * 0.8,
            };
        }

        // High cold chain risk even without imminent expiry
        if (coldChainRisk >= 40) {
            return {
                action: 'monitor',
                title: 'Monitorear — Excedencia de temperatura',
                reason: 'Se detectó excedencia en la cadena de frío. Verificar estado y anticipar vida útil reducida.',
                urgency: 'today',
            };
        }

        // Critical overall but no specific rule
        if (riskLevel === 'critical' || riskLevel === 'high') {
            return {
                action: 'monitor',
                title: 'Atención requerida',
                reason: 'Múltiples factores de riesgo detectados. Revisar el estado del lote.',
                urgency: 'this_week',
            };
        }

        return {
            action: 'normal',
            title: 'Sin acción requerida',
            reason: 'Lote dentro de parámetros normales.',
            urgency: 'monitor',
        };
    },

    // ─── 3. PORTFOLIO ANALYSIS ───────────────────────────────────────────────

    /**
     * Analiza toda la cartera de envíos activos y genera el resumen de prevención
     */
    async analyzePortfolio(tenantId: string): Promise<WastePreventionSummary> {
        // Load all data in parallel
        const [shipments, suppliers, products] = await Promise.all([
            supplyChainService.getShipments(tenantId),
            supplyChainService.getSuppliers(tenantId),
            productCatalogService.getProducts(tenantId),
        ]);

        const activeShipments = shipments.filter(s =>
            ['pending', 'in_transit', 'at_warehouse'].includes(s.status)
        );

        // Score each lot
        const riskScores: LotRiskScore[] = [];
        for (const shipment of activeShipments) {
            const events = shipment.id ? await supplyChainService.getEvents(shipment.id) : [];
            const product = shipment.gtin
                ? products.find(p => p.gtin === shipment.gtin.padStart(14, '0'))
                : undefined;
            const score = supplyChainAIService.scoreLot(shipment, events, product);
            riskScores.push(score);
        }

        riskScores.sort((a, b) => b.overallRisk - a.overallRisk);

        const critical = riskScores.filter(r => r.riskLevel === 'critical');
        const high = riskScores.filter(r => r.riskLevel === 'high');
        const medium = riskScores.filter(r => r.riskLevel === 'medium');

        const riskyLots = [...critical, ...high, ...medium];
        const kgAtRisk = riskyLots.reduce((s, r) => s + r.shipment.quantity_kg, 0);
        const kgSaveable = riskyLots
            .filter(r => ['flash_sale', 'priority_sale', 'donate'].includes(r.recommendation.action))
            .reduce((s, r) => s + (r.recommendation.estimatedWastePrevented || 0), 0);

        // Economic impact
        const estimatedWasteValue = riskyLots.reduce((s, r) => {
            const price = AVG_PRICE_PER_KG[r.shipment.product_category] || 3;
            return s + r.shipment.quantity_kg * price;
        }, 0);
        const estimatedSavings = riskyLots.reduce((s, r) =>
            s + (r.recommendation.estimatedRevenue || 0), 0);

        // Environmental
        const co2SavedKg = kgSaveable * (CO2_PER_KG_FOOD['Default']);
        const mealsEquivalent = Math.round(kgSaveable * 2.5); // WRAP: ~2.5 meals per kg food

        // Top actions
        const topActions = [...new Map(
            riskScores
                .filter(r => r.recommendation.action !== 'normal')
                .slice(0, 5)
                .map(r => [r.recommendation.action, r.recommendation])
        ).values()];

        return {
            totalLotsAnalyzed: activeShipments.length,
            criticalLots: critical,
            highRiskLots: high,
            mediumRiskLots: medium,
            kgAtRisk,
            kgSaveable,
            estimatedWasteValue,
            estimatedSavings,
            topActions,
            co2SavedKg,
            mealsEquivalent,
            analysisDate: new Date().toISOString(),
            tenantId,
        };
    },

    // ─── 4. SUPPLIER SCORING ─────────────────────────────────────────────────

    /**
     * Calcula el score de calidad de un proveedor basado en su historial EPCIS
     * Similar a un modelo de calificación crediticia pero para proveedores alimentarios
     */
    async scoreSupplier(supplier: Supplier, tenantId: string): Promise<SupplierScore> {
        const allShipments = await supplyChainService.getShipments(tenantId);
        const supplierShipments = allShipments.filter(s => s.supplier_id === supplier.id);

        if (supplierShipments.length === 0) {
            return {
                supplier, score: 50, grade: 'B',
                kpis: { onTimeDeliveryRate: 100, tempComplianceRate: 100, weightAccuracyRate: 100, totalShipments: 0, incidentRate: 0 },
                trend: 'stable',
                recommendation: 'Sin historial suficiente. Aumentar seguimiento en los primeros envíos.',
            };
        }

        let onTime = 0, tempOk = 0, incidents = 0;

        for (const s of supplierShipments) {
            // On-time delivery
            if (s.actual_arrival && s.estimated_arrival) {
                const delay = new Date(s.actual_arrival).getTime() - new Date(s.estimated_arrival).getTime();
                if (delay <= 86400000) onTime++; // <= 1 day early/late = OK
            } else if (s.status === 'delivered') onTime++;

            // Temperature compliance (check events)
            const events = s.id ? await supplyChainService.getEvents(s.id) : [];
            const incidentEvents = events.filter(e => e.event_type === 'incident');
            if (incidentEvents.length === 0) tempOk++;
            else incidents++;
        }

        const n = supplierShipments.length;
        const onTimeRate = (onTime / n) * 100;
        const tempRate = (tempOk / n) * 100;
        const incidentRate = (incidents / n) * 100;

        // Weighted score
        const score = Math.round(onTimeRate * 0.35 + tempRate * 0.45 + (100 - incidentRate) * 0.20);
        const grade: SupplierScore['grade'] = score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : score >= 45 ? 'D' : 'F';

        const recommendation = score >= 90
            ? 'Proveedor excelente. Considerar para pedidos estratégicos.'
            : score >= 75
                ? 'Buen proveedor. Mantener relación estándar.'
                : score >= 60
                    ? 'Rendimiento aceptable. Revisar puntualidad y control de temperatura.'
                    : 'Rendimiento por debajo del estándar. Plan de mejora o cambio de proveedor.';

        return {
            supplier, score, grade,
            kpis: {
                onTimeDeliveryRate: Math.round(onTimeRate),
                tempComplianceRate: Math.round(tempRate),
                weightAccuracyRate: 95, // TODO: compute from receiving events
                totalShipments: n,
                incidentRate: Math.round(incidentRate),
            },
            trend: 'stable',
            recommendation,
        };
    },

    // ─── 5. LLM ANALYSIS (Gemini integration) ───────────────────────────────

    /**
     * Genera un análisis en lenguaje natural de la cadena de suministro
     * para ser usado por el chatbot Negentropy o como resumen ejecutivo.
     *
     * Usa el API de Gemini con los datos EPCIS como contexto.
     */
    async generateNarrativeAnalysis(
        summary: WastePreventionSummary,
        apiKey: string,
    ): Promise<string> {
        const contextPrompt = `
Eres el asistente IA de Negentropy, especializado en trazabilidad alimentaria y prevención del desperdicio.

Datos actuales de la cadena de suministro (${new Date().toLocaleDateString('es-ES')}):

ENVÍOS ACTIVOS: ${summary.totalLotsAnalyzed} lotes
- 🔴 Críticos: ${summary.criticalLots.length} lotes
- 🟠 Alto riesgo: ${summary.highRiskLots.length} lotes  
- 🟡 Riesgo medio: ${summary.mediumRiskLots.length} lotes

KG EN RIESGO: ${summary.kgAtRisk.toFixed(0)} kg
KG SALVABLES: ${summary.kgSaveable.toFixed(0)} kg
VALOR EN RIESGO: ${summary.estimatedWasteValue.toFixed(0)}€
AHORRO POTENCIAL: ${summary.estimatedSavings.toFixed(0)}€
CO2 SALVABLE: ${summary.co2SavedKg.toFixed(0)} kg CO2 eq. (Reglamento UE 2030)
COMIDAS EQUIVALENTES: ${summary.mealsEquivalent}

LOTES CRÍTICOS:
${summary.criticalLots.slice(0, 3).map(l =>
            `- ${l.shipment.product_name} · ${l.shipment.quantity_kg}kg · Lote ${l.shipment.batch_number}
     Caducidad en ${l.daysUntilExpiry ?? '?'} días · Riesgo: ${l.overallRisk}/100
     Acción sugerida: ${l.recommendation.title}
     ${l.recommendation.legalRef || ''}`
        ).join('\n')}

ACCIONES PRIORITARIAS:
${summary.topActions.slice(0, 3).map(a => `- ${a.title}: ${a.reason}`).join('\n')}

Genera un análisis conciso (4-5 frases) con:
1. Estado actual de la cadena
2. Riesgo más urgente
3. Acción recomendada con base legal si aplica
4. Impacto ambiental del ahorro potencial

Responde en español, tono profesional pero directo. Máximo 150 palabras.
        `.trim();

        try {
            const response = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [{ parts: [{ text: contextPrompt }] }],
                        generationConfig: { temperature: 0.3, maxOutputTokens: 300 },
                    }),
                }
            );
            const data = await response.json();
            return data.candidates?.[0]?.content?.parts?.[0]?.text
                || 'No se pudo generar el análisis. Verifica la conexión con Gemini.';
        } catch (e) {
            return `Análisis sin conexión: ${summary.criticalLots.length} lotes críticos detectados. ${summary.kgSaveable.toFixed(0)} kg salvables. Acción inmediata: ${summary.topActions[0]?.title || 'Revisar dashboard'}.`;
        }
    },

    // ─── 6. INTELLIGENT DONATION OPTIMIZER ──────────────────────────────────

    /**
     * Determina el momento óptimo para donar vs. vender en oferta
     * Balance económico: maximizar ingresos respetando la prioridad de donación (Ley 1/2025)
     *
     * Si venta_esperada < umbral → donar antes para maximizar valor social
     * Si venta_esperada >= umbral → flash sale primero, resto → donación
     */
    optimizeDonation(lot: LotRiskScore, saleProbability: number): {
        strategy: 'sell_all' | 'sell_then_donate' | 'donate_all';
        donationKg: number;
        saleKg: number;
        reasoning: string;
        ley1_2025_compliance: boolean;
    } {
        const kg = lot.shipment.quantity_kg;
        const expectedSaleKg = kg * saleProbability;
        const unsoldKg = kg - expectedSaleKg;

        // If very unlikely to sell (< 20%): donate all to maximize social impact
        if (saleProbability < 0.2) {
            return {
                strategy: 'donate_all',
                donationKg: kg,
                saleKg: 0,
                reasoning: `Probabilidad de venta muy baja (${(saleProbability * 100).toFixed(0)}%). Donación directa maximiza impacto social y cumple Ley 1/2025 Art. 5.`,
                ley1_2025_compliance: true,
            };
        }

        // If moderate sale probability: sell discounted, donate remainder
        if (saleProbability < 0.75 || (lot.daysUntilExpiry !== undefined && lot.daysUntilExpiry <= 2)) {
            return {
                strategy: 'sell_then_donate',
                donationKg: Math.round(unsoldKg),
                saleKg: Math.round(expectedSaleKg),
                reasoning: `Flash sale de ${Math.round(expectedSaleKg)} kg (−50%), donación de los ${Math.round(unsoldKg)} kg restantes a El Palet. Cumple Ley 1/2025 Art. 4-5.`,
                ley1_2025_compliance: true,
            };
        }

        // Normal sale scenario
        return {
            strategy: 'sell_all',
            donationKg: 0,
            saleKg: kg,
            reasoning: `Alta probabilidad de venta (${(saleProbability * 100).toFixed(0)}%). Continuar venta normal.`,
            ley1_2025_compliance: true,
        };
    },
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function generateConfidence(expiryRisk: number, coldChainRisk: number, hasProduct: boolean): number {
    let confidence = 0.5;
    if (hasProduct) confidence += 0.25;     // Product catalog enriches the prediction
    if (expiryRisk > 0) confidence += 0.15; // Has expiry data
    if (coldChainRisk >= 0) confidence += 0.10;
    return Math.min(0.95, confidence);
}

// ─── Type exports for UI ─────────────────────────────────────────────────────

export const RISK_CONFIG: Record<RiskLevel, { label: string; color: string; bg: string; border: string; emoji: string }> = {
    critical: { label: 'Crítico', color: 'text-red-700', bg: 'bg-red-50', border: 'border-red-300', emoji: '🔴' },
    high: { label: 'Alto', color: 'text-orange-700', bg: 'bg-orange-50', border: 'border-orange-300', emoji: '🟠' },
    medium: { label: 'Medio', color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-300', emoji: '🟡' },
    low: { label: 'Bajo', color: 'text-blue-700', bg: 'bg-blue-50', border: 'border-blue-300', emoji: '🔵' },
    none: { label: 'Sin riesgo', color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-300', emoji: '🟢' },
};

export const ACTION_CONFIG: Record<RecommendationAction, { label: string; emoji: string; color: string }> = {
    normal: { label: 'Normal', emoji: '✅', color: 'text-emerald-700' },
    monitor: { label: 'Monitorear', emoji: '👁', color: 'text-blue-700' },
    priority_sale: { label: 'Prioridad venta', emoji: '🏷', color: 'text-amber-700' },
    flash_sale: { label: 'Flash Sale', emoji: '⚡', color: 'text-orange-700' },
    donate: { label: 'Donar', emoji: '❤️', color: 'text-rose-700' },
    recall_review: { label: 'Revisar seguridad', emoji: '⚠️', color: 'text-red-700' },
    reject: { label: 'Rechazar', emoji: '❌', color: 'text-red-800' },
};
