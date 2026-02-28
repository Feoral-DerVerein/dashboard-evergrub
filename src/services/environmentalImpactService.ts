
export interface CO2ProductData {
    production: number; // kg CO2/kg
    transport_local?: number;
    transport_national?: number;
    transport_imported?: number;
    invernadero?: number;
    total_local?: number;
    total_national?: number;
    total_imported?: number;
}

export const PRODUCT_EMISSIONS: Record<string, CO2ProductData> = {
    // CARNES
    'carne de ternera': { production: 27.0, transport_local: 0.15, transport_imported: 2.5, total_local: 27.15, total_imported: 29.5 },
    'carne de ternera ecológica': { production: 20.0, transport_local: 0.15, transport_imported: 2.5, total_local: 20.15, total_imported: 22.5 },
    'carne de cerdo': { production: 12.1, transport_local: 0.12, transport_imported: 2.0, total_local: 12.22, total_imported: 14.1 },
    'cerdo ecológico': { production: 9.5, transport_local: 0.12, transport_imported: 2.0, total_local: 9.62, total_imported: 11.5 },
    'pollo': { production: 6.9, transport_local: 0.10, transport_imported: 1.8, total_local: 7.0, total_imported: 8.7 },
    'pollo ecológico': { production: 5.2, transport_local: 0.10, transport_imported: 1.8, total_local: 5.3, total_imported: 7.0 },
    'pescado (crianza)': { production: 5.1, transport_local: 0.08, transport_imported: 3.5, total_local: 5.18, total_imported: 8.6 },
    'pescado (salvaje)': { production: 2.9, transport_local: 0.08, transport_imported: 4.0, total_local: 2.98, total_imported: 6.9 },
    'huevos': { production: 4.8, transport_local: 0.06, transport_imported: 1.2, total_local: 4.86, total_imported: 6.0 },

    // LÁCTEOS
    'leche entera': { production: 2.5, transport_local: 0.08, transport_imported: 1.5, total_local: 2.58, total_imported: 4.0 },
    'leche ecológica': { production: 1.8, transport_local: 0.08, transport_imported: 1.5, total_local: 1.88, total_imported: 3.3 },
    'yogur natural': { production: 2.2, transport_local: 0.07, transport_imported: 1.4, total_local: 2.27, total_imported: 3.6 },
    'queso curado': { production: 13.5, transport_local: 0.10, transport_imported: 2.0, total_local: 13.6, total_imported: 15.5 },
    'queso fresco': { production: 8.9, transport_local: 0.08, transport_imported: 1.8, total_local: 8.98, total_imported: 10.7 },

    // FRUTAS
    'manzanas': { production: 0.5, transport_local: 0.009, transport_national: 0.03, transport_imported: 5.0, total_local: 0.51, total_imported: 35.5 },
    'manzanas ecológicas': { production: 0.2, transport_local: 0.009, transport_national: 0.03, transport_imported: 5.0, total_local: 0.21, total_imported: 35.2 },
    'plátanos': { production: 0.7, transport_imported: 5.5, total_imported: 6.2 },
    'fresas': { production: 1.0, transport_local: 0.015, transport_national: 0.04, transport_imported: 6.0, total_local: 1.02, total_imported: 47.0 },
    'aguacate': { production: 2.5, transport_imported: 7.0, total_imported: 9.5 },

    // VERDURAS
    'tomates': { production: 0.7, transport_local: 0.012, transport_national: 0.035, invernadero: 2.3, total_local: 0.71, total_invernadero: 3.0 },
    'lechugas': { production: 0.2, transport_local: 0.01, transport_national: 0.03, invernadero: 0.8, total_local: 0.21, total_invernadero: 1.0 },

    // CEREALES
    'pan blanco': { production: 0.9, transport_local: 0.05, transport_national: 0.08, total_local: 0.95, total_national: 0.98 },
    'arroz blanco': { production: 2.7, transport_local: 0.08, transport_national: 0.12, total_local: 2.78, total_national: 2.82 },

    // BEBIDAS
    'agua embotellada (plástico)': { production: 0.2, transport_local: 0.05, total_local: 0.40 },
    'café': { production: 4.9, transport_local: 0.20, total_local: 5.20 },
} as any;

export const CO2_FACTORS = {
    transport: {
        truck: 0.080, // Camión larga distancia 
        truck_regional: 0.062,
        ship: 0.015,
        plane: 0.500,
        local: 0.030,
        train: 0.022
    },
    // Default production factors as fallback
    production: {
        dairy: { conventional: 2.5, eco: 1.8 },
        produce: { conventional: 0.5, eco_local: 0.2, imported_air: 5.0 },
        meat: { conventional: 27.0, eco: 20.0 },
    }
};

export interface ImpactEquivalency {
    trees: number;
    carKm: number;
    ledHours: number;
    beefKg: number;
    trainKm: number;
}

export const calculateEquivalencies = (co2Kg: number): ImpactEquivalency => {
    return {
        trees: co2Kg * 0.2,
        carKm: co2Kg * 5,
        ledHours: co2Kg * 6,
        beefKg: co2Kg * 0.5,
        trainKm: co2Kg * 4.5,
    };
};

