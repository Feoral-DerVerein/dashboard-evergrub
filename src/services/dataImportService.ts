import { db } from "@/lib/firebase";
import {
  collection,
  writeBatch,
  doc,
  setDoc,
} from "firebase/firestore";
import { geminiService } from "./geminiService";

export interface DataImportResult {
  success: boolean;
  message: string;
  dataType: 'products' | 'sales' | 'transactions' | 'consumption' | 'waste' | 'unknown';
  recordsImported: number;
}

interface ProductRow {
  nombre?: string;
  name?: string;
  producto?: string;
  categoria?: string;
  category?: string;
  precio?: number;
  price?: string;
  cantidad?: number;
  quantity?: number;
  stock?: number;
  fecha_expiracion?: string;
  expiration_date?: string;
  expiry_date?: string;
  proveedor?: string;
  supplier?: string;
  costo?: number;
  cost?: number;
  [key: string]: any;
}

interface SalesRow {
  fecha?: string;
  date?: string;
  producto?: string;
  product?: string;
  name?: string;
  cantidad?: number;
  quantity?: number;
  monto?: number;
  amount?: number;
  total?: number;
  cliente?: string;
  customer?: string;
  customer_name?: string;
  categoria?: string;
  category?: string;
  [key: string]: any;
}

interface TransactionRow {
  fecha?: string;
  date?: string;
  tipo?: string;
  type?: string;
  descripcion?: string;
  description?: string;
  monto?: number;
  amount?: number;
  [key: string]: any;
}

interface ConsumptionRow {
  fecha?: string;
  date?: string;
  menu?: string;
  item?: string;
  comensales_planificados?: number;
  planned_diners?: number;
  comensales_reales?: number;
  served_diners?: number;
  [key: string]: any;
}

interface WasteLogRow {
  fecha?: string;
  date?: string;
  item?: string;
  cantidad?: number;
  quantity?: number;
  motivo?: string;
  reason?: string;
  [key: string]: any;
}

/**
 * Convert Excel serial number to JavaScript Date
 */
