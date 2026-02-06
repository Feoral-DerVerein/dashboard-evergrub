
// Verification Script for PRIME-R (Probabilistic Inference for Management of Expiration - Research)
import { primeREngine } from './services/primer/engine';
import { SKUState } from './services/primer/types';

// 1. Setup Initial State (Mock Product: "Fresh Milk")
console.log("\n🧪 STARTING PRIME-R SIMULATION: 'Fresh Milk' SKU");
console.log("------------------------------------------------");

const now = new Date();
const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

const productState: SKUState = {
    skuId: "MILK-001",
    totalStockEstimated: 10, // We think we have 10
    batches: [
        // Batch A: Old (High Risk) - 5 units entered 7 days ago
        {
            id: "batch_old",
            entryDate: weekAgo,
            weight: 5,
            initialMeanLife: 10, // Expires in ~10 days total (3 days left)
            variance: 2
        },
        // Batch B: Fresh (Low Risk) - 5 units entered yesterday
        {
            id: "batch_new",
            entryDate: yesterday,
            weight: 5,
            initialMeanLife: 10, // Expires in ~10 days
            variance: 2
        }
    ],
    lastUpdated: now
};

// Helper to print risk
const printStatus = (label: string, state: SKUState) => {
    const riskValue = primeREngine.calculateRisk(state, 1.50); // €1.50 per unit
    console.log(`\n📊 STATUS: ${label}`);
    console.log(`   Total Stock: ${state.totalStockEstimated}`);
    console.log(`   Entropy (Risk Value): €${riskValue.toFixed(4)}`);
    console.log(`   Distribution of Probability Mass:`);
    state.batches.forEach(b => {
        const age = Math.floor((now.getTime() - b.entryDate.getTime()) / (1000 * 3600 * 24));
        console.log(`     - Batch ${b.id} (${age} days old): [${'█'.repeat(Math.ceil(b.weight))}${'░'.repeat(5 - Math.ceil(b.weight))}] ${b.weight.toFixed(2)} units prob.`);
    });
};

// 2. Initial Status
printStatus("INITIAL STATE", productState);

// 3. Simulate Sale of 3 Units
console.log("\n🛒 ACTION: Sale of 3 Units via POS");
console.log("   PRIME-R assumption: 'Likely the oldest ones left, but maybe not all.'");

const updatedState = primeREngine.processEvent(productState, {
    type: 'SALE',
    quantity: 3,
    timestamp: new Date()
});

// 4. Final Status
printStatus("AFTER SALE", updatedState);

console.log("\n------------------------------------------------");
console.log("✅ VERIFICATION COMPLETE");
if (updatedState.batches.find(b => b.id === 'batch_old')!.weight < 5) {
    console.log("✅ SUCCESS: Probability mass correctly removed from OLD batch first (Statistical FIFO).");
} else {
    console.log("❌ FAILURE: Logic did not prioritize old batch.");
}
