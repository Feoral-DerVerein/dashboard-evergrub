import { db } from '@/lib/firebase';
import {
    collection,
    addDoc,
    query,
    where,
    getDocs,
    orderBy,
    doc,
    updateDoc
} from 'firebase/firestore';

export interface LegalDocument {
    id: string;
    tenant_id: string;
    document_type: string;
    status: 'generating' | 'completed' | 'failed';
    period_start: string;
    period_end: string;
    generated_at: string;
    url?: string;
}

export interface TrainingSession {
    id: string;
    tenant_id: string;
    date: string;
    topic: string;
    attendees: number;
    evidence_url?: string;
    created_at: string;
}

export interface WasteEntry {
    id: string;
    tenant_id: string;
    date: string;
    product: string;
    kg: string;
    reason: string;
    destination: string;
    created_at: string;
}

export class ComplianceService {

    async getDocuments(userId: string): Promise<LegalDocument[]> {
        try {
            const q = query(
                collection(db, "legal_documents"),
                where("tenant_id", "==", userId),
                orderBy("generated_at", "desc")
            );
            const snapshot = await getDocs(q);
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as LegalDocument));
        } catch (error) {
            console.error("Error fetching legal documents:", error);
            return [];
        }
    }

    async generatePlan(userId: string): Promise<void> {
        try {
            // In a real app, this might trigger a Cloud Function.
            // For now, we simulate creating a pending document.
            await addDoc(collection(db, "legal_documents"), {
                tenant_id: userId,
                document_type: 'prevention_plan',
                status: 'generating',
                period_start: new Date().toISOString(),
                period_end: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString(),
                generated_at: new Date().toISOString()
            });
            // Simulate completion after delay (handled by Function or client update for demo)
            // For this migration demo, we might want to manually update it or rely on subscription
        } catch (error) {
            console.error("Error generating plan:", error);
            throw error;
        }
    }

    async getTrainingSessions(userId: string): Promise<TrainingSession[]> {
        try {
            const q = query(
                collection(db, "training_sessions"),
                where("tenant_id", "==", userId),
                orderBy("created_at", "desc")
            );
            const snapshot = await getDocs(q);
            const sessions = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as TrainingSession));

            return sessions;
        } catch (error) {
            console.error("Error fetching training sessions:", error);
            return [];
        }
    }

    async updateTrainingSession(sessionId: string, data: Partial<TrainingSession>): Promise<void> {
        try {
            const docRef = doc(db, "training_sessions", sessionId);
            await updateDoc(docRef, data);
        } catch (error) {
            console.error("Error updating training session:", error);
            throw error;
        }
    }

    async addTrainingSession(session: Omit<TrainingSession, 'id'>): Promise<string> {
        try {
            const trainingRef = collection(db, 'training_sessions');
            const docRef = await addDoc(trainingRef, session);
            return docRef.id;
        } catch (error) {
            console.error("Error adding training session:", error);
            throw error;
        }
    }

    async getWasteEntries(userId: string): Promise<WasteEntry[]> {
        try {
            const q = query(
                collection(db, "waste_logs"),
                where("tenant_id", "==", userId)
            );
            const snapshot = await getDocs(q);
            const entries = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as WasteEntry));

            // Sort in memory to avoid Firestore Composite Index requirement
            return entries.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        } catch (error) {
            console.error("Error fetching waste entries:", error);
            return [];
        }
    }

    async addWasteEntry(entry: Omit<WasteEntry, 'id' | 'created_at'>): Promise<void> {
        try {
            await addDoc(collection(db, "waste_logs"), {
                ...entry,
                created_at: new Date().toISOString()
            });
        } catch (error) {
            console.error("Error adding waste entry:", error);
            throw error;
        }
    }
}

export const complianceService = new ComplianceService();
