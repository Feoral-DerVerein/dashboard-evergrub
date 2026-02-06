import { SKUState, PrimeREvent, ProbabilisticBatch } from './types';

/**
 * PRIME-R: Probabilistic Inference for Management of Expiration - Research Engine
 * 
 * This engine manages the state of inventory as probability distributions
 * rather than exact integers.
 */
class PrimeREngine {

    /**
     * Ingests a POS event and updates the probabilistic state.
     * "Evento: Venta" -> Consumes probability from oldest tail (Statistical FIFO)
     */
    processEvent(currentState: SKUState, event: PrimeREvent): SKUState {
        switch (event.type) {
            case 'SALE':
                return this.handleSale(currentState, event.quantity || 1);
            case 'RECEIPT':
                return this.handleReceipt(currentState, event);
            case 'TIME_STEP':
                return this.applyTimeStep(currentState);
            default:
                return currentState;
        }
    }

    /**
     * Implements: A_i(t) <- A_i(t) - q * max(A_i(t))
     * Removes mass from the oldest implied batches first.
     */
    private handleSale(state: SKUState, quantity: number): SKUState {
        // Logic to reduce weight from oldest batches (w_k)
        // proportional to their probability of being picked
        const sortedBatches = [...state.batches].sort((a, b) => a.entryDate.getTime() - b.entryDate.getTime());

        let remainingQty = quantity;
        const updatedBatches = sortedBatches.map(batch => {
            if (remainingQty <= 0) return batch;

            const taken = Math.min(batch.weight, remainingQty);
            remainingQty -= taken;
            return { ...batch, weight: batch.weight - taken };
        }).filter(b => b.weight > 0); // Remove empty probability masses

        return {
            ...state,
            batches: updatedBatches,
            totalStockEstimated: state.totalStockEstimated - quantity,
            lastUpdated: new Date()
        };
    }

    /* 
     * Evento: Entrada Implícita (Receipt)
     * Adds mass to A_i(t) at age 0.
     */
    private handleReceipt(state: SKUState, event: PrimeREvent): SKUState {
        const qty = event.quantity || 1;
        const newBatch: ProbabilisticBatch = {
            id: `batch_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
            entryDate: event.timestamp,
            weight: qty,
            // Default parameters (in a real system, these evolve via Bayesian updates)
            initialMeanLife: 15, // e.g., 15 days average shelf life
            variance: 2 // e.g., +/- 2 days variance
        };

        return {
            ...state,
            batches: [...state.batches, newBatch],
            totalStockEstimated: state.totalStockEstimated + qty,
            lastUpdated: new Date()
        };
    }

    private applyTimeStep(state: SKUState): SKUState {
        // In this discrete model, "shifting" distributions is implicit by comparing entryDate vs Now.
        // We just recalculate risk on read.
        return {
            ...state,
            lastUpdated: new Date()
        };
    }

    /**
     * Calculate Risk Index S_i = R_i * V_i * U_i
     * R_i integrates the probability of expiration for all active batches.
     */
    calculateRisk(state: SKUState, unitPrice: number): number {
        const now = new Date().getTime();
        const riskTotal = state.batches.reduce((sum, batch) => {
            // Days elapsed since entry
            const t = (now - batch.entryDate.getTime()) / (1000 * 60 * 60 * 24);

            // Probability that shelf life T < t (has it expired?)
            // Using Cumulative Distribution Function (CDF) of LogNormal or Normal.
            // Simplification: Normal Distribution for MVP.
            const pExpired = this.cumulativeNormal(t, batch.initialMeanLife, Math.sqrt(batch.variance));

            return sum + (batch.weight * pExpired);
        }, 0);

        // Risk Index: Expected Money Wasted
        return riskTotal * unitPrice;
    }

    /**
     * Approximation of CDF for Normal Distribution
     */
    private cumulativeNormal(x: number, mean: number, stdDev: number): number {
        const z = (x - mean) / stdDev;
        // Error function approximation
        if (z < -5.0) return 0.0;
        if (z > 5.0) return 1.0;

        // Constants for approx
        const p = 0.3275911;
        const a1 = 0.254829592;
        const a2 = -0.284496736;
        const a3 = 1.421413741;
        const a4 = -1.453152027;
        const a5 = 1.061405429;

        const sign = (z < 0) ? -1 : 1;
        const absZ = Math.abs(z);

        const t = 1.0 / (1.0 + p * absZ);
        const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-z * z);

        return 0.5 * (1.0 + sign * y);
    }
}

export const primeREngine = new PrimeREngine();
