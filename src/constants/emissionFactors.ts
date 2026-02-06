/**
 * CO₂ Emission Factors by Product Category
 * 
 * These factors represent kg of CO₂ equivalent emitted per kg of food product
 * wasted. Used for accurate ESG (Environmental, Social, Governance) reporting.
 * 
 * Sources: FAO, Our World in Data
 * 
 * @example
 * const co2Saved = wastedKg * EMISSION_FACTORS[category];
 */

export const EMISSION_FACTORS: Record<string, number> = {
    // Carnes
    'carne_vacuno': 60.0,
    'beef': 60.0,
    'carne': 60.0,
    'vacuno': 60.0,

    // Lácteos
    'lacteos': 21.0,
    'quesos': 21.0,
    'dairy': 21.0,
    'yogur': 21.0,
    'leche': 21.0,

    // Aves
    'pollo': 6.0,
    'pavo': 6.0,
    'aves': 6.0,
    'chicken': 6.0,
    'turkey': 6.0,

    // Pescado
    'pescado': 5.0,
    'fish': 5.0,
    'marisco': 5.0,
    'seafood': 5.0,

    // Huevos
    'huevos': 4.5,
    'eggs': 4.5,

    // Arroz
    'arroz': 4.0,
    'rice': 4.0,

    // Pan y bollería
    'pan': 1.5,
    'bread': 1.5,
    'bolleria': 1.5,
    'bakery': 1.5,
    'pasteleria': 1.5,

    // Frutas y Verduras
    'frutas': 0.7,
    'verduras': 0.7,
    'vegetables': 0.7,
    'fruits': 0.7,
    'hortalizas': 0.7,

    // Default fallback (average)
    'default': 2.5,
    'otros': 2.5,
    'other': 2.5,
};

/**
 * Get emission factor for a product category
 * @param category Product category name (case-insensitive)
 * @returns CO₂ emission factor in kg CO₂e per kg of product
 */
export function getEmissionFactor(category: string | undefined): number {
    if (!category) return EMISSION_FACTORS.default;

    const normalized = category.toLowerCase().trim();

    // Direct match
    if (EMISSION_FACTORS[normalized]) {
        return EMISSION_FACTORS[normalized];
    }

    // Partial match (e.g., "Carnes Rojas" matches "carne")
    for (const [key, factor] of Object.entries(EMISSION_FACTORS)) {
        if (normalized.includes(key) || key.includes(normalized)) {
            return factor;
        }
    }

    // Fallback to default
    return EMISSION_FACTORS.default;
}

/**
 * Calculate CO₂ saved from prevented food waste
 * @param items Array of {kg: number, category: string}
 * @returns Total kg of CO₂e saved
 */
export function calculateCO2Savings(items: Array<{ kg: number, category?: string }>): number {
    return items.reduce((total, item) => {
        const factor = getEmissionFactor(item.category);
        return total + (item.kg * factor);
    }, 0);
}
