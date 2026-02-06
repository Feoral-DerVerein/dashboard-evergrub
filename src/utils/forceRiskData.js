
import { db, auth } from '../lib/firebase';
import { collection, query, where, getDocs, updateDoc, doc } from 'firebase/firestore';

export async function forceRiskData() {
    const user = auth.currentUser;
    if (!user) {
        console.error("❌ No active user found. Please log in.");
        return;
    }

    console.log(`🧪 Forcing RISK data for user: ${user.uid}...`);

    try {
        const q = query(collection(db, 'products'), where('tenant_id', '==', user.uid));
        const snapshot = await getDocs(q);

        if (snapshot.empty) {
            console.log("❌ No products found.");
            return;
        }

        const products = snapshot.docs;
        console.log(`📦 Found ${products.length} products. Modifying top 5 for risk...`);

        // Select first 5 products to put at risk
        const targetProducts = products.slice(0, 5);
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1); // Expire tomorrow

        const updates = targetProducts.map(d => {
            console.log(`⚠️ Setting RISKY expiry for: ${d.data().name}`);
            return updateDoc(doc(db, 'products', d.id), {
                expiration_date: tomorrow.toISOString(),
                stock_quantity: 50 // Ensure high stock so it shows as waste risk
            });
        });

        await Promise.all(updates);
        console.log("✅ Successfully updated 5 products to expire tomorrow.");
        alert("Datos de riesgo inyectados. Recarga la página para ver la tarjeta de 'Waste Prediction'.");

    } catch (error) {
        console.error("❌ Error forcing risk:", error);
    }
}
window.forceRiskData = forceRiskData;
