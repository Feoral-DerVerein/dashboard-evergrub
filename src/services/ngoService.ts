import { db } from '@/lib/firebase';
import { collection, doc, setDoc, getDocs, updateDoc, deleteDoc, query, where } from 'firebase/firestore';

export interface NGOContact {
    id: string;
    userId: string;
    name: string;
    contactPerson: string;
    email: string;
    phone: string;
    address: string;
    acceptedProducts: string[];
    notes?: string;
    createdAt: string;
    status: 'active' | 'inactive';
}

class NGOService {
    /**
     * Save NGO contact to Firebase
     */
    async saveNGOContact(userId: string, ngo: Omit<NGOContact, 'id' | 'userId' | 'createdAt'>): Promise<string> {
        const ngoId = `${ngo.name.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`;

        const ngoData: NGOContact = {
            id: ngoId,
            userId,
            ...ngo,
            createdAt: new Date().toISOString(),
            status: 'active'
        };

        await setDoc(doc(db, 'ngo_contacts', ngoId), ngoData);
        return ngoId;
    }

    /**
     * Get all NGO contacts for a user
     */
    async getNGOContacts(userId: string): Promise<NGOContact[]> {
        const q = query(
            collection(db, 'ngo_contacts'),
            where('userId', '==', userId),
            where('status', '==', 'active')
        );

        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => doc.data() as NGOContact);
    }

    /**
     * Get specific NGO contact
     */
    async getNGOContact(ngoId: string): Promise<NGOContact | null> {
        const docRef = doc(db, 'ngo_contacts', ngoId);
        const docSnap = await (await import('firebase/firestore')).getDoc(docRef);

        if (docSnap.exists()) {
            return docSnap.data() as NGOContact;
        }
        return null;
    }

    /**
     * Update NGO contact
     */
    async updateNGOContact(ngoId: string, updates: Partial<NGOContact>): Promise<void> {
        await updateDoc(doc(db, 'ngo_contacts', ngoId), updates);
    }

    /**
     * Delete (deactivate) NGO contact
     */
    async deleteNGOContact(ngoId: string): Promise<void> {
        await updateDoc(doc(db, 'ngo_contacts', ngoId), {
            status: 'inactive'
        });
    }

    /**
     * Check if NGO exists by name for user
     */
    async ngoExists(userId: string, ngoName: string): Promise<boolean> {
        const q = query(
            collection(db, 'ngo_contacts'),
            where('userId', '==', userId),
            where('name', '==', ngoName),
            where('status', '==', 'active')
        );

        const snapshot = await getDocs(q);
        return !snapshot.empty;
    }
}

export const ngoService = new NGOService();
