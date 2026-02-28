export interface User {
    id: string;
    email: string;
    name?: string;
    role?: string;
}

export interface Donation {
    id: string;
    tenant_id: string;
    product_id?: number | null;
    quantity: number;
    ngo: string;
    pickup_time?: string | null;
    status: 'pending' | 'accepted' | 'rejected' | 'picked_up' | 'completed' | 'scheduled' | 'external_handoff';
    observations?: string | null;
    document_url?: string;
    expiration_date?: string | null;
    value_eur?: number;
    kg?: number;
    evidence_name?: string;
    created_at: string;
    updated_at: string;
    // New Availability Signaling Fields
    action_type?: 'early_proposal' | 'conditional_donation';
    availability_start?: string;
    availability_end?: string;
    storage_conditions?: 'dry' | 'cold' | 'frozen';
    destination_type?: 'auto_fesbal' | 'local_suggestion';
    batch_id?: string | null;
}

export interface CreateDonationDTO {
    product_id?: string | number | null;
    quantity: number;
    ngo: string;
    pickup_time?: string;
    observations?: string;
    expiration_date?: string;
    value_eur?: number;
    kg?: number;
    evidence_name?: string;
    created_at?: string;
    // New Availability Signaling Fields
    action_type?: 'early_proposal' | 'conditional_donation';
    availability_start?: string;
    availability_end?: string;
    storage_conditions?: 'dry' | 'cold' | 'frozen';
    destination_type?: 'auto_fesbal' | 'local_suggestion';
}

export interface IDonationService {
    createProposal(data: CreateDonationDTO, userId: string): Promise<Donation>;
    getPendingProposals(userId: string): Promise<Donation[]>;
    getHistory(userId: string): Promise<Donation[]>;
    scheduleDonation(candidateId: number, data: CreateDonationDTO, userId: string): Promise<Donation>;
    getNgos(userId: string): Promise<any[]>;
    getCandidates(userId: string): Promise<any[]>;
    createNgo(data: any, userId: string): Promise<boolean>;
    markAsReady(id: string): Promise<boolean>;
    updateProposal(id: string, updates: Partial<Donation>): Promise<void>;
    updateNgo(id: string, updates: Partial<any>): Promise<void>;
}