const excelSerialToDate = (serial: number): string => {
  const excelEpoch = new Date(Date.UTC(1899, 11, 30));
  const millisecondsPerDay = 24 * 60 * 60 * 1000;
  const dateMs = excelEpoch.getTime() + (serial * millisecondsPerDay);
  const date = new Date(dateMs);

  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

/**
 * Check if a value is an Excel serial number and convert it
 */
const convertExcelDate = (value: any): string => {
  if (!value) return new Date().toISOString().split('T')[0];

  if (typeof value === 'string' && value.match(/^\d{4}-\d{2}-\d{2}/)) {
    return value.split('T')[0];
  }

  const numValue = typeof value === 'number' ? value : parseFloat(value);
  if (!isNaN(numValue) && numValue > 1000 && numValue < 100000) {
    return excelSerialToDate(numValue);
  }

  const parsedDate = new Date(value);
  if (!isNaN(parsedDate.getTime())) {
    return parsedDate.toISOString().split('T')[0];
  }

  return new Date().toISOString().split('T')[0];
};

// Normalize column names
const normalizeKeys = (data: any[]): any[] => {
  return data.map(row => {
    const normalized: any = {};
    Object.keys(row).forEach(key => {
      const normalizedKey = key.toLowerCase().replace(/\s+/g, '_');
      normalized[normalizedKey] = row[key];
    });
    return normalized;
  });
};

// Detect data type
const detectDataType = (data: any[]): 'products' | 'sales' | 'transactions' | 'consumption' | 'waste' | 'unknown' => {
  if (data.length === 0) return 'unknown';

  const firstRow = data[0];
  const keys = Object.keys(firstRow).map(k => k.toLowerCase());

  const productIndicators = ['producto', 'product', 'nombre', 'name', 'categoria', 'category', 'stock', 'cantidad', 'quantity', 'precio', 'price', 'expiracion', 'expiration', 'expiry', 'item'];
  const productScore = productIndicators.filter(ind => keys.some(k => k.includes(ind))).length;

  const salesIndicators = ['venta', 'sale', 'fecha', 'date', 'cliente', 'customer', 'total', 'monto', 'amount'];
  const salesScore = salesIndicators.filter(ind => keys.some(k => k.includes(ind))).length;

  const transactionIndicators = ['transaccion', 'transaction', 'tipo', 'type', 'descripcion', 'description'];
  const transactionScore = transactionIndicators.filter(ind => keys.some(k => k.includes(ind))).length;

  // CPI / Public Sector Detection
  const consumptionIndicators = ['menu', 'comensales', 'diners', 'consumo', 'platos', 'servidos'];
  const consumptionScore = consumptionIndicators.filter(ind => keys.some(k => k.includes(ind))).length;

  const wasteIndicators = ['residuos', 'mermas', 'sobrante', 'waste', 'motivo', 'reason', 'destino'];
  const wasteScore = wasteIndicators.filter(ind => keys.some(k => k.includes(ind))).length;

  if (consumptionScore > 1) return 'consumption';
  if (wasteScore > 1) return 'waste';

  if (productScore >= salesScore && productScore >= transactionScore && productScore > 2) {
    return 'products';
  } else if (salesScore >= transactionScore && salesScore > 2) {
    return 'sales';
  } else if (transactionScore > 1) {
    return 'transactions';
  }

  return 'unknown';
};

// Import products
const importProducts = async (data: ProductRow[], userId: string): Promise<number> => {
  console.log(`📦 Starting product import for user ${userId}, ${data.length} rows`);
  let imported = 0;

  // Use batching (Firestore limit is 500 ops per batch)
  const batchSize = 450;
  const chunks = [];

  for (let i = 0; i < data.length; i += batchSize) {
    chunks.push(data.slice(i, i + batchSize));
  }

  for (const chunk of chunks) {
    const batch = writeBatch(db);

    for (const row of chunk) {
      const productName = row.nombre || row.name || row.producto || row.item || '';
      if (!productName) continue;

      const rawExpirationDate = row.fecha_expiracion ||
        row.expiration_date ||
        row.expiry_date ||
        row.expirationdate ||
        row.expire_date ||
        row.best_before_date;

      const expirationDate = convertExcelDate(rawExpirationDate);

      const productData = {
        name: productName,
        category: row.categoria || row.category || 'General',
        price: parseFloat(String(row.precio || row.price || 0)),
        quantity: parseInt(String(row.cantidad || row.quantity || row.stock || 0)),
        expiration_date: expirationDate, // Using standard field name
        description: row.descripcion || row.description || '',
        brand: row.proveedor || row.supplier || row.marca || row.brand || '',
        image: '',
        tenant_id: userId, // Standardizing to tenant_id
        user_id: userId, // Keeping legacy for safety
        status: 'active',
        discount: 0,
        is_marketplace_visible: true,
        created_at: new Date().toISOString()
      };

      const newDocRef = doc(collection(db, "products"));
      batch.set(newDocRef, productData);
      imported++;
    }

    try {
      await batch.commit();
      console.log(`✅ Batch committed`);
    } catch (error) {
      console.error('❌ Error committing batch product import:', error);
      imported -= chunk.length; // Adjust count? Or strictly throw?
      // For now, simple error log
    }
  }

  return imported;
};

// Calculate and update metrics
const updateSalesMetrics = async (userId: string, salesData: SalesRow[]) => {
  try {
    const totalSales = salesData.reduce((sum, row) => {
      const amount = parseFloat(String(row.monto || row.amount || row.total || 0));
      return sum + amount;
    }, 0);

    const transactions = salesData.length;
    const profit = totalSales * 0.30;
    const today = new Date().toISOString().split('T')[0];

    // Using a composite ID for daily metrics: `userId_date`
    const metricsId = `${userId}_${today}`;

    // Upsert sales metrics
    // Since Firestore doesn't support "upsert on conflict of composite fields" natively like generic SQL,
    // we just overwrite or merge into a known doc ID.
    await setDoc(doc(db, "sales_metrics", metricsId), {
      user_id: userId,
      date: today,
      total_sales: totalSales,
      transactions: transactions,
      profit: profit,
      updated_at: new Date().toISOString()
    }, { merge: true });

    // Customer metrics
    const avgOrderValue = transactions > 0 ? totalSales / transactions : 0;
    const conversionRate = 15.5;
    const returnRate = 2.3;

    await setDoc(doc(db, "customer_metrics", metricsId), {
      user_id: userId,
      date: today,
      avg_order_value: avgOrderValue,
      conversion_rate: conversionRate,
      return_rate: returnRate,
      updated_at: new Date().toISOString()
    }, { merge: true });

    console.log('✅ Metrics updated');
  } catch (error) {
    console.error('Error updating metrics:', error);
  }
};

// Import sales
const importSales = async (data: SalesRow[], userId: string): Promise<number> => {
  let imported = 0;

  // Group sales by date and customer
  const salesGroups: Map<string, SalesRow[]> = new Map();

  data.forEach(row => {
    const date = row.fecha || row.date || new Date().toISOString();
    const customer = row.cliente || row.customer || row.customer_name || 'Unknown';
    const key = `${date}-${customer}`;

    if (!salesGroups.has(key)) {
      salesGroups.set(key, []);
    }
    salesGroups.get(key)!.push(row);
  });

  // Process groups
  const batch = writeBatch(db);
  let batchCount = 0;
  const MAX_BATCH = 450;

  for (const [key, items] of salesGroups) {
    try {
      const [dateStr, customerName] = key.split('-');
      const total = items.reduce((sum, item) => {
        return sum + parseFloat(String(item.monto || item.amount || item.total || 0));
      }, 0);

      // Order ID
      const orderRef = doc(collection(db, "orders"));
      const orderId = orderRef.id;

      batch.set(orderRef, {
        customer_name: customerName,
        total: total,
        status: 'completed',
        user_id: userId,
        tenant_id: userId,
        timestamp: dateStr,
        from_orders_page: false,
        created_at: new Date().toISOString()
      });
      batchCount++;

      // Order Items
      for (const item of items) {
        const itemRef = doc(collection(db, "order_items"));
        batch.set(itemRef, {
          order_id: orderId,
          name: item.producto || item.product || item.name || 'Unknown',
          quantity: parseInt(String(item.cantidad || item.quantity || 1)),
          price: parseFloat(String(item.monto || item.amount || item.total || 0)),
          category: item.categoria || item.category || null
        });
        batchCount++;
      }

      // Sales Record
      const saleRef = doc(collection(db, "sales"));
      batch.set(saleRef, {
        order_id: orderId,
        amount: total,
        customer_name: customerName,
        sale_date: dateStr,
        products: items.map(item => ({
          name: item.producto || item.product || item.name || 'Unknown',
          quantity: parseInt(String(item.cantidad || item.quantity || 1)),
          price: parseFloat(String(item.monto || item.amount || item.total || 0)),
          category: item.categoria || item.category || null
        })),
        payment_method: 'card',
        tenant_id: userId,
        user_id: userId,
        created_at: new Date().toISOString()
      });
      batchCount++;
      imported++;

      if (batchCount >= MAX_BATCH) {
        await batch.commit();
        batchCount = 0;
      }

    } catch (error) {
      console.error('Error processing sales group:', error);
    }
  }

  if (batchCount > 0) {
    await batch.commit();
  }

  if (imported > 0) {
    await updateSalesMetrics(userId, data);
  }

  return imported;
};

// Import transactions
const importTransactions = async (data: TransactionRow[], userId: string): Promise<number> => {
  let imported = 0;

  const mapTransactionType = (tipo: string): 'earned' | 'redeemed' | 'purchased_with' => {
    const tipoLower = tipo.toLowerCase();
    if (tipoLower.includes('ingreso') || tipoLower.includes('earn')) return 'earned';
    if (tipoLower.includes('egreso') || tipoLower.includes('gasto') || tipoLower.includes('redeem')) return 'redeemed';
    if (tipoLower.includes('compra') || tipoLower.includes('purchase')) return 'purchased_with';
    return 'earned';
  };

  const batch = writeBatch(db);
  let batchCount = 0;

  for (const row of data) {
    const amount = parseInt(String(row.monto || row.amount || 0));
    if (!amount) continue;

    const rawType = row.tipo || row.type || 'earned';
    const transactionData = {
      user_id: userId,
      tenant_id: userId,
      type: mapTransactionType(String(rawType)),
      amount: Math.abs(amount),
      description: row.descripcion || row.description || 'Imported transaction',
      cash_value: 0,
      created_at: new Date().toISOString()
    };

    const ref = doc(collection(db, "grain_transactions"));
    batch.set(ref, transactionData);
    imported++;
    batchCount++;

    if (batchCount >= 450) {
      await batch.commit();
      batchCount = 0;
    }
  }

  if (batchCount > 0) {
    await batch.commit();
  }

  return imported;
};

// Import Consumption Logs (CPI)
const importConsumptionLogs = async (data: ConsumptionRow[], userId: string): Promise<number> => {
  console.log(`🍽️ Starting consumption log import for user ${userId}`);
  let imported = 0;
  const batch = writeBatch(db);
  let batchCount = 0;

  for (const row of data) {
    const date = convertExcelDate(row.fecha || row.date);
    const item = row.menu || row.item || 'Menu del día';
    const planned = parseInt(String(row.comensales_planificados || row.planned_diners || 0));
    const served = parseInt(String(row.comensales_reales || row.served_diners || 0));

    if (!date) continue;

    const ref = doc(collection(db, "consumption_logs"));
    batch.set(ref, {
      user_id: userId,
      tenant_id: userId,
      date,
      item,
      planned_quantity: planned,
      served_quantity: served,
      difference: planned - served,
      type: 'menu_execution',
      source: 'import',
      created_at: new Date().toISOString()
    });

    imported++;
    batchCount++;

    if (batchCount >= 450) {
      await batch.commit();
      batchCount = 0;
    }
  }

  if (batchCount > 0) await batch.commit();
  return imported;
};

// Import Waste Logs (CPI)
const importWasteLogs = async (data: WasteLogRow[], userId: string): Promise<number> => {
  console.log(`🗑️ Starting waste log import for user ${userId}`);
  let imported = 0;
  const batch = writeBatch(db);
  let batchCount = 0;

  for (const row of data) {
    const date = convertExcelDate(row.fecha || row.date);
    const item = row.item || row.producto || row.nombre || 'Desconocido';
    const quantity = parseFloat(String(row.cantidad || row.quantity || 0));
    const reason = row.motivo || row.reason || 'Sobrante de producción';

    if (!quantity) continue;

    const ref = doc(collection(db, "waste_logs"));
    batch.set(ref, {
      user_id: userId,
      tenant_id: userId,
      date, // Support legacy date field if needed, or stick to created_at
      created_at: new Date(date).toISOString(), // Map excel date to created_at
      product_name: item,
      quantity_kg: quantity, // Assuming kg for public sector limits
      reason,
      status: 'recorded',
      source: 'import'
    });

    imported++;
    batchCount++;

    if (batchCount >= 450) {
      await batch.commit();
      batchCount = 0;
    }
  }

  if (batchCount > 0) await batch.commit();
  return imported;
};

export const dataImportService = {
  async processImportedData(jsonData: any[], userId: string): Promise<DataImportResult> {
    try {
      const normalizedData = normalizeKeys(jsonData);
      const dataType = detectDataType(normalizedData);

      if (dataType === 'unknown') {
        return {
          success: false,
          message: 'Could not detect data type. Expected headers for Products, Sales, Consumption (Menús), or Waste (Mermas).',
          dataType: 'unknown',
          recordsImported: 0
        };
      }

      let recordsImported = 0;

      switch (dataType) {
        case 'products':
          recordsImported = await importProducts(normalizedData, userId);
          if (recordsImported > 0) {
            geminiService.generateOnboardingAnalysis(userId, normalizedData, 'products');
          }
          break;
        case 'sales':
          recordsImported = await importSales(normalizedData, userId);
          break;
        case 'transactions':
          recordsImported = await importTransactions(normalizedData, userId);
          break;
        case 'consumption':
          recordsImported = await importConsumptionLogs(normalizedData, userId);
          break;
        case 'waste':
          recordsImported = await importWasteLogs(normalizedData, userId);
          break;
      }


      return {
        success: recordsImported > 0,
        message: `Successfully imported ${recordsImported} ${dataType} records`,
        dataType,
        recordsImported
      };
    } catch (error) {
      console.error('Error processing imported data:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error occurred',
        dataType: 'unknown',
        recordsImported: 0
      };
    }
  }
};
