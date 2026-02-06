export interface ProbabilisticBatch {
    id: string; // Implicit ID
    entryDate: Date; // Tau_k
    weight: number; // w_k (quantity probability mass)
    initialMeanLife: number; // mu_i
    variance: number; // sigma_i
}

export interface SKUState {
    productId: string;
    totalStockEstimated: number;
    batches: ProbabilisticBatch[]; // The distribution A_i(t)
    riskIndex: number; // S_i
    lastUpdated: Date;
}

export interface PrimeREvent {
    type: 'SALE' | 'RECEIPT' | 'WASTE_OBSERVATION' | 'TIME_STEP';
    skuId: string;
    quantity?: number; // for SALE/RECEIPT
    actualExpiryDate?: Date; // for WASTE_OBSERVATION feedback
    timestamp: Date;
}
