/**
 * LightGBM Forecast Seeder
 * Seeds the `lightgbm_forecasts/demo-user` document in Firestore
 * with pre-computed forecast data for the 30 real Ametller products.
 */
import { db } from '@/lib/firebase';
import { doc, setDoc } from 'firebase/firestore';

// Helper to build a weekly history + 14-day forecast for a product
export function buildProductForecast(baseVal: number, rmse: number, trend: number = 0) {
    const today = new Date();
    
    const historical = [];
    const dates = [];
    // 14 weeks of history, ending yesterday
    for (let i = 14; i > 0; i--) {
        const d = new Date(today);
        d.setDate(today.getDate() - (i * 7));
        dates.push(d.toISOString().split('T')[0]);
    }

    dates.forEach((d, i) => {
        const noise = (Math.random() - 0.5) * rmse * 2;
        historical.push({ date_str: d, value: Math.max(1, Math.round((baseVal + trend * i + noise) * 10) / 10) });
    });

    const forecast = [];
    const forecastDates = [];
    // 14 days of forecast starting today
    for (let i = 0; i < 14; i++) {
        const d = new Date(today);
        d.setDate(today.getDate() + i);
        forecastDates.push(d.toISOString().split('T')[0]);
    }

    const lastVal = baseVal + trend * 14;
    forecastDates.forEach(d => {
        const noise = (Math.random() - 0.5) * rmse;
        forecast.push({ date_str: d, Ventas_Pred: Math.max(0.5, Math.round((lastVal + noise) * 10) / 10) });
    });

    return { rmse, historical, forecast };
}

const FORECAST_DATA: Record<string, any> = {
    // --- Produce ---
    "Tomates rama": buildProductForecast(24, 3.2, 0.3),
    "Fresas bandeja 500g": buildProductForecast(19, 4.1, 0.5),
    "Melocotones bolsa 1kg": buildProductForecast(15, 3.8, 0.2),
    "Espinacas bolsa 300g": buildProductForecast(28, 2.9, 0.1),
    "Alcachofas bandeja x4": buildProductForecast(12, 2.4, -0.1),
    "Lechugas mesclun 150g": buildProductForecast(35, 3.5, 0.4),
    "Cerezas bolsa 500g": buildProductForecast(10, 4.5, 0.8),
    "Calçots bandeja x6": buildProductForecast(8, 2.1, -0.2),
    "Tomates cherry ecológicos 250g": buildProductForecast(20, 3.0, 0.4),
    // --- Lácteos ---
    "Yogur natural 500g": buildProductForecast(40, 4.5, 0.5),
    "Kéfir de vaca 500ml": buildProductForecast(18, 3.8, 0.3),
    "Queso tierno 250g": buildProductForecast(14, 4.0, 0.2),
    "Huevos camperos docena": buildProductForecast(55, 6.2, 0.6),
    "Leche ecológica entera 1L": buildProductForecast(62, 7.5, 0.8),
    // --- Platos preparados ---
    "Canelones carne asada x4": buildProductForecast(22, 3.1, 0.3),
    "Canelones boletus x4": buildProductForecast(18, 2.8, 0.2),
    "Canelones jamón ibérico x4": buildProductForecast(15, 2.5, 0.1),
    "Tortilla de alcachofa 400g": buildProductForecast(25, 3.3, 0.4),
    "Croquetas calçot x8": buildProductForecast(30, 4.0, 0.5),
    // --- Panadería ---
    "Pan artesano hogaza 500g": buildProductForecast(45, 5.5, 0.3),
    "Bizcocho zanahoria sin gluten": buildProductForecast(12, 2.2, 0.1),
    "Galletas avena artesanas 200g": buildProductForecast(16, 2.8, 0.2),
    // --- Despensa ---
    "Aceite oliva virgen extra 500ml": buildProductForecast(20, 3.5, 0.1),
    "Crema de almendra 250g": buildProductForecast(9, 1.8, 0.1),
    "Mermelada fresa artesana 250g": buildProductForecast(11, 2.0, 0.2),
    "Miel milflores 500g": buildProductForecast(8, 1.5, 0.1),
    // --- Cárnicos ---
    "Pechuga pollo fileteada 400g": buildProductForecast(38, 4.8, 0.5),
    "Longaniza artesana 200g": buildProductForecast(24, 3.2, 0.3),
    // --- Pescado ---
    "Lubina entera fresca 400g": buildProductForecast(14, 3.0, 0.2),
    // --- Bebidas ---
    "Zumo naranja fresco 1L": buildProductForecast(32, 4.2, 0.6),
};

export async function seedLightGBMForecasts(): Promise<boolean> {
    try {
        const payload = {
            updated_at: new Date().toISOString(),
            products: FORECAST_DATA,
            summary: `Daily forecast for ${Object.keys(FORECAST_DATA).length} Ametller products. 14 weeks history + 14 days forecast.`
        };

        await setDoc(doc(db, "lightgbm_forecasts", "demo-user"), payload);
        console.log("✅ LightGBM forecast data seeded:", Object.keys(FORECAST_DATA).join(', '));
        return true;
    } catch (error) {
        console.error("❌ Error seeding LightGBM data:", error);
        return false;
    }
}

export { FORECAST_DATA };
