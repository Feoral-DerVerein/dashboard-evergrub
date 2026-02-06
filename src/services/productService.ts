import { Product, SAFFIRE_FREYCINET_STORE_ID } from "@/types/product.types";
import { productImageService } from "./productImageService";
import { db } from '@/lib/firebase';
import {
  collection,
  query,
  where,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDoc
} from 'firebase/firestore';
import { AuditService } from "./auditService";
import { auth } from "@/lib/firebase";

export type { Product } from "@/types/product.types";
export { SAFFIRE_FREYCINET_STORE_ID } from "@/types/product.types";
export { productImageService } from "./productImageService";

export const productService = {
  // Helper to map doc
  _mapDoc(docSnap: any): Product {
    const data = docSnap.data();
    return {
      id: docSnap.id,
      ...data,
      // Ensure SKU always exists for frontend consistency
      sku: data.sku || data.barcode || docSnap.id
    } as unknown as Product;
  },

  async getProductById(id: number | string): Promise<Product | null> {
    try {
      const docRef = doc(db, "products", String(id));
      const snap = await getDoc(docRef);
      return snap.exists() ? this._mapDoc(snap) : null;
    } catch (e) { return null; }
  },

  async getProductBySku(sku: string): Promise<Product | null> {
    try {
      // Assuming 'sku' field exists. If not, this index-based query might be needed.
      const q = query(
        collection(db, "products"),
        where("sku", "==", sku),
        limit(1)
      );
      const snapshot = await getDocs(q);
      if (!snapshot.empty) {
        return this._mapDoc(snapshot.docs[0]);
      }
      return null;
    } catch (error) {
      console.error("Error fetching product by SKU:", error);
      return null;
    }
  },

  async getProductsByUser(userId: string): Promise<Product[]> {
    try {
      const q = query(collection(db, "products"), where("tenant_id", "==", userId));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(this._mapDoc);
    } catch (error) {
      console.error("Error fetching products", error);
      return [];
    }
  },

  async getAllProducts(): Promise<Product[]> {
    try {
      const q = query(collection(db, "products"), where("isMarketplaceVisible", "==", true));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(this._mapDoc);
    } catch (error) {
      return [];
    }
  },

  async getProductsByStore(storeId: string): Promise<Product[]> {
    try {
      const q = query(collection(db, "products"), where("tenant_id", "==", storeId));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(this._mapDoc);
    } catch (error) {
      return [];
    }
  },

  async createProduct(product: Product): Promise<Product> {
    try {
      const user = auth.currentUser;
      if (!user) throw new Error("No user authenticated");

      // Auto-generate SKU if missing for Data Integrity
      let finalSku = product.sku;
      if (!finalSku) {
        const cleanName = (product.name || 'PRODUCT').replace(/\s+/g, '').toUpperCase().substring(0, 5);
        const timestamp = Date.now().toString().slice(-6);
        finalSku = `GEN-${cleanName}-${timestamp}`;
      }

      const dataToSave = {
        ...product,
        product_name: product.name || (product as any).product_name, // Map for compatibility
        sku: finalSku,
        tenant_id: user.uid,
        user_id: user.uid, // Keep user_id for legacy/security consistency
        created_at: product.created_at || new Date().toISOString()
      };
      delete (dataToSave as any).id; // Let Firestore gen ID

      const docRef = await addDoc(collection(db, "products"), dataToSave);

      // Audit Log
      if (user) {
        await AuditService.logProductChange(user.uid, user.email || '', docRef.id, null, dataToSave, 'CREATE');
      }

      return { id: docRef.id, ...dataToSave } as unknown as Product;
    } catch (error) {
      console.error("Error creating product", error);
      throw error;
    }
  },

  async updateProduct(id: number | string, updates: Partial<Product>): Promise<Product> {
    // try/catch removed to fix lint no-useless-catch
    const docRef = doc(db, "products", String(id));

    // Audit Log (Need old value)
    const docSnap = await getDoc(docRef);
    const oldData = docSnap.exists() ? docSnap.data() : null;

    await updateDoc(docRef, updates);

    const user = auth.currentUser;
    if (user) {
      await AuditService.logProductChange(user.uid, user.email || '', String(id), oldData, updates, 'UPDATE');

      // Specialized stock change log
      if (oldData && updates.quantity !== undefined && updates.quantity !== oldData.quantity) {
        await AuditService.logStockChange(user.uid, user.email || '', String(id), Number(oldData.quantity || 0), Number(updates.quantity || 0));
      }
    }

    return { id, ...updates } as Product;
  },

  async deleteProduct(id: number | string): Promise<boolean> {
    try {
      const docRef = doc(db, "products", String(id));

      // Audit Log (Need old value)
      const docSnap = await getDoc(docRef);
      const oldData = docSnap.exists() ? docSnap.data() : null;

      await deleteDoc(docRef);

      const user = auth.currentUser;
      if (user && oldData) {
        await AuditService.logProductChange(user.uid, user.email || '', String(id), oldData, null, 'DELETE');
      }

      return true;
    } catch (error) {
      return false;
    }
  },

  uploadProductImage: productImageService.uploadImage
};
