import { db } from '@/lib/firebase';
import { collection, addDoc, getDocs, query, where, orderBy, updateDoc, doc, Timestamp } from 'firebase/firestore';

export interface TrainingRecord {
    id?: string;
    date: Date;
    topic: string;
    attendees: string[];
    duration_hours: number;
    instructor: string;
    evidence_url?: string;
    notes?: string;
}

/**
 * TrainingService - Employee training records management
 * 
 * @class TrainingService
 * 
 * @description
 * Manages employee training records for food safety and waste management compliance.
 * Required by Ley 1/2025 for proper food handling certification.
 * 
 * @responsibilities
 * - Create and track training records
 * - Upload training certificates/evidence
 * - Calculate annual training statistics
 * - Support compliance audits
 * 
 * @firebaseCollections
 * - `/users/{userId}/training_records` - Training records per user
 * 
 * @example
 * ```typescript
 * import { trainingService } from '@/services/trainingService';
 * 
 * // Create training record
 * await trainingService.createTrainingRecord({
 *   employee_name: 'Juan Pérez',
 *   course_name: 'Manipulación de Alimentos',
 *   duration_hours: 8,
 *   completion_date: '2026-01-05'
 * }, userId);
 * 
 * // Get annual stats
 * const stats = await trainingService.getAnnualStats(userId);
 * console.log(`Total hours: ${stats.totalHours}`);
 * ```
 */
class TrainingService {
    /**
     * Create a new training record
     */
    async createTrainingRecord(userId: string, record: Omit<TrainingRecord, 'id'>): Promise<string> {
        try {
            const trainingRef = collection(db, 'users', userId, 'training_records');

            const docRef = await addDoc(trainingRef, {
                ...record,
                date: Timestamp.fromDate(record.date),
                createdAt: Timestamp.now(),
            });

            console.log('✅ Training record created:', docRef.id);
            return docRef.id;
        } catch (error) {
            console.error('❌ Error creating training record:', error);
            throw error;
        }
    }

    /**
     * Get all training records for a user
     */
    async getTrainingRecords(userId: string): Promise<TrainingRecord[]> {
        try {
            const trainingRef = collection(db, 'users', userId, 'training_records');
            const q = query(trainingRef, orderBy('date', 'desc'));

            const snapshot = await getDocs(q);

            return snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
                date: doc.data().date.toDate(),
            })) as TrainingRecord[];
        } catch (error) {
            console.error('❌ Error fetching training records:', error);
            throw error;
        }
    }

    /**
     * Update training record (e.g., add evidence)
     */
    async updateTrainingRecord(userId: string, recordId: string, updates: Partial<TrainingRecord>): Promise<void> {
        try {
            const recordRef = doc(db, 'users', userId, 'training_records', recordId);
            await updateDoc(recordRef, {
                ...updates,
                updatedAt: Timestamp.now(),
            });
            console.log('✅ Training record updated');
        } catch (error) {
            console.error('❌ Error updating training record:', error);
            throw error;
        }
    }

    /**
     * Get training statistics
     */
    async getTrainingStats(userId: string, year?: number): Promise<{
        totalSessions: number;
        totalHours: number;
        totalAttendees: number;
        breakdown: { topic: string; count: number; hours: number }[];
    }> {
        try {
            const records = await this.getTrainingRecords(userId);

            const filtered = year
                ? records.filter(r => r.date.getFullYear() === year)
                : records;

            const totalSessions = filtered.length;
            const totalHours = filtered.reduce((sum, r) => sum + r.duration_hours, 0);

            // Count unique attendees
            const uniqueAttendees = new Set<string>();
            filtered.forEach(r => r.attendees.forEach(a => uniqueAttendees.add(a)));
            const totalAttendees = uniqueAttendees.size;

            // Group by topic
            const topicMap = new Map<string, { count: number; hours: number }>();
            filtered.forEach(r => {
                const current = topicMap.get(r.topic) || { count: 0, hours: 0 };
                topicMap.set(r.topic, {
                    count: current.count + 1,
                    hours: current.hours + r.duration_hours,
                });
            });

            const breakdown = Array.from(topicMap.entries()).map(([topic, data]) => ({
                topic,
                count: data.count,
                hours: data.hours,
            }));

            return {
                totalSessions,
                totalHours,
                totalAttendees,
                breakdown,
            };
        } catch (error) {
            console.error('❌ Error getting training stats:', error);
            throw error;
        }
    }
}

export const trainingService = new TrainingService();
