import { logger } from '@/utils/logger';
import { IDonationService, Donation, CreateDonationDTO } from './types';
import { db } from '@/lib/firebase';
import {
    collection,
    addDoc,
    query,
    where,
    getDocs,
    doc,
    updateDoc,
    orderBy,
    writeBatch
} from 'firebase/firestore';

/**
 * DonationService - Manages all donation-related operations
 * 
 * @class DonationService
 * @implements {IDonationService}
 * 
 * @description
 * Handles CRUD operations for donations, NGO management, and donation statistics.
 * Integrates with Firebase Firestore for data persistence.
 * 
 * @responsibilities
 * - Create and manage donation proposals
 * - Track donation history and status
 * - Manage NGO (Non-Governmental Organization) registry
 * - Calculate donation statistics for KPI metrics
 * - Handle donation workflow (pending → scheduled → completed)
 * 
 * @firebaseCollections
 * - `/donations` - Main donations collection
 * - `/ngos` - NGO registry collection
 * 
 * @example
 * ```typescript
 * import { donationService } from '@/services/donationService';
 * 
 * // Create a new donation
 * const donation = await donationService.createProposal({
 *   product_id: 123,
 *   quantity: 50,
 *   ngo: 'Banco de Alimentos',
 *   kg: 25.5,
 *   value_eur: 75.00
 * }, userId);
 * 
 * // Get donation statistics
 * const stats = await donation Service.calculateStats(userId);
 * logger.log(`Total donated: ${stats.totalKg} kg`);
 * ```
 */
export class DonationService implements IDonationService {

    /**
     * Converts a Firestore document to Donation type
     * @private
     * @param {any} doc - Firestore document snapshot
     * @returns {Donation} Mapped donation object
     */
    private mapDoc(doc: any): Donation {
        const data = doc.data();
        return {
            id: doc.id,
            ...data
        } as Donation;
    }

    /**
     * Creates a new donation proposal
     * 
     * @async
     * @param {CreateDonationDTO} data - Donation proposal data
     * @param {number} data.product_id - Product ID to donate
     * @param {number} data.quantity - Quantity of products
     * @param {string} [data.ngo] - NGO name (defaults to 'Pendiente de asignar')
     * @param {number} [data.kg] - Weight in kilograms
     * @param {number} [data.value_eur] - Estimated value in EUR
     * @param {string} [data.pickup_time] - Scheduled pickup time (ISO string)
     * @param {string} [data.observations] - Additional notes
     * @param {string} userId - Firebase user ID (tenant)
     * 
     * @returns {Promise<Donation>} Created donation object with generated ID
     * 
     * @throws {Error} If Firebase operation fails
     * 
     * @example
     * ```typescript
     * const donation = await donationService.createProposal({
     *   product_id: 456,
     *   quantity: 30,
     *   ngo: 'Banco de Alimentos',
     *   kg: 15.0,
     *   value_eur: 45.00
     * }, 'user123');
     * ```
     */
    async createProposal(data: CreateDonationDTO, userId: string): Promise<Donation> {
        try {
            const isDirectDonation = data.ngo && data.ngo !== 'Pendiente de asignar';

            const donationData = {
                tenant_id: userId,
                product_id: data.product_id ? Number(data.product_id) : null,
                quantity: data.quantity,
                ngo: data.ngo || 'Pendiente de asignar',
                pickup_time: data.pickup_time || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
                observations: data.observations || null,
                status: isDirectDonation ? 'scheduled' : 'pending',
                value_eur: data.value_eur || 0,
                kg: data.kg || 0,
                expiration_date: data.expiration_date || null,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
                // New Fields
                action_type: data.action_type || 'early_proposal',
                availability_start: data.availability_start || null,
                availability_end: data.availability_end || null,
                storage_conditions: data.storage_conditions || 'dry',
                destination_type: data.destination_type || 'auto_fesbal'
            };

            const docRef = await addDoc(collection(db, "donations"), donationData);

            return {
                id: docRef.id,
                ...donationData
            } as Donation;

        } catch (error) {
            logger.error("Error creating proposal:", error);
            throw error;
        }
    }

    async getPendingProposals(userId: string): Promise<Donation[]> {
        try {
            const q = query(
                collection(db, "donations"),
                where("tenant_id", "==", userId),
                where("status", "in", ["pending", "scheduled"])
            );

            const querySnapshot = await getDocs(q);
            return querySnapshot.docs
                .map((doc) => this.mapDoc(doc))
                .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        } catch (error) {
            logger.error("Error getting pending proposals:", error);
            return [];
        }
    }

    async getHistory(userId: string): Promise<Donation[]> {
        try {
            const q = query(
                collection(db, "donations"),
                where("tenant_id", "==", userId),
                where("status", "in", ["completed", "picked_up", "rejected"])
            );

            const querySnapshot = await getDocs(q);
            return querySnapshot.docs
                .map((doc) => this.mapDoc(doc))
                .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        } catch (error) {
            logger.error("Error getting history:", error);
            return [];
        }
    }

    async scheduleDonation(candidateId: number, data: CreateDonationDTO, userId: string): Promise<Donation> {
        return this.createProposal(data, userId);
    }

