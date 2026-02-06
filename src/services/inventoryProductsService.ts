import { db } from "@/lib/firebase";
import { collection, query, where, getDocs, deleteDoc, doc, getDoc, updateDoc } from "firebase/firestore";

export interface InventoryProduct {
  id: string;
  product_id: string;
  product_name: string;
  category: string;
  price: number;
  cost: number;
  stock_quantity: number;
  supplier?: string;
  barcode?: string;
  arrival_date?: string;
  expiration_date?: string;
  shelf_life_days?: number; // New: Auto-calculate expiration based on this
  location?: any;
  user_id?: string;
  created_at: string;
  updated_at: string;
}

// Mock Data Store Keys
const STORAGE_KEY_INVENTORY = 'mock_inventory_products';

const getMockInventory = (): InventoryProduct[] => {
  const stored = localStorage.getItem(STORAGE_KEY_INVENTORY);
  if (stored) return JSON.parse(stored);

  // Seed data from previous hardcoded values
  const seedData = [

    {
      id: '2',
      product_id: '2',
      product_name: 'Café Latte Premium',
      category: 'Bebidas',
      price: 5.00,
      cost: 1.80,
      stock_quantity: 120,
      supplier: 'Café Importado S.A.',
      barcode: '8412345678902',
      arrival_date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      expiration_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      shelf_life_days: 30, // Default for coffee
      location: { zone: 'B', shelf: 3 },
      user_id: 'user-1',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
  ];
  localStorage.setItem(STORAGE_KEY_INVENTORY, JSON.stringify(seedData));
  return seedData;
};

export const inventoryProductsService = {
  async getInventoryProducts(userId: string): Promise<InventoryProduct[]> {
    try {
      // 1. Try to fetch from Firestore first
      const q = query(collection(db, "products"), where("tenant_id", "==", userId));
      const snapshot = await getDocs(q);

      if (!snapshot.empty) {
        return snapshot.docs.map(doc => {
          const data = doc.data();
          // Map Firestore Product to InventoryProduct
          return {
            id: doc.id,
            product_id: doc.id,
            product_name: data.product_name || data.name || "Unknown Product",
            category: data.category || "General",
            price: Number(data.price) || 0,
            cost: Number(data.cost) || Number(data.price) * 0.5 || 0,
            stock_quantity: Number(data.stock_quantity) || Number(data.quantity) || 0,
            supplier: data.brand || data.source || "Unknown",
            barcode: data.barcode || data.sku || "",
            arrival_date: data.created_at?.toDate?.()?.toISOString() || data.created_at || new Date().toISOString(),
            expiration_date: data.expiration_date || data.expiryDate || data.expirationDate || "",
            shelf_life_days: Number(data.shelf_life_days) || 0, // Map new field
            user_id: data.tenant_id || data.user_id,
            created_at: data.created_at?.toDate?.()?.toISOString() || data.created_at || new Date().toISOString(),
            updated_at: new Date().toISOString(),
          } as InventoryProduct;
        });
      }

      // 2. Fallback to mock data if Firestore is empty (useful for demo)
      return getMockInventory().filter(p => p.user_id === userId || userId === 'user-1');
    } catch (error) {
      console.error("Error fetching products from Firestore:", error);
      // Fallback
      return getMockInventory().filter(p => p.user_id === userId || userId === 'user-1');
    }
  },

  async getInventoryProductById(id: string): Promise<InventoryProduct | null> {
    const products = await this.getInventoryProducts("any"); // This is just for finding anyway
    return products.find(p => p.id === id) || null;
  },

  async deleteInventoryProduct(id: string): Promise<boolean> {
    try {
      await deleteDoc(doc(db, "products", id));
      return true;
    } catch (error) {
      console.error("Error deleting product:", error);
      return false;
    }
  },

  async cleanupDuplicateInventory(userId: string): Promise<number> {
    try {
      if (!userId) return 0;
      console.log('🧹 Starting inventory cleanup for user:', userId);

      // 1. Fetch all products
      const q = query(collection(db, "products"), where("tenant_id", "==", userId));
      const snapshot = await getDocs(q);

      if (snapshot.empty) return 0;

      const products = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      const nameGroups = new Map<string, any[]>();

      // 2. Group by normalized name
      products.forEach((p: any) => {
        const name = (p.product_name || p.name || "").trim();
        if (!name) return;

        if (!nameGroups.has(name)) {
          nameGroups.set(name, []);
        }
        nameGroups.get(name)!.push(p);
      });

      let deletedCount = 0;

      // 3. Process duplicates
      for (const [name, items] of nameGroups.entries()) {
        if (items.length > 1) {
          // Sort by updated_at or created_at (keep the most recent)
          items.sort((a, b) => {
            const dateA = new Date(a.updated_at || a.created_at || 0).getTime();
            const dateB = new Date(b.updated_at || b.created_at || 0).getTime();
            return dateB - dateA; // Descending
          });

          // Keep the first one (index 0), delete the rest
          const toDelete = items.slice(1);

          for (const item of toDelete) {
            console.log(`Deleting duplicate: ${item.product_name} (${item.id})`);
            await deleteDoc(doc(db, "products", item.id));
            deletedCount++;
          }
        }
      }

      console.log(`✅ Cleanup complete. Deleted ${deletedCount} duplicates.`);
      return deletedCount;

    } catch (error) {
      console.error("Error cleaning up inventory:", error);
      return 0;
    }
  },

  async updateStock(productId: string, quantityChange: number): Promise<boolean> {
    try {
      const productRef = doc(db, "products", productId);
      const productSnap = await getDoc(productRef);

      if (!productSnap.exists()) {
        console.error("Product not found");
        return false;
      }

      const currentStock = Number(productSnap.data().stock_quantity) || 0;
      const newStock = Math.max(0, currentStock + quantityChange); // Prevent negative stock

      await updateDoc(productRef, {
        stock_quantity: newStock,
        updated_at: new Date().toISOString()
      });

      return true;
    } catch (error) {
      console.error("Error updating stock:", error);
      return false;
    }
  },

  async updateProduct(productId: string, updates: Partial<InventoryProduct>): Promise<boolean> {
    try {
      const productRef = doc(db, "products", productId);
      await updateDoc(productRef, {
        ...updates,
        updated_at: new Date().toISOString()
      });
      return true;
    } catch (error) {
      console.error("Error updating product:", error);
      return false;
    }
  }
};
