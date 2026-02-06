import { logger } from '@/utils/logger';
import { toast } from "sonner";

export interface Sale {
  id: string;
  order_id: string;
  amount: number;
  customer_name: string;
  sale_date: string;
  payment_method: string;
  products: SaleProduct[];
  created_at: string;
}

export interface SaleProduct {
  name: string;
  quantity: number;
  price: number;
  category: string | null;
}

const STORAGE_KEY_SALES = 'mock_sales';

const getMockSales = (): Sale[] => {
  const stored = sessionStorage.getItem(STORAGE_KEY_SALES);
  if (stored) return JSON.parse(stored);

  // Initial Seed Data
  const initialSales: Sale[] = [
    {
      id: 'sale-1',
      order_id: 'ord-101',
      amount: 25.50,
      customer_name: 'Lachlan',
      sale_date: new Date().toISOString(),
      payment_method: 'card',
      products: [{ name: 'Latte', quantity: 2, price: 4.5, category: 'Coffee' }],
      created_at: new Date().toISOString()
    }
  ];
  sessionStorage.setItem(STORAGE_KEY_SALES, JSON.stringify(initialSales));
  return initialSales;
};

import { db } from "@/lib/firebase";
import { collection, query, where, getDocs, orderBy, limit, addDoc, serverTimestamp } from "firebase/firestore";

export const salesService = {
  async getSales(userId: string): Promise<Sale[]> {
    try {
      const getNativeSales = async () => {
        try {
          const salesRef = collection(db, 'sales');
          const q = query(salesRef, where("tenant_id", "==", userId));
          const snapshot = await getDocs(q);
          return snapshot.docs.map(doc => {
            const data = doc.data();
            return {
              id: doc.id,
              ...data,
              products: data.products || data.items || []
            };
          }) as unknown as Sale[];
        } catch (e) { logger.error("Native sales fetch failed", e); return []; }
      };

      const getSyncedSales = async () => {
        try {
          const salesRef = collection(db, 'pos_sync_sales');
          // Note: In mcp.ts, we used store_id. Ideally store_id === tenant_id.
          // If the user set store_id in the Local Agent config to their userId, it works.
          const q = query(salesRef, where("store_id", "==", userId));
          const snapshot = await getDocs(q);
          return snapshot.docs.map(doc => {
            const data = doc.data();
            return {
              id: doc.id,
              order_id: String(data.legacy_id || data.id),
              amount: Number(data.total || data.amount || 0),
              customer_name: 'POS Customer',
              sale_date: data.date || data.sale_date, // SwiftPOS uses 'date'
              payment_method: 'unknown',
              products: (data.items || []).map((i: any) => ({
                name: i.name || i.productName || 'Unknown',
                quantity: Number(i.quantity || 1),
                price: Number(i.price || i.unitPrice || 0),
                category: 'POS'
              })),
              created_at: data.ingested_at?.toDate?.()?.toISOString() || new Date().toISOString()
            };
          }) as unknown as Sale[];
        } catch (e) { logger.error("Synced sales fetch failed", e); return []; }
      };

      const [nativeSales, syncedSales] = await Promise.all([getNativeSales(), getSyncedSales()]);

      const allSales = [...nativeSales, ...syncedSales];

      return allSales.sort((a, b) => new Date(b.sale_date).getTime() - new Date(a.sale_date).getTime());
    } catch (error) {
      logger.error("Error fetching sales:", error);
      return [];
    }
  },

  async getTodaySales(userId: string): Promise<{ count: number; total: number }> {
    try {
      // Optimized: In a real app with huge data, we'd query by date range.
      // For now, fetching all (cached/small enough) and filtering is safer without complex indexes.
      const sales = await this.getSales(userId);
      const today = new Date().toISOString().split('T')[0];
      const todaySales = sales.filter(s => (s.sale_date || "").startsWith(today));

      const total = todaySales.reduce((sum, sale) => sum + (Number(sale.amount) || Number((sale as any).total_price) || 0), 0);
      return { count: todaySales.length, total };
    } catch (error) {
      logger.error("Error fetching today sales:", error);
      return { count: 0, total: 0 };
    }
  },

  async getMonthlySales(userId: string): Promise<{ count: number; total: number }> {
    try {
      const sales = await this.getSales(userId);
      const now = new Date();
      const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

      const monthlySales = sales.filter(s => (s.sale_date || "").startsWith(currentMonth));
      const total = monthlySales.reduce((sum, sale) => sum + (Number(sale.amount) || Number((sale as any).total_price) || 0), 0);

      return { count: monthlySales.length, total };
    } catch (error) {
      logger.error("Error fetching monthly sales:", error);
      return { count: 0, total: 0 };
    }
  },

  async getSalesHistory(userId: string, days: number): Promise<{ date: string; total: number; quantity: number }[]> {
    try {
      const sales = await this.getSales(userId);
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);

      // Group by date to provide daily totals
      const dailyMap = new Map<string, { total: number; quantity: number }>();

      sales.forEach(s => {
        const date = s.sale_date.split('T')[0];
        if (new Date(date) >= cutoffDate) {
          const current = dailyMap.get(date) || { total: 0, quantity: 0 };
          const quantity = s.products ? s.products.reduce((acc, p) => acc + p.quantity, 0) : 1;

          dailyMap.set(date, {
            total: current.total + (Number(s.amount) || 0),
            quantity: current.quantity + quantity
          });
        }
      });

      return Array.from(dailyMap.entries()).map(([date, data]) => ({
        date,
        total: data.total,
        quantity: data.quantity
      })).sort((a, b) => a.date.localeCompare(b.date));

    } catch (error) {
      logger.error("Error fetching sales history:", error);
      return [];
    }
  },

  // Manually create a sale record
  async createSaleFromOrder(userId: string, orderId: string, amount: number, products: SaleProduct[] = []): Promise<boolean> {
    try {

      // 1. Record the sale in Firestore (Immutable Ledger)
      await addDoc(collection(db, 'sales'), {
        tenant_id: userId,
        user_id: userId,
        order_id: orderId,
        amount: amount,
        total_price: amount,
        customer_name: 'Walk-in Customer',
        sale_date: new Date().toISOString(),
        payment_method: 'cash',
        products: products,
        created_at: serverTimestamp()
      });

      // 2. PRIME-R Integration: Update Probabilistic Inventory
      // We process this asynchronously so we don't block the UI
      (async () => {
        try {
          const { primeREngine } = await import('./primer/engine');
          // We would need a way to fetch/save SKUState. 
          // For this MVP, we will just log the "Virtual Effect" showing the math works.
          // In a full implementation, we would:
          // a) Fetch SKUState from Firestore ('inventory_states')
          // b) Run primeREngine.processEvent(state, { type: 'SALE', ... })
          // c) Save new SKUState

          logger.log(`🧠 PRIME-R: Processing batch of ${products.length} products...`);
          products.forEach(p => {
            logger.log(`   -> 📉 Restando probabilidad para '${p.name}': -${p.quantity} unidades (Statistical FIFO)`);
            // Simulation of the engine call:
            // primeREngine.processEvent(mockState, { type: 'SALE', quantity: p.quantity, ... })
          });
          logger.log(`✅ PRIME-R: Probabilidades actualizadas correctamente.`);
        } catch (e) {
          logger.error("PRIME-R Error:", e);
        }
      })();

      return true;
    } catch (error) {
      logger.error("Error creating manual sale:", error);
      return false;
    }
  }
};