    async getNgos(userId: string): Promise<any[]> {
        try {
            // Fetch NGOs for this tenant
            const q = query(
                collection(db, "ngos"),
                where("tenant_id", "==", userId),
                where("status", "==", "active")
            );
            const querySnapshot = await getDocs(q);

            // If empty, we can return defaults or empty list.
            // For migration, let's seed defaults WITH tenant_id if empty to avoid confusion?
            // Or just return defaults as memory-only if DB is empty.
            // Let's return defaults but mapped so UI works, without Saving them yet.
            if (querySnapshot.empty) {
                return [
                    { id: 'ngo-1', name: 'Banco de Alimentos', status: 'active', contact_email: 'contact@banco.org' },
                ];
            }

            return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

        } catch (error) {
            logger.error("Error fetching NGOs:", error);
            // Fallback
            return [
                { id: 'ngo-1', name: 'Banco de Alimentos', status: 'active' },
            ];
        }
    }

    async getCandidates(userId: string): Promise<any[]> {
        try {
            logger.log("🔍 Fetching real donation candidates for user:", userId);

            // Fetch products where quantity > 0 and expiration_date is soon (or just products for now)
            const q = query(
                collection(db, "products"),
                where("tenant_id", "==", userId),
                where("status", "==", "active")
            );

            const querySnapshot = await getDocs(q);
            const products = querySnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));

            // Filter for items expiring in the next 7 days or low quantity
            const now = new Date();
            const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

            return products
                .filter((p: any) => {
                    const expDate = p.expiration_date ? new Date(p.expiration_date) : null;
                    return (expDate && expDate <= nextWeek) || (p.quantity > 0 && p.quantity < 20);
                })
                .map((p: any) => ({
                    id: p.id,
                    product_id: p.id,
                    name: p.name,
                    quantity_available: p.quantity,
                    expiration_date: p.expiration_date
                }));

        } catch (error) {
            logger.error("Error fetching candidates:", error);
            return [];
        }
    }

    async createNgo(data: any, userId: string): Promise<boolean> {
        try {
            await addDoc(collection(db, "ngos"), {
                ...data,
                tenant_id: userId,
                created_at: new Date().toISOString(),
                status: 'active'
            });
            return true;
        } catch (error) {
            logger.error("Error creating NGO:", error);
            return false;
        }
    }

    async markAsReady(id: string): Promise<boolean> {
        try {
            const docRef = doc(db, "donations", id);
            await updateDoc(docRef, {
                status: 'completed',
                updated_at: new Date().toISOString()
            });
            return true;
        } catch (error) {
            logger.error("Error marking as ready:", error);
            return false;
        }
    }
    async updateProposal(id: string, updates: Partial<Donation>): Promise<void> {
        try {
            const docRef = doc(db, "donations", id);
            await updateDoc(docRef, {
                ...updates,
                updated_at: new Date().toISOString()
            });
        } catch (error) {
            logger.error("Error updating proposal:", error);
            throw error;
        }
    }

    async updateNgo(id: string, updates: Partial<any>): Promise<void> {
        try {
            const docRef = doc(db, "ngos", id);
            await updateDoc(docRef, updates);
        } catch (error) {
            logger.error("Error updating NGO:", error);
            throw error;
        }
    }

    /**
     * Archives all completed, picked_up, or rejected donations for a user
     * by changing their status to 'archived'. This hides them from the main history view.
     */
    async archiveHistory(userId: string): Promise<boolean> {
        return this.deleteHistory(userId);
    }

    /**
     * Permanently deletes all completed, picked_up, rejected, or cancelled donations for a user.
     * Uses batching to handle >500 records.
     */
    async deleteHistory(userId: string): Promise<boolean> {
        try {
            logger.log("Starting deletion process for user:", userId);
            // Get all historical donations (including archived)
            const q = query(
                collection(db, "donations"),
                where("tenant_id", "==", userId),
                where("status", "in", ["completed", "picked_up", "rejected", "cancelled", "archived", "scheduled", "pending"])
            );

            const snapshot = await getDocs(q);
            logger.log("Found docs to delete:", snapshot.size);

            if (snapshot.empty) {
                logger.log("No docs to delete.");
                return true;
            }

            // Process in chunks of 450 to respect Firestore limit of 500
            const chunkSize = 450;
            const chunks = [];

            for (let i = 0; i < snapshot.docs.length; i += chunkSize) {
                chunks.push(snapshot.docs.slice(i, i + chunkSize));
            }

            logger.log(`Processing ${chunks.length} batches...`);

            for (const chunk of chunks) {
                const batch = writeBatch(db);
                chunk.forEach((docSnap) => {
                    batch.delete(docSnap.ref);
                });
                await batch.commit();
                logger.log(`Batch of ${chunk.length} deleted.`);
            }

            logger.log("All deletion batches successful");
            return true;
        } catch (error) {
            logger.error("Error deleting history:", error);
            return false;
        }
    }

    /**
     * Gets archived donation history
     */
    async getArchived(userId: string): Promise<Donation[]> {
        try {
            const q = query(
                collection(db, "donations"),
                where("tenant_id", "==", userId),
                where("status", "==", "archived")
            );

            const querySnapshot = await getDocs(q);
            return querySnapshot.docs
                .map((doc) => this.mapDoc(doc))
                .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        } catch (error) {
            logger.error("Error getting archived history:", error);
            return [];
        }
    }
}

export const donationService = new DonationService();
