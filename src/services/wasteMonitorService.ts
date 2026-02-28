/**
 * Waste Monitor Service
 * Handles calculations and data for the Real-Time Waste Monitor.
 */
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, Timestamp } from 'firebase/firestore';

export interface WasteAction {
    id: string;
    type: 'donation' | 'discount' | 'transformation';
    productName: string;
    quantity: number;
    unit: string;
    originalValue: number;
    rescuedValue: number;
    details: string;
    timestamp: string;
    category: string;
    weight_kg?: number;
}

export interface WasteEvent {
    id: string;
    productName: string;
    quantity: number;
    unit: string;
    value: number;
    reason: string;
    timestamp: string;
    weight_kg?: number;
    category: string;
}

export interface WasteMonitorData {
    monthlyObjective: number; // e.g. 2.0 (%)
    currentWasteRate: number;
    previousMonthWasteRate: number;
    totalStockValue: number;

    riskInmediate: {
        totalValue: number;
        totalUnits: number;
        totalWeightKg: number;
        products: {
            name: string;
            quantity: number;
            unit: string;
            expiryHours: number;
            value: number;
            status: 'critical' | 'urgent' | 'attention';
        }[];
    };

    rescuedLast24h: {
        totalValue: number;
        totalCO2AvoidedKg: number;
        totalMealsGenerated: number;
        actions: WasteAction[];
    };

    inProcess: {
        items: {
            productName: string;
            quantity: number;
            unit: string;
            actionType: string;
            status: string;
            estimatedCompletion: string;
        }[];
    };

    lostLast24h: {
        totalValue: number;
        rescueRate: number;
        events: WasteEvent[];
    };

    trendData: {
        date: string;
        waste: number;
        objective: number;
    }[];
}

