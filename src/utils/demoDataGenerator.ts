import { db } from '@/lib/firebase';
import { collection, writeBatch, doc } from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';

export interface DemoProduct {
    name: string;
    category: string;
    price: number;
    baseVolume: number; // Avg daily sales
    seasonality: 'summer' | 'winter' | 'stable' | 'weekend';
}

const DEMO_PRODUCTS: DemoProduct[] = [
    { name: 'Pan Rústico', category: 'Bakery', price: 1.20, baseVolume: 45, seasonality: 'weekend' },
    { name: 'Croissant Mantequilla', category: 'Bakery', price: 1.50, baseVolume: 30, seasonality: 'weekend' },
    { name: 'Leche Entera 1L', category: 'Dairy', price: 0.95, baseVolume: 20, seasonality: 'stable' },
    { name: 'Huevos Camperos (6u)', category: 'Dairy', price: 2.10, baseVolume: 15, seasonality: 'weekend' },
    { name: 'Zumo de Naranja Natural', category: 'Drinks', price: 3.50, baseVolume: 25, seasonality: 'summer' },
    { name: 'Café Latte', category: 'Coffee', price: 2.80, baseVolume: 60, seasonality: 'winter' },
    { name: 'Ensalada César', category: 'Fresh Food', price: 4.95, baseVolume: 18, seasonality: 'summer' },
    { name: 'Sandwich Mixto', category: 'Fresh Food', price: 3.20, baseVolume: 22, seasonality: 'stable' },
    { name: 'Muffins de Arándanos', category: 'Bakery', price: 1.80, baseVolume: 12, seasonality: 'stable' },
    { name: 'Agua Mineral 500ml', category: 'Drinks', price: 1.00, baseVolume: 40, seasonality: 'summer' }
];

export const generateDemoData = async (userId: string, onProgress: (msg: string) => void): Promise<number> => {
    if (!userId) throw new Error('User ID required');

    const batchSize = 450; // Firestore limit is 500
    const totalBatches = 0;
    let totalDocs = 0;

    // 1. Generate dates for last 365 days
    const today = new Date();
    const dates: Date[] = [];
    for (let i = 365; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        dates.push(d);
    }

    // 2. Prepare Operations
    const operations: any[] = [];

    onProgress(`Generando datos para ${DEMO_PRODUCTS.length} productos durante 365 días...`);

    dates.forEach(date => {
        // Determine multipliers
        const isWeekend = date.getDay() === 0 || date.getDay() === 6;
        const month = date.getMonth(); // 0-11
        const isSummer = month >= 5 && month <= 8; // Jun-Sep
        const isWinter = month === 11 || month <= 1; // Dec-Feb

        // Simulate varying traffic per day
        const dailyTrafficMultiplier = 0.8 + Math.random() * 0.4; // 0.8 - 1.2

        // For each product, maybe generate a sale (aggregated daily)
        DEMO_PRODUCTS.forEach(product => {
            let volume = product.baseVolume * dailyTrafficMultiplier;

            // Apply Seasonality
            if (product.seasonality === 'weekend' && isWeekend) volume *= 1.5;
            if (product.seasonality === 'summer' && isSummer) volume *= 1.3;
            if (product.seasonality === 'winter' && isWinter) volume *= 1.3;

            // Random noise
            volume = Math.round(volume * (0.9 + Math.random() * 0.2));

            if (volume > 0) {
                const saleId = uuidv4();
                operations.push({
                    id: saleId,
                    data: {
                        sale_id: saleId,
                        tenant_id: userId,
                        sale_date: date.toISOString().split('T')[0], // YYYY-MM-DD
                        created_at: date.toISOString(),
                        total_price: Number((volume * product.price).toFixed(2)),
                        channel: 'store',
                        payment_method: Math.random() > 0.6 ? 'card' : 'cash',
                        items: [
                            {
                                product_id: product.name.replace(/\s+/g, '-').toLowerCase(),
                                name: product.name,
                                category: product.category,
                                quantity: volume,
                                unit_price: product.price,
                                total: Number((volume * product.price).toFixed(2))
                            }
                        ]
                    }
                });
            }
        });
    });

    // 3. Commit in Batches
    const chunks = [];
    for (let i = 0; i < operations.length; i += batchSize) {
        chunks.push(operations.slice(i, i + batchSize));
    }

    onProgress(`Subiendo ${operations.length} registros en ${chunks.length} lotes...`);

    for (let i = 0; i < chunks.length; i++) {
        const batch = writeBatch(db);
        chunks[i].forEach(op => {
            const ref = doc(db, 'sales', op.id);
            batch.set(ref, op.data);
        });
        await batch.commit();
        totalDocs += chunks[i].length;
        onProgress(`Progreso: ${(i / chunks.length * 100).toFixed(0)}%`);
    }

    return totalDocs;
};
