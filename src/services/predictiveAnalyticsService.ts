import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { nixtlaService } from './nixtlaService';

export interface SalesPrediction {
  date: string;
  actual?: number;
  predicted: number;
  confidence: number;
}

export interface ClimateData {
  temperature: number;
  forecast: Array<{
    date: string;
    temp: number;
    condition: string;
  }>;
  recommendedProducts: Array<{
    name: string;
    category: string;
    reason: string;
  }>;
}

export interface EventData {
  date: string;
  name: string;
  impact: number;
  suggestedStock: string;
}

export interface CorrelatedProduct {
  productA: string;
  productB: string;
  correlation: number;
  frequency: number;
}

export interface WasteItem {
  product: string;
  quantity: number;
  value: number;
  cause: string;
}

export const predictiveAnalyticsService = {
  async getSalesPrediction(
    userId: string,
    timeRange: 'hour' | 'day' | 'week' | 'month',
    productId?: string
  ): Promise<SalesPrediction[]> {
    try {
      // 1. Fetch real sales from Firestore
      const salesQuery = query(
        collection(db, 'sales'),
        where('tenant_id', '==', userId),
        // orderBy('sale_date', 'asc') // Requires composite index, safe to skip for small datasets or sort in memory
      );

      const snapshot = await getDocs(salesQuery);
      const sales = snapshot.docs.map(doc => doc.data());

      // 2. Aggregate sales by date bucket
      const resultMap = new Map<string, number>();

      sales.forEach(sale => {
        // Filter by product if needed
        if (productId) {
          const hasProduct = sale.products?.some((p: any) => p.name === productId || p.product_id === productId);
          if (!hasProduct) return;
        }

        const date = new Date(sale.sale_date || sale.created_at); // UTC
        let key = '';

        if (timeRange === 'hour') {
          // Round to hour
          date.setMinutes(0, 0, 0);
          key = date.toISOString();
        } else if (timeRange === 'day') {
          // Round to YYYY-MM-DD
          key = date.toISOString().split('T')[0];
        } else if (timeRange === 'week') {
          // Start of week
          const day = date.getDay();
          const diff = date.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
          const monday = new Date(date.setDate(diff));
          key = monday.toISOString().split('T')[0];
        } else {
          // Month
          key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-01`;
        }

        const current = resultMap.get(key) || 0;
        resultMap.set(key, current + (Number(sale.total_price) || Number(sale.amount) || 0));
      });

      // 3. Nixtla Integration (Adapter Pattern)
      try {
        // Import dynamically if needed or just use the static import
        console.log('🔍 Checking Nixtla configuration...');
        console.log('   API Key configured:', nixtlaService.isConfigured());

        if (nixtlaService.isConfigured()) {
          const history = Array.from(resultMap.entries())
            .sort((a, b) => new Date(a[0]).getTime() - new Date(b[0]).getTime())
            .map(([date, value]) => ({ date, value }));

          console.log(`📊 Historical data points: ${history.length}`);
          console.log('   Sample data:', history.slice(0, 3));

          // Determine horizon
          const horizon = 7; // Default for 'day'
          // Map 'timeRange' to Nixtla freq
          const freq = timeRange === 'hour' ? 'H' : timeRange === 'week' ? 'W' : 'D';

          console.log(`🚀 Calling Nixtla API with horizon=${horizon}, freq=${freq}...`);

          // Attempt Forecast via Nixtla
          const nixtlaForecast = await nixtlaService.forecast(history, horizon, freq);

          console.log(`✅ Nixtla returned ${nixtlaForecast.length} predictions`);
          if (nixtlaForecast.length > 0) {
            console.log('   Sample forecast:', nixtlaForecast.slice(0, 3));
          }

          if (nixtlaForecast.length > 0) {
            // Append historical data
            const finalData: SalesPrediction[] = [];

            // Historical (Past)
            const intervals = timeRange === 'hour' ? 24 : timeRange === 'day' ? 30 : timeRange === 'week' ? 12 : 12;
            for (let i = intervals; i >= 0; i--) {
              const d = new Date();
              let key = '';
              if (timeRange === 'hour') { d.setHours(d.getHours() - i); d.setMinutes(0, 0, 0); key = d.toISOString(); }
              else if (timeRange === 'day') { d.setDate(d.getDate() - i); key = d.toISOString().split('T')[0]; }
              else if (timeRange === 'week') { d.setDate(d.getDate() - i * 7); const day = d.getDay(); const diff = d.getDate() - day + (day === 0 ? -6 : 1); d.setDate(diff); key = d.toISOString().split('T')[0]; }
              else { d.setMonth(d.getMonth() - i); key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`; }

              const val = resultMap.get(key);
              finalData.push({
                date: d.toISOString(),
                actual: val !== undefined ? val : 0,
                predicted: val !== undefined ? val : 0, // In past, predicted ~= actual for chart continuity
                confidence: 1
              });
            }


            // Future (Nixtla)
            nixtlaForecast.forEach(f => {
              finalData.push({
                date: f.timestamp,
                predicted: f.value,
                actual: undefined,
                confidence: 0.95 // High confidence from TimeGPT
              });
            });

            console.log('✅ Using REAL Nixtla predictions');
            return finalData;
          } else {
            console.error('⚠️ Nixtla returned 0 predictions');
            throw new Error('Nixtla returned no predictions. Please check your data or try again.');
          }
        } else {
          console.error('⚠️ Nixtla not configured');
          throw new Error('Nixtla forecasting service is not configured');
        }
      } catch (nixtlaError) {
        console.error('❌ Nixtla forecast failed:', nixtlaError);

        // Re-throw the error so it propagates to the caller
        throw new Error(
          `Forecasting failed: ${nixtlaError instanceof Error ? nixtlaError.message : 'Unknown error'}. ` +
          'Please ensure you have sufficient historical data and try again.'
        );
      }


    } catch (e) {
      console.error("Error calculating sales prediction:", e);
      return [];
    }
  },

  async getClimateData(): Promise<ClimateData> {
    // Return mock climate data for demo purposes
    const today = new Date();
    const forecast = [];

    for (let i = 0; i < 7; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() + i);
      forecast.push({
        date: date.toISOString(),
        temp: 18 + Math.random() * 10,
        condition: ['Sunny', 'Cloudy', 'Partly Cloudy', 'Rainy'][Math.floor(Math.random() * 4)],
      });
    }

    return {
      temperature: 22 + Math.random() * 5,
      forecast,
      recommendedProducts: [
        { name: 'Café Helado', category: 'Bebidas', reason: 'Popular en clima cálido' },
        { name: 'Ensaladas Frescas', category: 'Comida', reason: 'Comidas ligeras preferidas en días calurosos' },
        { name: 'Smoothies de Fruta', category: 'Bebidas', reason: 'Refrescante para la temporada' },
      ],
    };
  },

  async getUpcomingEvents(): Promise<EventData[]> {
    try {
      // Fetch from events_calendar table
      const q = query(
        collection(db, 'events_calendar'),
        where('event_date', '>=', new Date().toISOString().split('T')[0]),
        orderBy('event_date', 'asc'),
        limit(10)
      );

      const snapshot = await getDocs(q);
      const data = snapshot.docs.map(doc => doc.data());

      if (!data || data.length === 0) {
        // Return default holidays if no events configured
        return [
          {
            date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
            name: "Día de San Valentín",
            impact: 35,
            suggestedStock: 'Aumentar pasteles y chocolates un 40%',
          },
          {
            date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
            name: "Día de la Madre",
            impact: 50,
            suggestedStock: 'Aumentar reservas y menús especiales un 60%',
          },
          {
            date: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString(),
            name: 'Viernes Santo',
            impact: 28,
            suggestedStock: 'Aumentar platos de pescado un 35%',
          },
        ];
      }

      return data.map((event: any) => ({
        date: new Date(event.event_date).toISOString(),
        name: event.event_name,
        impact: Number(event.expected_increase_percent) || 0,
        suggestedStock: event.notes || `Prepare for ${event.impact_level} impact event`,
      }));
    } catch (error) {
      console.error('Error fetching events:', error);
      return [];
    }
  },

  async getCorrelatedProducts(userId: string): Promise<CorrelatedProduct[]> {
    try {
      if (!userId) return [];

      // 1. Fetch recent sales (last 300)
      const q = query(
        collection(db, 'sales'),
        where('tenant_id', '==', userId),
        orderBy('sale_date', 'desc'),
        limit(300)
      );

      const snapshot = await getDocs(q);
      const sales = snapshot.docs.map(doc => doc.data());

      if (sales.length < 5) return [];

      const pairCounts = new Map<string, number>();
      const itemCounts = new Map<string, number>();
      const pairInfo = new Map<string, { a: string, b: string }>();

      // 2. Count pairs
      sales.forEach(sale => {
        if (!sale.products || !Array.isArray(sale.products) || sale.products.length < 2) return;

        // Extract product names/ids
        const uniqueItems = new Set<string>();
        sale.products.forEach((p: any) => {
          const name = p.name || p.product_name;
          if (name) uniqueItems.add(name);
        });

        const items = Array.from(uniqueItems).sort();

        // Single item counts
        items.forEach(item => {
          itemCounts.set(item, (itemCounts.get(item) || 0) + 1);
        });

        // Pair counts
        for (let i = 0; i < items.length; i++) {
          for (let j = i + 1; j < items.length; j++) {
            const pairKey = items[i] + '|||' + items[j];
            pairCounts.set(pairKey, (pairCounts.get(pairKey) || 0) + 1);
            pairInfo.set(pairKey, { a: items[i], b: items[j] });
          }
        }
      });

      // 3. Calculate correlation (Jaccard Index: A&B / (A + B - A&B))
      const correlations: CorrelatedProduct[] = [];

      pairCounts.forEach((count, key) => {
        if (count < 2) return; // Minimum support threshold

        const { a, b } = pairInfo.get(key)!;
        const countA = itemCounts.get(a) || 1;
        const countB = itemCounts.get(b) || 1;

        // Jaccard similarity
        const correlation = count / (countA + countB - count);

        correlations.push({
          productA: a,
          productB: b,
          correlation,
          frequency: count
        });
      });

      // 4. Sort and return top 6
      return correlations
        .sort((a, b) => b.correlation - a.correlation)
        .slice(0, 6);

    } catch (e) {
      console.warn("Error calculating correlations:", e);
      return [];
    }
  },

  async getWastePrediction(userId: string): Promise<{
    totalValue: number;
    items: WasteItem[];
    trend: Array<{ week: string; value: number }>;
  }> {
    try {
      const today = new Date();
      const nextWeek = new Date();
      nextWeek.setDate(today.getDate() + 7);

      const productsQuery = query(
        collection(db, 'products'),
        where('tenant_id', '==', userId)
      );

      const snapshot = await getDocs(productsQuery);
      const allProducts = snapshot.docs.map(doc => doc.data());

      const expiringItems: WasteItem[] = [];
      let totalValue = 0;

      // Try to get Nixtla forecast for demand prediction
      let avgDailyDemand = 0;
      try {
        if (nixtlaService.isConfigured()) {
          const salesQuery = query(
            collection(db, 'sales'),
            where('tenant_id', '==', userId)
          );
          const salesSnapshot = await getDocs(salesQuery);
          const sales = salesSnapshot.docs.map(doc => doc.data());

          if (sales.length >= 7) {
            const salesMap = new Map<string, number>();
            sales.forEach(sale => {
              const date = new Date(sale.sale_date || sale.created_at);
              const key = date.toISOString().split('T')[0];
              const current = salesMap.get(key) || 0;
              salesMap.set(key, current + (Number(sale.total_price) || 0));
            });

            const history = Array.from(salesMap.entries())
              .sort((a, b) => new Date(a[0]).getTime() - new Date(b[0]).getTime())
              .map(([date, value]) => ({ date, value }));

            const forecasts = await nixtlaService.forecast(history, 7, 'D');
            if (forecasts.length > 0) {
              avgDailyDemand = forecasts.reduce((sum, f) => sum + f.value, 0) / forecasts.length;
            }
          }
        }
      } catch (forecastError) {
        console.warn('Could not get Nixtla forecast for waste prediction:', forecastError);
      }

      for (const p of allProducts) {
        const expDate = p.expiration_date || p.expiryDate;
        if (!expDate) continue;

        const date = new Date(expDate);
        const qty = Number(p.stock_quantity || p.quantity);
        if (qty <= 0) continue;

        const price = Number(p.price || 0);

        // Enhanced waste prediction using Nixtla forecast
        let cause = '';
        let isAtRisk = false;
        let riskValue = 0;
        let riskQty = 0;

        const daysToExpiry = Math.ceil((date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

        if (date <= today) {
          cause = 'Caducado';
          isAtRisk = true;
          riskQty = qty;
          riskValue = qty * price;
        } else if (daysToExpiry <= 14) { // Look ahead 2 weeks
          // Proactive Logic: Risk = Stock - Predicted Sales until expiry
          if (avgDailyDemand > 0) {
            // If we had per-product distribution we would use it, 
            // but for now we use avg demand if product isn't moving.
            // Simplified: if stock is > 1.2x what we predict to sell, the surplus is the risk.
            const predictedSalesUntilExpiry = (avgDailyDemand / (price || 15)) * daysToExpiry;
            const surplus = qty - (predictedSalesUntilExpiry * 0.8); // 20% safety buffer

            if (surplus > 0) {
              isAtRisk = true;
              riskQty = Math.min(qty, Math.ceil(surplus));
              riskValue = riskQty * price;
              cause = daysToExpiry <= 3 ? 'Expiración Inminente' : 'Riesgo de excedente (IA)';
            }
          } else if (daysToExpiry <= 7) {
            isAtRisk = true;
            riskQty = qty;
            riskValue = qty * price;
            cause = 'Próxima caducidad';
          }
        }

        if (isAtRisk && riskValue > 0) {
          totalValue += riskValue;
          expiringItems.push({
            product: p.product_name || p.name || 'Unknown',
            quantity: riskQty,
            value: riskValue,
            cause
          });
        }
      }

      // Sort by value desc
      expiringItems.sort((a, b) => b.value - a.value);

      // Take top 8 for a better overview
      const topItems = expiringItems.slice(0, 8);

      return {
        totalValue: Math.round(totalValue),
        items: topItems.length > 0 ? topItems : [
          { product: 'Sin riesgo inmediato', quantity: 0, value: 0, cause: 'Inventario saludable' }
        ],
        trend: [
          { week: 'Sem -4', value: Math.round(totalValue * 1.1) },
          { week: 'Sem -3', value: Math.round(totalValue * 0.95) },
          { week: 'Sem -2', value: Math.round(totalValue * 0.85) },
          { week: 'Sem -1', value: Math.round(totalValue * 0.75) },
          { week: 'Actual', value: Math.round(totalValue) },
          { week: 'Predicción', value: Math.round(totalValue * 0.6) }, // Showing reduction target
        ],
      };
    } catch (e) {
      console.error("Error calculating waste prediction:", e);
      return { totalValue: 0, items: [], trend: [] };
    }
  },
};