export const getSustainabilityLevel = (savedCo2Monthly: number) => {
    if (savedCo2Monthly > 500) return { name: 'Líder Verde', icon: '🏆', threshold: 500 };
    if (savedCo2Monthly > 250) return { name: 'Eco-Champion', icon: '🌳', threshold: 250 };
    if (savedCo2Monthly > 100) return { name: 'Comprometido', icon: '🌿', threshold: 100 };
    return { name: 'Iniciado', icon: '🌱', threshold: 0 };
};

export interface CO2CalculationResult {
    totalCo2: number;
    productionCo2: number;
    transportCo2: number;
    savedCo2: number;
    savingsPercentage: number;
}

/**
 * Calculates CO2 impact for a product purchase.
 * @param weightKg Weight of the product in kg
 * @param distanceKm Distance from origin in km
 * @param transportType 'truck' | 'ship' | 'plane' | 'local'
 * @param category 'dairy' | 'produce' | 'meat'
 * @param isEco Whether the product is eco-certified
 * @param isLocal Whether the product is locally sourced
 */
export const calculateProductImpact = (
    weightKg: number,
    distanceKm: number,
    transportType: 'truck' | 'ship' | 'plane' | 'local',
    category: 'dairy' | 'produce' | 'meat' | string,
    isEco: boolean,
    isLocal: boolean,
    productName?: string
): CO2CalculationResult => {

    // 1. Try to find product-specific data
    const normalizedName = (productName || '').toLowerCase();
    const specificData = PRODUCT_EMISSIONS[normalizedName];

    let productionFactor = 0;
    let transportFactor = CO2_FACTORS.transport[transportType] || CO2_FACTORS.transport.truck;

    if (specificData) {
        // Use specific production factor
        productionFactor = specificData.production;

        // Use specific transport factors if they align with the current transport type
        if (isLocal && specificData.transport_local) {
            transportFactor = specificData.transport_local;
        } else if (transportType === 'plane' && specificData.transport_imported) {
            transportFactor = specificData.transport_imported;
        }
    } else {
        // Fallback to category-based factors
        if (category === 'dairy') {
            productionFactor = isEco ? CO2_FACTORS.production.dairy.eco : CO2_FACTORS.production.dairy.conventional;
        } else if (category === 'produce') {
            if (transportType === 'plane') {
                productionFactor = CO2_FACTORS.production.produce.imported_air;
            } else {
                productionFactor = (isEco && isLocal) ? CO2_FACTORS.production.produce.eco_local : CO2_FACTORS.production.produce.conventional;
            }
        } else if (category === 'meat') {
            productionFactor = isEco ? CO2_FACTORS.production.meat.eco : CO2_FACTORS.production.meat.conventional;
        } else {
            // Global fallback
            productionFactor = 1.0;
        }
    }

    const productionCo2 = weightKg * productionFactor;
    const transportCo2 = weightKg * (distanceKm / 100) * transportFactor; // Factor is per 100? No, let's assume per kg.
    // User table: "kg CO2/kg" for production, and they have "CO2 TOTAL Local" which is production + local_trans.
    // They say "CO2 Transporte Local (kg CO2/kg)". This means it's ALREADY multiplied by some average distance?
    // Looking at the table: Ternera 27.0 production, 0.15 local transport, 27.15 total local.
    // So transport is per kg of product for the CATEGORY of distance (local vs imported).

    let actualTransportCo2 = 0;
    if (specificData) {
        if (isLocal) actualTransportCo2 = weightKg * (specificData.transport_local || 0.1);
        else if (transportType === 'plane') actualTransportCo2 = weightKg * (specificData.transport_imported || 2.0);
        else actualTransportCo2 = weightKg * (specificData.transport_national || 0.5);
    } else {
        actualTransportCo2 = weightKg * distanceKm * transportFactor;
    }

    const totalCo2 = productionCo2 + actualTransportCo2;

    // 3. Calculate Reference CO2 (Conventional Imported)
    let referenceProductionFactor = 0;
    if (category === 'meat') referenceProductionFactor = 27.0;
    else if (category === 'dairy') referenceProductionFactor = 2.5;
    else referenceProductionFactor = 1.0;

    const referenceTransport = weightKg * 1.5; // Average imported transport impact
    const referenceTotal = (weightKg * referenceProductionFactor) + referenceTransport;

    const savedCo2 = Math.max(0, referenceTotal - totalCo2);
    const savingsPercentage = referenceTotal > 0 ? (savedCo2 / referenceTotal) * 100 : 0;

    return {
        totalCo2,
        productionCo2,
        transportCo2: actualTransportCo2,
        savedCo2,
        savingsPercentage
    };
};

/**
 * Summarizes impact for a set of products.
 */
export const summarizeImpact = (products: any[]): {
    totalSavedCo2: number,
    topSavings: Array<{ name: string, savedCo2: number, category: string }>
} => {
    let totalSavedCo2 = 0;
    const stats = products.map((p: any) => {
        const impact = calculateProductImpact(
            p.unit_weight_kg || 1,
            p.distance_km || 0,
            p.transport_type || 'truck',
            p.product_category_impact || 'produce',
            p.certification === 'ecológico',
            (p.distance_km || 0) < 100,
            p.name
        );
        totalSavedCo2 += impact.savedCo2;
        return {
            name: p.name,
            savedCo2: impact.savedCo2,
            category: p.category || 'Varios'
        };
    }).sort((a, b) => b.savedCo2 - a.savedCo2);

    return {
        totalSavedCo2,
        topSavings: stats.slice(0, 5)
    };
};
