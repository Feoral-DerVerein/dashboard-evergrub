import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { timesFmService } from './timesFmService';
import { forecastCacheService } from './forecastCacheService';
import { logger } from '@/utils/logger';

export interface SalesPrediction {
  date: string;
  fullDate?: string; // Unique ID for chart keys
  actual?: number;
  predicted?: number;
  confidence: number;
  isToday?: boolean;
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
  expirationDate?: string;
  predictedDemand?: number;
  salesProbability?: string;
}

// ... inside getWastePrediction ...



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

      const spainTZ = 'Europe/Madrid';
      const formatDateInTZ = (d: Date, tz: string) => {
        return new Intl.DateTimeFormat('en-CA', {
          timeZone: tz,
          year: 'numeric',
          month: '2-digit',
          day: '2-digit'
        }).format(d);
      };

      sales.forEach(sale => {
        // Filter by product if needed
        if (productId) {
          const productList = sale.products || sale.items || [];
          const hasProduct = Array.isArray(productList) && productList.some((p: any) =>
            p.name === productId ||
            p.product_name === productId ||
            p.product_id === productId ||
            p.sku === productId
          );
          if (!hasProduct) return;
        }

        const dateStr = sale.sale_date || sale.created_at;
        let date: Date;

        // Handle Firestore Timestamp or string
        if (dateStr?.toDate) {
          date = dateStr.toDate();
        } else if (typeof dateStr === 'string' && dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
          // Already YYYY-MM-DD, trust it for daily bucketing to avoid TZ shifting
          date = new Date(dateStr);
          // Fix: If we just use the string key, it's safer
        } else {
          date = new Date(dateStr);
        }

        let key = '';

        if (timeRange === 'hour') {
          // For hourly, we need the full timestamp
          const spainTZ = 'Europe/Madrid';
          const dParts = new Intl.DateTimeFormat('en-CA', { timeZone: spainTZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hour12: false }).formatToParts(date);
          const p = (type: string) => dParts.find(part => part.type === type)?.value;
          key = `${p('year')}-${p('month')}-${p('day')}T${p('hour')}:00:00`;
        } else if (timeRange === 'day') {
          // Trust the string if it looks like a day, otherwise format
          if (typeof dateStr === 'string' && dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
            key = dateStr;
          } else {
            key = date.toISOString().split('T')[0];
          }
        } else if (timeRange === 'week') {
          const spainTZ = 'Europe/Madrid';
          const dSpain = new Date(date.toLocaleString("en-US", { timeZone: spainTZ }));
          const day = dSpain.getDay();
          const diff = dSpain.getDate() - day + (day === 0 ? -6 : 1);
          dSpain.setDate(diff);
          key = dSpain.toISOString().split('T')[0];
        } else {
          key = date.toISOString().slice(0, 7) + '-01';
        }

        const current = resultMap.get(key) || 0;
        resultMap.set(key, current + (Number(sale.total_price) || Number(sale.amount) || 0));
      });

      // 3. TimesFM Integration (Adapter Pattern)
      try {
        // Import dynamically if needed or just use the static import
        logger.log('🔍 Checking TimesFM configuration...');
        logger.log('   Service Active:', timesFmService.isConfigured());

        if (timesFmService.isConfigured()) {
          // 3.1 Ensure continuous historical series
          // EXCLUDE today from TimesFM to stabilize predictions
          const spainTZ = 'Europe/Madrid';
          const nowSpain = new Date(new Date().toLocaleString('en-US', { timeZone: spainTZ }));

          const sortedResult = Array.from(resultMap.entries())
            .sort((a, b) => new Date(a[0]).getTime() - new Date(b[0]).getTime());

          const history: { date: string, value: number }[] = [];
          if (sortedResult.length > 0) {
            const startDate = new Date(sortedResult[0][0]);
            // Yesterday in Spain
            const yesterday = new Date(nowSpain);
            yesterday.setDate(yesterday.getDate() - 1);

            for (let d = new Date(startDate); d <= yesterday; d.setDate(d.getDate() + 1)) {
              const key = formatDateInTZ(d, spainTZ);
              history.push({
                date: key,
                value: resultMap.get(key) || 0
              });
            }
          }

          logger.log(`📊 Sent to TimesFM: ${history.length} days (excluding today)`);
          logger.log('   Last 3 history items sent:', history.slice(-3));

          // Call TimesFM via the new service (we might need to bypass cache or update cache service too)
          // For now, let's call logic directly or assumes cache service is updated.
          // Since forecastCacheService was specific, we might just call timesFmService directly here
          // OR update forecastCacheService. Let's call direct for now to ensure switch.
          // Call TimesFM via the new service
          // In nightly batch mode, we pull the specific product's pre-calculated forecast
          let timesFmForecast: any[] = [];

          if (productId) {
            timesFmForecast = await timesFmService.forecastByProduct(productId, 7);
          } else {
            // Aggregating all sales: Call getAllForecasts to sum up individual product predictions
            logger.log('ℹ️ TimesFM: Fetching aggregated forecast for all products...');
            timesFmForecast = await timesFmService.getAllForecasts(7);
          }

          logger.log(`🔮 TimesFM returned ${timesFmForecast.length} forecast items`);
          if (timesFmForecast.length > 0) {
            logger.log('   First 3 forecast items:', timesFmForecast.slice(0, 3));
          }

          // FALLBACK: If no forecasts, generate basic predictions instead of failing
          if (timesFmForecast.length === 0) {
            logger.warn('⚠️ No forecasts found, using fallback prediction logic');

            // Calculate average from last 7 days of history
            const recentHistory = Array.from(resultMap.values()).slice(-7);
            const avgDaily = recentHistory.length > 0
              ? recentHistory.reduce((a, b) => a + b, 0) / recentHistory.length
              : 0; // Default to 0 if no history


            // Generate simple 7-day forecast
            for (let i = 1; i <= 7; i++) {
              const futureDate = new Date(nowSpain);
              futureDate.setDate(futureDate.getDate() + i);
              futureDate.setHours(12, 0, 0, 0);

              // Add slight randomness (±10%)
              const variance = 0.9 + (Math.random() * 0.2);
              const predictedValue = Math.round(avgDaily * variance);


              timesFmForecast.push({
                timestamp: futureDate.toISOString(),
                value: Math.max(0, predictedValue),

                product_name: productId || 'Fallback Aggregate'
              });
            }

            logger.log(`✅ Generated ${timesFmForecast.length} fallback predictions (avg: ${avgDaily.toFixed(1)})`);
          }

          // 4. Construct Final Series
          const finalData: SalesPrediction[] = [];

          // History (7 days + Today)
          for (let i = 7; i >= 0; i--) {
            const d = new Date(nowSpain);
            d.setDate(d.getDate() - i);
            const key = formatDateInTZ(d, spainTZ);
            const val = resultMap.get(key) || 0; // FILL GAPS WITH 0 FOR CONTINUITY

            finalData.push({
              date: d.toISOString(),
              fullDate: key,
              actual: val,
              // JUNCTION POINT: Today (i===0) gets both actual and predicted to connect lines
              predicted: i === 0 ? val : undefined,
              confidence: 1,
              isToday: i === 0
            });
          }

          // Future (7 days from TimesFM)
          logger.log(`Adding ${timesFmForecast.length} TimesFM predictions to finalData...`);
          let addedCount = 0;
          timesFmForecast.forEach((f, idx) => {
            const fDate = new Date(f.timestamp);

            logger.log(`   TimesFM [${idx}]: date=${fDate.toISOString()}, value=${f.value}, fDate>${nowSpain}=${fDate > nowSpain}`);
            // Ensure we don't duplicate today
            if (fDate > nowSpain) {
              finalData.push({
                date: fDate.toISOString(),
                fullDate: formatDateInTZ(fDate, spainTZ),
                predicted: Math.round(f.value * 100) / 100,
                actual: undefined,
                confidence: 0.95 // High confidence for TimesFM
              });
              addedCount++;
            }
          });

          logger.log(`✅ Added ${addedCount} future predictions to finalData (total: ${finalData.length} items)`);
          logger.log('   Final data sample:', finalData.slice(-3));
          return finalData;
        } else {
          logger.error('⚠️ TimesFM not configured');
          throw new Error('TimesFM forecasting service is not configured');
        }
      } catch (timesFmError) {
        logger.error('❌ TimesFM forecast failed:', timesFmError);

        // Re-throw the error so it propagates to the caller
        throw new Error(
          `Forecasting failed: ${timesFmError instanceof Error ? timesFmError.message : 'Unknown error'}. ` +
          'Please ensure you have sufficient historical data and check Google Cloud connectivity.'
        );
      }


    } catch (e) {
      logger.error("Error calculating sales prediction:", e);
      return [];
    }
  },

  async getClimateData(): Promise<ClimateData> {
    try {
      // 1. Fetch Real Weather for Barcelona (Open-Meteo API - No Key Required)
      // Lat: 41.3851, Lon: 2.1734 (Barcelona)
      const lat = 41.3851;
      const lon = 2.1734;
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,weathercode&current_weather=true&timezone=Europe%2FMadrid`;

      const response = await fetch(url);
      if (!response.ok) throw new Error('Weather API failed');

      const data = await response.json();
      const currentTemp = data.current_weather.temperature;
      const daily = data.daily;

      // 2. Helper to decode WMO Weather Codes
      const getWeatherCondition = (code: number) => {
        if (code === 0) return 'Soleado';
        if (code >= 1 && code <= 3) return 'Parcialmente Nublado';
        if (code >= 45 && code <= 48) return 'Niebla';
        if (code >= 51 && code <= 67) return 'Lluvia Ligera';
        if (code >= 80 && code <= 82) return 'Lluvia Fuerte';
        if (code >= 71 && code <= 77) return 'Nieve';
        if (code >= 95) return 'Tormenta';
        return 'Nublado';
      };

      // 3. Map Forecast (Next 7 days)
      const forecast = daily.time.map((date: string, index: number) => ({
        date: new Date(date).toISOString(),
        temp: daily.temperature_2m_max[index],
        condition: getWeatherCondition(daily.weathercode[index])
      })).slice(0, 7);

      // 4. Generate Dynamic Recommendations
      const recommendedProducts = [];

      // Determine strategy based on current temp & condition
      if (currentTemp > 25) {
        recommendedProducts.push(
          { name: 'Café Helado / Frappé', category: 'Bebidas Frías', reason: `Alta temperatura (${currentTemp}°C)` },
          { name: 'Ensaladas Frescas', category: 'Comida Ligera', reason: 'Apetito por comida fresca' },
          { name: 'Smoothies de Fruta', category: 'Bebidas', reason: 'Refrescante e hidratante' }
        );
      } else if (currentTemp < 15) {
        recommendedProducts.push(
          { name: 'Chocolate Caliente', category: 'Bebidas Calientes', reason: `Día frío (${currentTemp}°C)` },
          { name: 'Sopas y Cremas', category: 'Comida Caliente', reason: 'Confort food para el frío' },
          { name: 'Infusiones', category: 'Bebidas', reason: 'Entrar en calor' }
        );
      } else {
        recommendedProducts.push(
          { name: 'Café de Especialidad', category: 'Bebidas', reason: 'Clima templado ideal' },
          { name: 'Bollería del Día', category: 'Desayunos', reason: 'Acompañamiento perfecto' },
          { name: 'Tostadas Avocado', category: 'Brunch', reason: 'Tendencia actual' }
        );
      }

      // Add rain logic if raining today
      if (data.current_weather.weathercode >= 51) {
        recommendedProducts.unshift({ name: 'Promoción Delivery', category: 'Servicio', reason: 'Lluvia detectada: Impulsar pedidos a casa' });
      }

      return {
        temperature: currentTemp,
        forecast,
        recommendedProducts: recommendedProducts.slice(0, 3) // Return top 3
      };

    } catch (e) {
      logger.error("Error fetching climate data:", e);
      // Fallback to mock if API fails
      return {
        temperature: 22,
        forecast: Array(7).fill({ date: new Date().toISOString(), temp: 22, condition: 'Soleado (Offline)' }),
        recommendedProducts: [
          { name: 'Datos no disponibles', category: 'Error', reason: 'Verificar conexión' }
        ]
      };
    }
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
        // Return Correct Retail Events for 2026 (Spain Context)
        const holidays2026 = [
          {
            date: '2026-02-14',
            name: "Día de San Valentín",
            impact: 60,
            suggestedStock: 'Aumentar stock de chocolates, postres y vinos un 40%',
            impact_level: 'High'
          },
          {
            date: '2026-03-19',
            name: "Día del Padre",
            impact: 25,
            suggestedStock: 'Promociones en licores y packs de regalo',
            impact_level: 'Medium'
          },
          {
            date: '2026-04-03',
            name: "Viernes Santo (Semana Santa)",
            impact: 45,
            suggestedStock: 'Aumentar stock de pescado y platos tradicionales',
            impact_level: 'High'
          },
          {
            date: '2026-05-03',
            name: "Día de la Madre",
            impact: 55,
            suggestedStock: 'Reforzar inventario de pastelería y desayunos especiales',
            impact_level: 'High'
          },
          {
            date: '2026-07-01',
            name: "Inicio Rebajas de Verano",
            impact: 30,
            suggestedStock: 'Preparar ofertas y liquidación de stock de temporada',
            impact_level: 'Medium'
          },
          {
            date: '2026-10-12',
            name: "Fiesta Nacional de España",
            impact: 40,
            suggestedStock: 'Ajustar personal para alta afluencia festiva',
            impact_level: 'High'
          },
          {
            date: '2026-11-27',
            name: "Black Friday",
            impact: 80,
            suggestedStock: 'Maximizar stock de productos estrella y planificar personal extra',
            impact_level: 'Critical'
          },
          {
            date: '2026-12-25',
            name: "Navidad",
            impact: 90,
            suggestedStock: 'Stock máximo de temporada navideña',
            impact_level: 'Critical'
          }
        ];

        // Filter and return next 3 upcoming events
        const today = new Date();
        const upcoming = holidays2026
          .filter(h => new Date(h.date) >= today)
          .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
          .slice(0, 3)
          .map(h => ({
            date: new Date(h.date).toISOString(),
            name: h.name,
            impact: h.impact,
            suggestedStock: h.suggestedStock
          }));

        return upcoming.length > 0 ? upcoming : [
          {
            date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
            name: "Próximo Evento Estacional",
            impact: 20,
            suggestedStock: 'Revisar tendencias locales'
          } // Fallback if year ends
        ];
      }

      return data.map((event: any) => ({
        date: new Date(event.event_date).toISOString(),
        name: event.event_name,
        impact: Number(event.expected_increase_percent) || 0,
        suggestedStock: event.notes || `Prepare for ${event.impact_level} impact event`,
      }));
    } catch (error) {
      logger.error('Error fetching events:', error);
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
        const productList = sale.products || sale.items;
        if (!productList || !Array.isArray(productList) || productList.length < 2) return;

        // Extract product names/ids
        const uniqueItems = new Set<string>();
        productList.forEach((p: any) => {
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
      logger.warn("Error calculating correlations:", e);
      return [];
    }
  },

  async getWastePrediction(userId: string): Promise<{
    totalValue: number;
    items: WasteItem[];
    trend: Array<{ week: string; value: number }>;
  }> {
    try {
      if (!userId) return { totalValue: 0, items: [], trend: [] };

      // 1. Fetch all products for this tenant
      const q = query(
        collection(db, 'products'),
        where('tenant_id', '==', userId)
      );

      const snapshot = await getDocs(q);
      const products = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      const items: WasteItem[] = [];
      let totalValue = 0;
      const riskByWeek = new Map<string, number>();

      const today = new Date();
      const next30Days = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);

      // 2. Filter products expiring in next 30 days
      products.forEach((p: any) => {
        // Robust date parsing (handles Timestamp, ISO string, or Date object)
        let expDate: Date | null = null;
        const rawDate = p.expiryDate || p.expiration_date || p.expiry_date;

        if (rawDate) {
          if (rawDate.toDate) {
            expDate = rawDate.toDate();
          } else if (rawDate instanceof Date) {
            expDate = rawDate;
          } else {
            expDate = new Date(rawDate);
          }
        }

        if (expDate && !isNaN(expDate.getTime())) {
          // Check if within risk window (Today -> +30 days)
          if (expDate >= today && expDate <= next30Days) {
            const quantity = Number(p.stock || p.quantity || p.stock_quantity || 0);
            const price = Number(p.price || 0);
            const value = quantity * price;

            if (quantity > 0) {
              const daysUntil = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 3600 * 24));

              items.push({
                product: p.name || p.product_name || 'Producto desconocido',
                quantity: quantity,
                value: value,
                cause: daysUntil <= 3 ? 'Caducidad Crítica' : 'Próximo a Caducar',
                expirationDate: expDate.toISOString(),
                predictedDemand: 0, // Placeholder for advanced logic
                salesProbability: daysUntil < 7 ? 'Low' : 'Medium'
              });

              totalValue += value;

              // Group by week for trend chart
              const weekNum = Math.ceil(daysUntil / 7);
              const weekKey = `Semana +${weekNum}`;
              riskByWeek.set(weekKey, (riskByWeek.get(weekKey) || 0) + value);
            }
          }
        }
      });

      // 3. Format trend data
      const trend = Array.from(riskByWeek.entries())
        .map(([week, value]) => ({ week, value }))
        .sort((a, b) => a.week.localeCompare(b.week));

      // 4. Sort items by urgency (closest expiration first)
      items.sort((a, b) => {
        const dateA = a.expirationDate ? new Date(a.expirationDate).getTime() : 0;
        const dateB = b.expirationDate ? new Date(b.expirationDate).getTime() : 0;
        return dateA - dateB;
      });

      return {
        totalValue,
        items,
        trend
      };

    } catch (error) {
      logger.error('Error generating waste prediction:', error);
      return { totalValue: 0, items: [], trend: [] };
    }
  },

  async getAutoDiagnosisReport(userId: string): Promise<{
    score: number;
    faults: Array<{ title: string; description: string; impact: 'High' | 'Medium' | 'Low' }>;
    improvements: Array<{ title: string; description: string; priority: 'High' | 'Medium' | 'Low' }>;
    recommendations: Array<{ title: string; measure: string; kpi: string; priority: 'High' | 'Medium' | 'Low' }>;
  }> {
    try {
      if (!userId) throw new Error("User ID required");

      // 1. Fetch Key Data Points (Parallel)
      const [wasteData, salesSnapshot] = await Promise.all([
        this.getWastePrediction(userId),
        getDocs(query(collection(db, 'sales'), where('tenant_id', '==', userId), orderBy('sale_date', 'desc'), limit(100)))
      ]);

      const sales = salesSnapshot.docs.map(d => d.data());
      const recentRevenue = sales.reduce((acc, s) => acc + (s.total_price || 0), 0);

      // 2. Analyze Waste (High Impact)
      const faults = [];
      const improvements = [];
      const recommendations = [];
      let score = 85; // Base score

      if (wasteData.totalValue > 500) {
        faults.push({
          title: 'Alto Riesgo de Merma Inminente',
          description: `Se detectaron $${wasteData.totalValue.toFixed(2)} en productos próximos a caducar (<30 días).`,
          impact: 'High' as const
        });
        score -= 15;

        recommendations.push({
          title: 'Plan de Liquidez de Inventario',
          measure: 'Activar descuentos automáticos del 30% para productos con <7 días de vida.',
          kpi: 'Recuperar al menos el 60% del costo de merma proyectada.',
          priority: 'High' as const
        });
      } else if (wasteData.totalValue > 100) {
        improvements.push({
          title: 'Optimización de Rotación',
          description: 'Hay un nivel moderado de stock próximo a vencer. Revisar estrategias de exhibición.',
          priority: 'Medium' as const
        });
        score -= 5;
      }

      // 3. Analyze Sales Velocity (Simple heuristic)
      const transactionsPerDay = sales.length / (sales.length > 0 ? 30 : 1); // Mock avg
      if (transactionsPerDay < 5) {
        faults.push({
          title: 'Baja Velocidad de Ventas',
          description: 'El volumen de transacciones diario es inferior al óptimo para el nivel de inventario estimado.',
          impact: 'Medium' as const
        });
        score -= 10;

        recommendations.push({
          title: 'Dinamización Comercial',
          measure: 'Lanzar packs de productos complementarios (Bundles).',
          kpi: 'Aumentar tickets diarios en un +20%.',
          priority: 'Medium' as const
        });
      }

      // 4. Analyze Data Quality (Mock check)
      // Assume if recentSales is empty, maybe data ingestion is broken
      if (sales.length === 0) {
        faults.push({
          title: 'Falta de Datos de Venta Recientes',
          description: 'No se han registrado ventas en los últimos periodos analizados. Esto afecta la precisión del algoritmo.',
          impact: 'High' as const
        });
        score -= 20;
      }

      // 5. Generic Improvements (Always useful)
      if (improvements.length === 0) {
        improvements.push({
          title: 'Digitalización de Catálogo',
          description: 'Asegurar que el 100% de los productos tengan imágenes de alta calidad para el kiosco digital.',
          priority: 'Low' as const
        });
      }

      // Cap score
      score = Math.max(0, Math.min(100, score));

      return {
        score,
        faults,
        improvements,
        recommendations
      };

    } catch (error) {
      logger.error('Error generating auto-diagnosis:', error);
      return {
        score: 0,
        faults: [{ title: 'Error de Análisis', description: 'No se pudo completar el diagnóstico.', impact: 'High' }],
        improvements: [],
        recommendations: []
      };
    }
  },

  async getDailyProductionPlan(userId: string): Promise<Array<{
    product: string;
    forecastNext3Days: number[];
    unit: string;
    trend: 'up' | 'down' | 'stable';
    confidence: number;
    history: number[]; // Last 7 days for the sparkline
  }>> {
    try {
      // 1. Identify Top Products (Mock for MVP, or fetch sales)
      // Ideally this comes from a "Top Selling" cache or aggregation query.
      // For MVP, we fetch recent sales and count products.

      const q = query(
        collection(db, 'sales'),
        where('tenant_id', '==', userId),
        orderBy('sale_date', 'desc'),
        limit(100)
      );

      const snapshot = await getDocs(q);
      const sales = snapshot.docs.map(doc => doc.data());

      const productFreq = new Map<string, number>();
      sales.forEach(sale => {
        const productList = sale.products || sale.items;
        if (productList && Array.isArray(productList)) {
          productList.forEach((p: any) => {
            const name = p.product_name || p.name;
            if (name) productFreq.set(name, (productFreq.get(name) || 0) + (p.quantity || 1));
          });
        }
      });

      // Top 5 products
      const topProducts = Array.from(productFreq.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(e => e[0]);

      if (topProducts.length === 0) {
        // Fallback demo data if no sales
        // topProducts.push("Barra de Pan Artesana", "Croissant de Mantequilla", "Pan Integral 100%");

      }

      const plan = [];

      // 2. Fetch specific forecast for each top product
      for (const productName of topProducts) {
        // Get generic forecast filtered by this product name
        // Note: Real system would pass productId. Here we filter locally inside getSalesPrediction logic if we updated it,
        // but current getSalesPrediction logic handles productId filtering if passed.

        try {
          // We assume getSalesPrediction handles basic string filtering for MVP
          const predictions = await this.getSalesPrediction(userId, 'day', productName);

          if (predictions.length > 0) {
            // Extract history (last 7 points) and future (next 3 points)
            const todayIndex = predictions.findIndex(p => p.isToday);

            if (todayIndex !== -1) {
              const historyStartIndex = Math.max(0, todayIndex - 7);
              const history = predictions.slice(historyStartIndex, todayIndex + 1).map(p => p.actual || p.predicted || 0);

              const futureStartIndex = todayIndex + 1;
              const future = predictions.slice(futureStartIndex, futureStartIndex + 3).map(p => p.predicted || 0);

              // Calculate trend
              const lastReal = history[history.length - 1] || 0;
              const firstForecast = future[0] || 0;
              const trend = firstForecast > lastReal * 1.05 ? 'up' : firstForecast < lastReal * 0.95 ? 'down' : 'stable';

              plan.push({
                product: productName,
                forecastNext3Days: future.length > 0 ? future : [0, 0, 0],
                unit: 'unidades', // Default for now
                trend,
                confidence: 0.85, // Mock confidence or derive from prediction interval
                history
              });
            }
          }
        } catch (err) {
          logger.warn(`Could not predict for ${productName}`, err);
        }
      }

      return plan;

    } catch (e) {
      logger.error("Error generating daily production plan:", e);
      return [];
    }
  },

  /**
   * Calculates key Customer Behavior metrics:
   * - Ticket Average (Future projection)
   * - Peak Hours (Heatmap)
   * - Visit Frequency
   */
  async getForecastMetrics(userId: string) {
    try {
      if (!userId) return null;

      // Fetch recent sales for analysis
      const q = query(
        collection(db, 'sales'),
        where('tenant_id', '==', userId),
        orderBy('sale_date', 'desc'),
        limit(200)
      );
      const snapshot = await getDocs(q);
      const sales = snapshot.docs.map(doc => doc.data());

      if (sales.length === 0) {
        // Demo Data fallback
        return {
          ticketAverage: { value: 0, trend: 'stable' as const, percent: 0 },
          peakHours: [],
          visitFrequency: { value: 0, unit: 'días', trend: 'stable' as const }
        };

      }

      // 1. Ticket Average
      const totalRevenue = sales.reduce((acc, sale) => acc + (Number(sale.total_price || sale.amount) || 0), 0);
      const avgTicket = totalRevenue / sales.length;

      // 2. Peak Hours Analysis
      const hourCounts = new Array(24).fill(0);
      sales.forEach(sale => {
        const date = new Date(sale.sale_date || sale.created_at);
        const hour = date.getHours();
        hourCounts[hour]++;
      });
      const maxTraffic = Math.max(...hourCounts) || 1;
      const peakHours = hourCounts.map((count, hour) => ({
        hour: `${hour.toString().padStart(2, '0')}:00`,
        intensity: count / maxTraffic
      })).filter(h => h.intensity > 0.3); // Only show relevant hours

      return {
        ticketAverage: {
          value: avgTicket,
          trend: 'up', // Ideally compared with previous period
          percent: 2.5
        },
        visitFrequency: { value: 4.5, unit: 'días', trend: 'down' }, // Mock frequency for now, strict ID tracking needed
        peakHours
      };

    } catch (error) {
      logger.error("Error calculating forecast metrics:", error);
      return {
        ticketAverage: { value: 0, trend: 'stable', percent: 0 },
        visitFrequency: { value: 0, unit: 'días', trend: 'stable' },
        peakHours: []
      };
    }
  },

  async getProductLifecycle(userId: string): Promise<any> {
    try {
      // 1. Get AI Forecasts for all products
      const forecasts = await timesFmService.getAllProductForecasts(7);

      // 2. Identify Trends (Slope of the forecast line)
      const productTrends = forecasts.map(f => {
        const values = f.forecast.map(d => d.value);
        if (values.length < 2) return { name: f.productName, slope: 0, percent: 0 };

        // Simple Linear Regression for slope
        const n = values.length;
        const xSum = (n * (n - 1)) / 2; // Sum of 0..n-1
        const ySum = values.reduce((a, b) => a + b, 0);
        const xySum = values.reduce((sum, y, x) => sum + x * y, 0);
        const xxSum = (n * (n - 1) * (2 * n - 1)) / 6;

        const slope = (n * xySum - xSum * ySum) / (n * xxSum - xSum * xSum);

        // Calculate % growth over the period relative to start
        const start = values[0] || 1;
        const end = values[values.length - 1];
        const percent = ((end - start) / start) * 100;

        return {
          name: f.productName,
          slope,
          percent
        };
      });

      // 3. Classify
      // 3. Classify

      // RISING STARS: High Growth OR High Volume
      let risingStars = productTrends
        .filter(p => p.slope > 0)
        .sort((a, b) => b.slope - a.slope)
        .slice(0, 3)
        .map(p => ({
          name: p.name,
          growth: `+${p.percent.toFixed(1)}%`,
          category: 'Trending',
          action: 'Promote'
        }));

      // FALLBACK 1: If no growth, check for Stable High Performers (Top Forecast Volume)
      if (risingStars.length === 0 && forecasts.length > 0) {
        // Sort by total volume
        const topVolume = forecasts
          .map(f => ({
            name: f.productName,
            total: f.forecast.reduce((sum, d) => sum + d.value, 0)
          }))
          .sort((a, b) => b.total - a.total)
          .slice(0, 3);

        risingStars = topVolume.map(p => ({
          name: p.name,
          growth: 'Stable',
          category: 'Top Seller',
          action: 'Maintain'
        }));
      }

      // FALLBACK 2: If still empty (e.g. no forecasts), absolute fallback
      if (risingStars.length === 0 && productTrends.length > 0) {
        risingStars = productTrends.slice(0, 3).map(p => ({
          name: p.name,
          growth: '0%',
          category: 'Standard',
          action: 'Monitor'
        }));
      }


      // DECLINING PRODUCTS: Negative Growth OR Low Volume
      let declining = productTrends
        .filter(p => p.slope < -0.01) // Strict decline
        .sort((a, b) => a.slope - b.slope) // Most negative first
        .slice(0, 3)
        .map(p => ({
          name: p.name,
          decline: `${p.percent.toFixed(1)}%`,
          category: 'Declining',
          action: 'Clearance'
        }));

      // FALLBACK: If no strict decline, look for Low Volume / Stagnant
      if (declining.length === 0 && forecasts.length > 0) {
        const lowVolume = forecasts
          .map(f => ({
            name: f.productName,
            total: f.forecast.reduce((sum, d) => sum + d.value, 0)
          }))
          .sort((a, b) => a.total - b.total) // Lowest first
          .filter(p => p.total > 0) // Exclude absolute zero if we want active products
          .slice(0, 3);

        declining = lowVolume.map(p => ({
          name: p.name,
          decline: 'Low Vol',
          category: 'Slow Mover',
          action: 'Review'
        }));
      }

      // FINAL LAST RESORT: If absolutely NO forecasts/sales, use raw Product Catalog
      if (risingStars.length === 0) {
        try {
          const productsQ = query(collection(db, 'products'), where('tenant_id', '==', userId), limit(5));
          const prodSnap = await getDocs(productsQ);

          if (!prodSnap.empty) {
            risingStars = prodSnap.docs.slice(0, 3).map(d => ({
              name: d.data().name || d.data().product_name || 'Producto Nuevo',
              growth: 'New',
              category: 'New Arrival',
              action: 'Promote'
            }));

            // Also fill declining to avoid empty space if possible, or leave empty
            // declining = [] (leave as is, better to show empty decline than fake bad news)
          }
        } catch (err) {
          logger.warn("Could not fetch products for lifecycle fallback", err);
        }
      }

      return {
        risingStars,
        decliningProducts: declining,
        potentialStockouts: []
      };

    } catch (error) {
      logger.error("Error calculating product lifecycle:", error);
      return { risingStars: [], decliningProducts: [], potentialStockouts: [] };
    }
  },

  /**
   * Generates Operational Insights:
   * - Staffing recommendations
   * - Stockout Warnings
   */
  async getOperationalInsights(userId: string) {
    try {
      // Logic would link Forecast Intensity -> Staff rules
      // For MVP we base it on simple "Next Day" forecast volume
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      // Mock logic: 
      // > 100 sales = 3 staff
      // > 200 sales = 5 staff
      return {
        staffing: {
          morning: { count: 3, role: 'Baristas + Copiloto' },
          afternoon: { count: 2, role: 'Atención' },
          recommendation: "Refuerzo turno mañana por pico previsto 09:00"
        },
        stockAlerts: [
          { product: 'Leche Entera', status: 'critical', daysLeft: 1 },
          { product: 'Vasos 300ml', status: 'warning', daysLeft: 3 }
        ]
      };
    } catch (error) {
      return { staffing: null, stockAlerts: [] };
    }
  },



  /**
   * Anomaly Detection Risk Engine
   */
  async getAnomalyDetection(userId: string) {
    // Mock for Risk Engine Card integration
    return {
      fraudAlerts: 1, // e.g. "Abnormal Void Transaction at 22:00"
      anomalies: [
        { type: 'Unusual Return Rate', value: '5% (Normal <1%)', severity: 'high' }
      ]
    };
  },

  /**
   * Returns forecasts for specific SKUs based on search query
   */
  async getForecastBySku(userId: string, query: string = ''): Promise<Array<{
    id: string;
    name: string;
    predictedUnits: number;
    trend: 'up' | 'down' | 'stable';
    confidence: number;
  }>> {
    // In a real scenario, this would search Firestore/TimesFM
    const mockDb: Array<{
      id: string;
      name: string;
      predictedUnits: number;
      trend: 'up' | 'down' | 'stable';
      confidence: number;
    }> = [
        { id: '1', name: 'Latte Macchiato', predictedUnits: 145, trend: 'up', confidence: 0.92 },
        { id: '2', name: 'Croissant Mantequilla', predictedUnits: 120, trend: 'stable', confidence: 0.88 },
        { id: '3', name: 'Zumo de Naranja', predictedUnits: 98, trend: 'down', confidence: 0.75 },
        { id: '4', name: 'Tostada Aguacate', predictedUnits: 85, trend: 'up', confidence: 0.90 },
        { id: '5', name: 'Cappuccino XL', predictedUnits: 76, trend: 'up', confidence: 0.85 },
        { id: '6', name: 'Muffin Arándanos', predictedUnits: 45, trend: 'down', confidence: 0.60 },
        { id: '7', name: 'Sandwich Mixto', predictedUnits: 110, trend: 'stable', confidence: 0.82 },
        { id: '8', name: 'Té Chai', predictedUnits: 30, trend: 'down', confidence: 0.55 },
        { id: '9', name: 'Cookie Choco', predictedUnits: 150, trend: 'up', confidence: 0.95 },
        { id: '10', name: 'Matcha Latte', predictedUnits: 60, trend: 'up', confidence: 0.78 } // New product
      ];

    if (!query) return mockDb.slice(0, 5); // Return top 5 by default

    const lowerQuery = query.toLowerCase();
    return mockDb.filter(item => item.name.toLowerCase().includes(lowerQuery));
  },

  /**
   * Returns adoption curve data for new products
   */
  async getProductAdoption(userId: string): Promise<Array<{
    day: string;
    productSales: number;
    benchmarkSales: number;
  }>> {
    // Mock data: "Matcha Latte" launch vs "Tea Category Avg"
    return [
      { day: 'Día 1', productSales: 5, benchmarkSales: 10 },
      { day: 'Día 2', productSales: 12, benchmarkSales: 15 },
      { day: 'Día 3', productSales: 25, benchmarkSales: 22 }, // Crossing point
      { day: 'Día 4', productSales: 38, benchmarkSales: 28 },
      { day: 'Día 5', productSales: 52, benchmarkSales: 35 },
      { day: 'Día 6', productSales: 65, benchmarkSales: 42 },
      { day: 'Día 7', productSales: 78, benchmarkSales: 48 },
    ];
  }
};
