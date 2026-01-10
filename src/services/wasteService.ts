import { db } from '@/lib/firebase';
import { collection, addDoc, getDocs, query, where, orderBy, updateDoc, doc, Timestamp } from 'firebase/firestore';

export interface WasteRecord {
    id?: string;
    date: Date;
    weight_kg: number;
    type: 'organic' | 'packaging' | 'other';
    reason: string;
    destination: string; // Critical for Ley 1/2025 (Hierarchy)
    notes?: string;
    productId?: string;
    productName?: string;
}

/**
 * WasteService - Manages food waste and loss tracking
 * 
 * @class WasteService
 * 
 * @description
 * Handles CRUD operations for waste records and generates statistics
 * for compliance reporting (Ley 1/2025).
 * 
 * @responsibilities
 * - Create and track waste records
 * - Calculate waste statistics by period
 * - Support compliance reporting
 * 
 * @firebaseCollections
 * - `/users/{userId}/waste_records` - User-specific waste records
 * 
 * @example
 * ```typescript
 * import { wasteService } from '@/services/wasteService';
 * 
 * // Record waste
 * await wasteService.createWasteRecord({
 *   reason: 'Caducidad',
 *   product_name: 'Yogurt',
 *   kg: 5.2,
 *   destination: 'Compost'
 * }, userId);
 * 
 * // Get stats
 * const stats = await wasteService.getWasteStats(userId);
 * console.log(`Total: ${stats.totalKg} kg`);
 * ```
 */
class WasteService {
    /**
     * Create a new waste record
     */
    async createWasteRecord(userId: string, record: Omit<WasteRecord, 'id'>): Promise<string> {
        try {
            const wasteRef = collection(db, 'users', userId, 'waste_records');

            const docRef = await addDoc(wasteRef, {
                ...record,
                date: Timestamp.fromDate(record.date),
                createdAt: Timestamp.now(),
            });

            console.log('✅ Waste record created:', docRef.id);
            return docRef.id;
        } catch (error) {
            console.error('❌ Error creating waste record:', error);
            throw error;
        }
    }

    /**
     * Get all waste records for a user
     */
    async getWasteRecords(userId: string, filters?: {
        startDate?: Date;
        endDate?: Date;
        type?: WasteRecord['type'];
    }): Promise<WasteRecord[]> {
        try {
            const wasteRef = collection(db, 'users', userId, 'waste_records');
            let q = query(wasteRef, orderBy('date', 'desc'));

            if (filters?.type) {
                q = query(q, where('type', '==', filters.type));
            }

            if (filters?.startDate) {
                q = query(q, where('date', '>=', Timestamp.fromDate(filters.startDate)));
            }

            if (filters?.endDate) {
                q = query(q, where('date', '<=', Timestamp.fromDate(filters.endDate)));
            }

            const snapshot = await getDocs(q);

            return snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
                date: doc.data().date.toDate(),
            })) as WasteRecord[];
        } catch (error) {
            console.error('❌ Error fetching waste records:', error);
            throw error;
        }
    }

    /**
     * Get waste statistics for metrics
     */
    async getWasteStats(userId: string, startDate?: Date, endDate?: Date): Promise<{
        totalWeight: number;
        breakdown: { type: string; weight: number; count: number }[];
        monthOverMonth: number; // percentage change
    }> {
        try {
            const records = await this.getWasteRecords(userId, { startDate, endDate });

            const totalWeight = records.reduce((sum, r) => sum + r.weight_kg, 0);

            // Group by type
            const typeMap = new Map<string, { weight: number; count: number }>();
            records.forEach(r => {
                const current = typeMap.get(r.type) || { weight: 0, count: 0 };
                typeMap.set(r.type, {
                    weight: current.weight + r.weight_kg,
                    count: current.count + 1,
                });
            });

            const breakdown = Array.from(typeMap.entries()).map(([type, data]) => ({
                type,
                weight: data.weight,
                count: data.count,
            }));

            // Calculate month-over-month change
            // TODO: Implement comparison with previous period
            const monthOverMonth = 0;

            return {
                totalWeight,
                breakdown,
                monthOverMonth,
            };
        } catch (error) {
            console.error('❌ Error getting waste stats:', error);
            throw error;
        }
    }
}

export const wasteService = new WasteService();