export const wasteMonitorService = {
    /**
     * Calculate CO2 avoided for a rescued product
     */
    calculateCO2Avoided: (category: string, weightKg: number): number => {
        const factors: Record<string, number> = {
            'lácteos': 2.5,
            'carne': 27,
            'frutas': 0.5,
            'verduras': 0.5,
            'pan': 0.9,
        };
        const factor = factors[category.toLowerCase()] || 1.0;
        return weightKg * factor;
    },

    /**
     * Calculate meals generated for a donated product
     */
    calculateMealsGenerated: (category: string, quantity: number, weightKg?: number): number => {
        const cat = category.toLowerCase();
        if (cat.includes('lácteo')) return Math.round(quantity);
        if (weightKg) {
            if (cat.includes('carne') || cat.includes('pescado')) return Math.round(weightKg / 0.2);
            if (cat.includes('fruta') || cat.includes('verdura')) return Math.round(weightKg / 0.3);
            if (cat.includes('pan')) return Math.round(weightKg / 0.1);
        }
        return Math.round(quantity); // Fallback
    },

    /**
     * Calculate fiscal deduction (30% of donated value)
     */
    calculateFiscalDeduction: (donatedValue: number): number => {
        return donatedValue * 0.3;
    },

    /**
     * Get REAL business data from Firebase
     */
    getRealTimeData: async (userId: string): Promise<WasteMonitorData> => {
        try {
            // Dates for 24h window
            const now = new Date();
            const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
            const yesterdayTimestamp = Timestamp.fromDate(yesterday);

            // 1. Fetch Products (Stock Value & Risk)
            // Limit to 200 for performance in this context, or fetch all if manageable
            const productsQuery = query(collection(db, 'products'), where('tenant_id', '==', userId));
            const productsSnap = await getDocs(productsQuery);

            let totalStockValue = 0;
            const riskProducts: any[] = [];
            let riskValue = 0;
            let riskUnits = 0;
            let riskWeight = 0;

            productsSnap.forEach(doc => {
                const p = doc.data();
                const qty = Number(p.quantity || p.stock_quantity || 0);
                const price = Number(p.price || 0);
                const weight = Number(p.weight_kg || 0.5); // Default 0.5kg

                totalStockValue += (qty * price);

                // Risk Analysis (Expiring within 72h to be safe, but UI says 24h risk)
                // Let's look for products expiring in next 3 days to populate the "Immediate Risk" list
                if (p.expiration_date) {
                    const expDate = p.expiration_date.toDate ? p.expiration_date.toDate() : new Date(p.expiration_date);
                    const hoursUntilExpiry = (expDate.getTime() - now.getTime()) / (1000 * 60 * 60);

                    if (hoursUntilExpiry <= 72 && hoursUntilExpiry > -24) {
                        const val = qty * price;
                        riskValue += val;
                        riskUnits += qty;
                        riskWeight += (qty * weight);

                        riskProducts.push({
                            name: p.name || p.product_name,
                            quantity: qty,
                            unit: p.unit || 'ud',
                            expiryHours: Math.round(hoursUntilExpiry),
                            value: val,
                            status: hoursUntilExpiry < 24 ? 'critical' : (hoursUntilExpiry < 48 ? 'urgent' : 'attention')
                        });
                    }
                }
            });

            // 2. Fetch Donations (Rescued Last 24h)
            const donationsQuery = query(
                collection(db, 'donations'),
                where('tenant_id', '==', userId),
                where('created_at', '>=', yesterdayTimestamp)
            );
            const donationsSnap = await getDocs(donationsQuery);

            let rescuedValue = 0;
            let totalMeals = 0;
            let totalCO2 = 0;
            const rescuedActions: WasteAction[] = [];

            donationsSnap.forEach(doc => {
                const d = doc.data();
                const val = Number(d.total_value || 0);
                rescuedValue += val;

                // Estimate stats
                const weight = Number(d.total_weight_kg || 5);
                totalCO2 += wasteMonitorService.calculateCO2Avoided(d.category || 'general', weight);
                totalMeals += wasteMonitorService.calculateMealsGenerated(d.category || 'general', Number(d.quantity || 1), weight);

                rescuedActions.push({
                    id: doc.id,
                    type: 'donation',
                    productName: d.product_name || 'Donación Varios',
                    quantity: Number(d.quantity || 1),
                    unit: 'ud',
                    originalValue: val,
                    rescuedValue: val, // Full value is considered rescued
                    details: `Donado a ${d.ngo_name || 'ONG'}`,
                    timestamp: d.created_at?.toDate().toISOString(),
                    category: d.category || 'general'
                });
            });

            // 3. Fetch Lost (Waste Logs Last 24h) - Attempt
            let lostValue = 0;
            const lostEvents: WasteEvent[] = [];
            try {
                const wasteQuery = query(
                    collection(db, 'waste_logs'),
                    where('tenant_id', '==', userId),
                    where('created_at', '>=', yesterdayTimestamp)
                );
                const wasteSnap = await getDocs(wasteQuery);
                wasteSnap.forEach(doc => {
                    const w = doc.data();
                    const val = Number(w.loss_value || 0);
                    lostValue += val;
                    lostEvents.push({
                        id: doc.id,
                        productName: w.product_name || 'Producto desconocido',
                        quantity: Number(w.quantity || 0),
                        unit: 'ud',
                        value: val,
                        reason: w.reason || 'Desconocido',
                        timestamp: w.created_at?.toDate().toISOString(),
                        category: w.category || 'general'
                    });
                });
            } catch (e) {
                console.log('No waste_logs collection found or empty', e);
            }

            // Calculations
            const currentWasteRate = totalStockValue > 0 ? ((lostValue / totalStockValue) * 100) : 0;

            // Trend data: return zeros if no historical data available
            const trendData = Array.from({ length: 30 }, (_, i) => {
                const date = new Date(now);
                date.setDate(date.getDate() - (29 - i));
                return {
                    date: date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }),
                    waste: 0,
                    objective: 2.0
                };
            });

            return {
                monthlyObjective: 2.0, // Fixed target
                currentWasteRate: Number(currentWasteRate.toFixed(2)),
                previousMonthWasteRate: 2.0, // Baseline
                totalStockValue: Number(totalStockValue.toFixed(2)),

                riskInmediate: {
                    totalValue: Number(riskValue.toFixed(2)),
                    totalUnits: riskUnits,
                    totalWeightKg: Number(riskWeight.toFixed(2)),
                    products: riskProducts.slice(0, 10).sort((a, b) => a.expiryHours - b.expiryHours)
                },

                rescuedLast24h: {
                    totalValue: Number(rescuedValue.toFixed(2)),
                    totalCO2AvoidedKg: Number(totalCO2.toFixed(1)),
                    totalMealsGenerated: totalMeals,
                    actions: rescuedActions
                },

                inProcess: {
                    items: [] // Hard to track in process without specific collection, leave empty for now
                },

                lostLast24h: {
                    totalValue: Number(lostValue.toFixed(2)),
                    rescueRate: (rescuedValue + lostValue) > 0 ? Number(((rescuedValue / (rescuedValue + lostValue)) * 100).toFixed(1)) : 100,
                    events: lostEvents
                },

                trendData
            };

        } catch (error) {
            console.error("Error fetching real waste monitor data:", error);
            return wasteMonitorService.getCurrentData(); // Fallback to mock on error
        }
    },

    /**
     * Get current waste monitor data (Empty Initial State)
     */
    getCurrentData: (): WasteMonitorData => {
        const totalStockValue = 0;
        const lostValue = 0;
        const rescuedValue = 0;

        // Trend data: flat zero
        const trendData = Array.from({ length: 30 }, (_, i) => {
            const date = new Date();
            date.setDate(date.getDate() - (29 - i));
            return {
                date: date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }),
                waste: 0,
                objective: 2.0
            };
        });

        return {
            monthlyObjective: 2.0,
            currentWasteRate: 0,
            previousMonthWasteRate: 0,
            totalStockValue,

            riskInmediate: {
                totalValue: 0,
                totalUnits: 0,
                totalWeightKg: 0,
                products: []
            },

            rescuedLast24h: {
                totalValue: 0,
                totalCO2AvoidedKg: 0,
                totalMealsGenerated: 0,
                actions: []
            },

            inProcess: {
                items: []
            },

            lostLast24h: {
                totalValue: 0,
                rescueRate: 100,
                events: []
            },

            trendData
        };
    }
};
