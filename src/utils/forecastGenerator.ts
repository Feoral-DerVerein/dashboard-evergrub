import { db } from "@/lib/firebase";
import { collection, query, where, getDocs, doc, writeBatch } from "firebase/firestore";

/**
 * Generates synthetic forecasts for all products based on their sales history.
 * Solves the "Cold Start" problem for demos where no backend AI is running.
 */
export const generateClientSideForecasts = async (userId: string) => {
    console.log("🚀 Starting Client-Side Forecast Generation...");

    // 1. Fetch all sales
    const salesQ = query(collection(db, 'sales'), where('tenant_id', '==', userId));
    const salesSnapshot = await getDocs(salesQ);

    if (salesSnapshot.empty) {
        console.warn("⚠️ No sales found to generate forecasts.");
        return 0;
    }

    // 2. Group by Product
    const productSales: Record<string, number[]> = {};

    salesSnapshot.docs.forEach(doc => {
        const data = doc.data();
        // Handle both nested items array and flat structure
        if (data.items && Array.isArray(data.items)) {
            data.items.forEach((item: any) => {
                const name = item.name || item.product_name;
                if (!name) return;

                if (!productSales[name]) productSales[name] = [];
                // Push quantity or 1
                productSales[name].push(Number(item.quantity || 1));
            });
        }
    });

    // 3. Generate Forecasts per Product (Moving Average + Noise)
    const batch = writeBatch(db);
    let count = 0;
    const today = new Date(); // Feb 2026 in simulation

    Object.entries(productSales).forEach(([productName, quantities]) => {
        // Calculate Avg Daily Sales
        const totalSold = quantities.reduce((a, b) => a + b, 0);
        const avgDaily = Math.max(0.5, totalSold / 30); // Assume 30 days history approx

        // Generate 7 days future predictions
        const predictions = [];
        for (let i = 1; i <= 7; i++) {
            const date = new Date(today);
            date.setDate(date.getDate() + i);

            // Random variation +/- 20%
            const noise = 0.8 + Math.random() * 0.4;
            const predictedVal = Math.round(avgDaily * noise * 10) / 10;

            predictions.push({
                date: date.toISOString(),
                predicted_units: predictedVal,
                lower_bound: Math.max(0, predictedVal * 0.8),
                upper_bound: predictedVal * 1.2,
                product_name: productName
            });
        }

        // Create Forecast Document (Schema matching timesFmService)
        // We use a deterministic ID based on product name to avoid duplicates
        const safeId = productName.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
        const forecastRef = doc(db, 'forecasts', `${userId}_${safeId}`);

        batch.set(forecastRef, {
            tenant_id: userId,
            product_name: productName,
            name: productName,
            generated_at: new Date().toISOString(),
            source: 'client_side_simulation',
            predictions: predictions,
            valid_start_date: today.toISOString()
        });

        count++;
    });

    // 4. Commit
    await batch.commit();
    console.log(`✅ Generated forecasts for ${count} products.`);
    return count;
};
