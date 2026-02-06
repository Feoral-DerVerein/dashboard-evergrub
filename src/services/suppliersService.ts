import { db } from "@/lib/firebase";
import { collection, query, where, getDocs, addDoc, deleteDoc, doc, Timestamp } from "firebase/firestore";

export interface Supplier {
    id: string;
    name: string;
    email: string;
    phone: string;
    tenant_id: string;
    created_at: string;
}

export const suppliersService = {
    async getSuppliers(userId: string): Promise<Supplier[]> {
        try {
            const q = query(collection(db, "suppliers"), where("tenant_id", "==", userId));
            const snapshot = await getDocs(q);

            return snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
                created_at: doc.data().created_at?.toDate?.()?.toISOString() || new Date().toISOString()
            } as Supplier));
        } catch (error) {
            console.error("Error fetching suppliers:", error);
            return [];
        }
    },

    async addSupplier(userId: string, supplierData: { name: string; email: string; phone: string }): Promise<Supplier | null> {
        try {
            const newSupplier = {
                ...supplierData,
                tenant_id: userId,
                created_at: Timestamp.now()
            };

            const docRef = await addDoc(collection(db, "suppliers"), newSupplier);

            return {
                id: docRef.id,
                ...newSupplier,
                created_at: newSupplier.created_at.toDate().toISOString()
            } as Supplier;
        } catch (error) {
            console.error("Error adding supplier:", error);
            return null;
        }
    },

    async deleteSupplier(supplierId: string): Promise<boolean> {
        try {
            await deleteDoc(doc(db, "suppliers", supplierId));
            return true;
        } catch (error) {
            console.error("Error deleting supplier:", error);
            return false;
        }
    }
};
