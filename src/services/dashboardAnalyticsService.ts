export interface BusinessHealth {
  inventoryTurnover: number;
  wastePercentage: number;
  stockoutPercentage: number;
  volatileProducts: number;
  overallScore: number;
}

export interface DashboardAnalytics {
  totalSales: number;
  totalTransactions: number;
  averageOrderValue: number;
  salesGrowth: number;
  topSellingProduct: string;
  lowStockAlerts: number;
  wasteReduction: number; // kg
  co2Saved: number; // kg
  customerSatisfaction: number; // 0-5
}

export interface SalesForecast {
  next7Days: Array<{
    day: string;
    forecast: number;
    actual?: number;
    confidence: number;
    isToday?: boolean;
  }>;
  totalForecast: number;
  growthVsLastWeek: number;
  confidenceScore: number;
}

export interface RiskEngine {
  stockoutRisk: number;
  overstockRisk: number;
  weatherSensitivity: string;
  volatilityIndex: string;
  criticalProducts: Array<{
    sku: string;
    name: string;
    reason: string;
    severity: 'high' | 'medium' | 'low';
  }>;
}

export interface InfluencingFactor {
  factor: string;
  description: string;
  impact: string;
}

export interface TopProduct {
  name: string;
  riskLevelCode: 'high' | 'low' | 'overstock';
  currentStock: number;
  forecastDemand: number;
  avgDailySales: number;
  recommendationCode: 'maintain' | 'restock_urgent' | 'promote';
}

export interface Alert {
  title: string;
  titleCode?: string;
  description: string;
  descriptionCode?: string;
  descriptionParams?: Record<string, string | number>;
  severity: "critical" | "warning" | "info";
  timestamp: string;
}

export interface InfluencingFactor {
  factor: string;
  factorCode: string;
  description: string;
  descriptionCode: string;
  impact: string;
  impactCode: 'positive' | 'negative' | 'neutral';
}
export interface Recommendation {
  title: string;
  description: string;
  impact: 'High' | 'Medium' | 'Low';
  type: string;
  action: string;
  reason: string;
  priority: number;
}

export interface DailyImpactMetrics {
  co2Saved: string;
  wasteReduction: string;
  donatedMeals: string;
  savings: string;
}

export interface UrgentExpiryStats {
  todayCount: number;
  tomorrowCount: number;
  totalValue: number;
}

import { db } from '@/lib/firebase';
import { collection, getDocs, query, where, Timestamp } from 'firebase/firestore';
import { weatherService } from './weatherService';
import { salesService } from './salesService';

export const dashboardAnalyticsService = {
  async fetchInfluencingFactors(userId: string): Promise<InfluencingFactor[]> {
    // STRICT MODE: Real API Data
    try {
      // TODO: Get real lat/lon from store profile
      const weather = await weatherService.getCurrentWeather();
      if (weather) {
        const impact = weatherService.analyzeImpact(weather.weatherCode);
        return [{
          factor: "Clima Actual",
          factorCode: "influencing_factors.weather.title",
          description: `${impact.condition} (${weather.temperature}°C). ${impact.description}`,
          descriptionCode: "influencing_factors.weather.description",
          impact: impact.impact,
          impactCode: impact.impactCode as any
        }];
      }
    } catch (e) {
      console.error("Failed to load weather factor", e);
    }

    return [];
  },

  async fetchAlerts(userId: string): Promise<Alert[]> {
    if (!userId) return [];
    try {
      const productsQuery = query(collection(db, 'products'), where('tenant_id', '==', userId));
      const productsSnapshot = await getDocs(productsQuery);
      const products = productsSnapshot.docs.map(d => d.data());

      const alerts: Alert[] = [];

      // Alert 1: Low Stock
      const lowStock = products.filter((p: any) => (Number(p.stock_quantity) || 0) < 5);
      lowStock.forEach((p: any) => {
        alerts.push({
          title: "Low Stock Alert",
          titleCode: "alert.low_stock.title",
          description: `${p.product_name || p.name} is running low (${p.stock_quantity} left)`,
          descriptionCode: "alert.low_stock.description",
          descriptionParams: { productName: p.product_name || p.name, quantity: p.stock_quantity },
          severity: "warning",
          timestamp: new Date().toISOString()
        });
      });

      // Alert 2: Expiry (Mock logic if no dates, but try to use real)
      // Checks 'expiration_date'
      const today = new Date();
      products.forEach((p: any) => {
        if (p.expiration_date) {
          const expDate = new Date(p.expiration_date);
          const diffTime = expDate.getTime() - today.getTime();
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          if (diffDays <= 3 && diffDays >= 0) {
            alerts.push({
              title: "Expiry Warning",
              titleCode: "alert.expiry.title",
              description: `${p.product_name || p.name} expires in ${diffDays} days`,
              descriptionCode: "alert.expiry.warning_description",
              descriptionParams: { productName: p.product_name || p.name, days: diffDays },
              severity: "warning",
              timestamp: new Date().toISOString()
            });
          } else if (diffDays < 0) {
            alerts.push({
              title: "Expired Item",
              titleCode: "alert.expired.title",
              description: `${p.product_name || p.name} has expired!`,
              descriptionCode: "alert.expired.description",
              descriptionParams: { productName: p.product_name || p.name },
              severity: "critical",
              timestamp: new Date().toISOString()
            });
          }
        }
      });

      // Alert 3: AI Proactive Waste Risk
      try {
        const { predictiveAnalyticsService } = await import('./predictiveAnalyticsService');
        const wasteData = await predictiveAnalyticsService.getWastePrediction(userId);

        // Filter for high value risks with specific AI surplus cause
        const highRisks = wasteData.items.filter(item =>
          item.value > 10 && (item.cause.includes('IA') || item.cause.includes('excedente'))
        );

        highRisks.forEach((item: any) => {
          alerts.push({
            title: "Proactive Waste Alert (IA)",
            titleCode: "alert.waste_ia.title",
            description: `High risk for ${item.product}: Google TimesFM predicts surplus of ${item.quantity} units.`,
            descriptionCode: "alert.waste_ia.description",
            descriptionParams: { productName: item.product, quantity: item.quantity },
            severity: "critical",
            timestamp: new Date().toISOString()
          });
        });
      } catch (err) {
        console.warn("Could not fetch proactive alerts:", err);
      }

      if (alerts.length === 0) {
        alerts.push({
          title: "System Healthy",
          titleCode: "alert.system_healthy.title",
          description: "No critical alerts at this time.",
          descriptionCode: "alert.system_healthy.description",
          severity: "info",
          timestamp: new Date().toISOString()
        });
      }

      // Sort by severity (critical first) and then timestamp
      const severityMap = { critical: 0, warning: 1, info: 2 };
      alerts.sort((a, b) => severityMap[a.severity] - severityMap[b.severity]);

      return alerts.slice(0, 10); // Limit to top 10
    } catch (e) {
      return [];
    }
  },

  async fetchKPIMetrics(userId: string) {
    if (!userId) {
      return {
        co2Impact: { value: "0.0 t", rawValue: 0, change: "+0%" },
        wasteReduction: { value: "0.0 kg", description: "tasa de eficiencia" },
        operationalSavings: { value: "0 €", rawValue: 0, change: "+0%" }
      };
    }

    try {
      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

      // Fetch donations (last 30 days)
      const donationsQuery = query(
        collection(db, 'donations'),
        where('tenant_id', '==', userId),
        where('created_at', '>=', Timestamp.fromDate(thirtyDaysAgo))
      );
      const donationsSnap = await getDocs(donationsQuery);
      const donations = donationsSnap.docs.map(d => d.data());

      // Fetch donations (previous 30 days for comparison)
      const prevDonationsQuery = query(
        collection(db, 'donations'),
        where('tenant_id', '==', userId),
        where('created_at', '>=', Timestamp.fromDate(sixtyDaysAgo)),
        where('created_at', '<', Timestamp.fromDate(thirtyDaysAgo))
      );
      const prevDonationsSnap = await getDocs(prevDonationsQuery);
      const prevDonations = prevDonationsSnap.docs.map(d => d.data());

      // 3. Fetch Products to count Surprise Bags
      const productsQuery = query(collection(db, 'products'), where('tenant_id', '==', userId));
      // optimization: we might already have products if we reorganize, but for now just fetch
      const productsSnapshot = await getDocs(productsQuery);
      const allProducts = productsSnapshot.docs.map(d => d.data());
      const surpriseBagsCount = allProducts.filter((p: any) => p.isSurpriseBag === true).length;

      // Surprise Bag Impact Factors (as per KPI.tsx logic)
      const surpriseBagWasteKg = surpriseBagsCount * 2.5;
      const surpriseBagCo2Kg = surpriseBagsCount * 1.8;

      // START: Calculate total donated kg (assume 0.5 kg per unit if not specified)
      const donatedKg = donations.reduce((sum, d: any) => {
        const kg = d.kg || (d.quantity || 0) * 0.5;
        return sum + kg;
      }, 0);

      const prevDonatedKg = prevDonations.reduce((sum, d: any) => {
        const kg = d.kg || (d.quantity || 0) * 0.5;
        return sum + kg;
      }, 0);

      // Combine Donations + Surprise Bags
      const totalWasteReducedKg = donatedKg + surpriseBagWasteKg;

      // CO₂ saved: Donations (1kg=2.5kg CO2) + Surprise Bags (calculated above)
      const co2Saved = (donatedKg * 2.5) + surpriseBagCo2Kg;

      // Previous Period comparison (assuming 0 surprise bags growth for simple diff, or track history if available)
      const prevCo2Saved = prevDonatedKg * 2.5;

      const co2Change = prevCo2Saved > 0
        ? Math.round(((co2Saved - prevCo2Saved) / prevCo2Saved) * 100)
        : (co2Saved > 0 ? 100 : 0);

      // Calculate cost savings from donations AND revenue from surprise bags
      // Revenue from surprise bags (approx 15% assumption from KPI.tsx or real price?)
      // We'll trust KPI.tsx heuristic: Total Sales * 15%. But here we don't have total sales easily. 
      // Let's stick to "Operational Savings" = Value of goods saved.
      // Surprise bags usually recover cost.
      const donatedValue = donations.reduce((sum, d: any) => {
        return sum + (d.value_eur || (d.quantity || 0) * 2); // Assume 2€ per unit if not specified
      }, 0);

      // Value of surprise bags (assume avg price 5€ or recover cost)
      const surpriseBagValue = surpriseBagsCount * 5;

      const totalValueRecovered = donatedValue + surpriseBagValue;

      const prevDonatedValue = prevDonations.reduce((sum, d: any) => {
        return sum + (d.value_eur || (d.quantity || 0) * 2);
      }, 0);

      const savingsChange = prevDonatedValue > 0
        ? Math.round(((totalValueRecovered - prevDonatedValue) / prevDonatedValue) * 100)
        : (totalValueRecovered > 0 ? 100 : 0);

      // Waste reduction calculation
      const wasteReductionPercent = donatedKg > 0 ? Math.min(95, Math.round((donatedKg / (donatedKg + 50)) * 100)) : 0;

      return {
        co2Impact: {
          value: co2Saved >= 1000 ? `${(co2Saved / 1000).toFixed(1)} t` : `${co2Saved.toFixed(1)} kg`,
          rawValue: co2Saved,
          change: `${co2Change >= 0 ? '+' : ''}${co2Change}%`
        },
        wasteReduction: {
          value: `${totalWasteReducedKg.toFixed(1)} kg`,
          rawValue: totalWasteReducedKg,
          description: "tasa de eficiencia (Donaciones + Bolsas)",
          change: `+${wasteReductionPercent}%`
        },
        operationalSavings: {
          value: `${Math.round(totalValueRecovered)} €`,
          rawValue: totalValueRecovered,
          change: `${savingsChange >= 0 ? '+' : ''}${savingsChange}%`
        }
      };
    } catch (error) {
      console.error('Error fetching KPI metrics:', error);
      return {
        co2Impact: { value: "0.0 t", rawValue: 0, change: "+0%" },
        wasteReduction: { value: "0.0 kg", description: "tasa de eficiencia" },
        operationalSavings: { value: "0 €", rawValue: 0, change: "+0%" }
      };
    }
  },

  async fetchRecommendations(userId: string): Promise<Recommendation[]> {
    try {
      // Reuse fetchRiskEngine logic or simple heuristics
      const productsQuery = query(collection(db, 'products'), where('tenant_id', '==', userId));
      const productsSnapshot = await getDocs(productsQuery);
      const products = productsSnapshot.docs.map(d => d.data());

      const recomendations: Recommendation[] = [];

      // Heuristic 1: Low Stock
      const lowStock = products.filter((p: any) => (Number(p.stock_quantity) || 0) < 5);
      if (lowStock.length > 0) {
        recomendations.push({
          title: "Critical Stock Alert",
          description: `${lowStock.length} items are critically low in stock.`,
          impact: 'High',
          type: 'Inventory',
          action: 'Restock Now',
          reason: 'Potential revenue loss',
          priority: 1
        });
      }

      // Heuristic 2: Daily Sales vs Stock (Mock logic if no history)
      // In real world, we would compare with sales history.

      if (recomendations.length === 0) {
        recomendations.push({
          title: "Inventory Optimized",
          description: "Your stock levels appear healthy.",
          impact: 'Low',
          type: 'General',
          action: 'Monitor',
          reason: 'No immediate risks',
          priority: 3
        });
      }

      return recomendations;
    } catch (e) {
      return [];
    }
  },

  async fetchDashboardAnalytics(userId: string): Promise<DashboardAnalytics> {
    if (!userId) return {
      totalSales: 0,
      totalTransactions: 0,
      averageOrderValue: 0,
      salesGrowth: 0,
      topSellingProduct: "N/A",
      lowStockAlerts: 0,
      wasteReduction: 0,
      co2Saved: 0,
      customerSatisfaction: 0
    };
    try {
      console.log('📊 Fetching real metrics for user:', userId);

      // 1. Fetch Products
      const productsQuery = query(collection(db, 'products'), where('tenant_id', '==', userId));
      const productsSnapshot = await getDocs(productsQuery);
      const products = productsSnapshot.docs.map(d => d.data());

      // 2. Fetch Donations
      const donationsQuery = query(collection(db, 'donations'), where('tenant_id', '==', userId));
      const donationsSnapshot = await getDocs(donationsQuery);
      const donations = donationsSnapshot.docs.map(d => d.data());

      // 3. Fetch Sales (Unified: Native + POS Sync via salesService)
      const sales = await salesService.getSales(userId);

      // Calculations
      const totalSales = sales.reduce((sum, s: any) => sum + (s.amount || s.total_price || 0), 0);
      const lowStockCount = products.filter((p: any) => (Number(p.stock_quantity) || Number(p.quantity) || 0) < 10).length;
      const wasteReduction = donations.reduce((sum, d: any) => sum + (d.quantity || 0), 0);
      const co2Saved = wasteReduction * 2.5;

      // Find top selling product
      const productSalesMap: Record<string, number> = {};
      sales.forEach((s: any) => {
        if (s.products && Array.isArray(s.products)) {
          s.products.forEach((p: any) => {
            const name = p.name || p.product_name || 'Unknown';
            productSalesMap[name] = (productSalesMap[name] || 0) + ((p.price || 0) * (p.quantity || 1));
          });
        } else if (s.product_name) {
          productSalesMap[s.product_name] = (productSalesMap[s.product_name] || 0) + (s.amount || s.total_price || 0);
        }
      });
      const topSellingProduct = Object.keys(productSalesMap).reduce((a, b) => productSalesMap[a] > productSalesMap[b] ? a : b, "Ninguno");

      // Real Sales Growth Calculation (Last 7 Days vs Previous 7 Days)
      const now = new Date();
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

      let currentWeekSales = 0;
      let previousWeekSales = 0;

      sales.forEach((s: any) => {
        let saleDate: Date;
        if (s.sale_date?.toDate) {
          saleDate = s.sale_date.toDate();
        } else {
          saleDate = new Date(s.sale_date || s.created_at || now);
        }

        const amount = Number(s.total_price || s.amount || 0);

        if (saleDate >= sevenDaysAgo) {
          currentWeekSales += amount;
        } else if (saleDate >= fourteenDaysAgo && saleDate < sevenDaysAgo) {
          previousWeekSales += amount;
        }
      });

      let calculatedGrowth = 0;
      if (previousWeekSales > 0) {
        calculatedGrowth = ((currentWeekSales - previousWeekSales) / previousWeekSales) * 100;
      } else if (currentWeekSales > 0) {
        calculatedGrowth = 100; // 100% growth if starting from zero
      }

      return {
        totalSales: totalSales || 0,
        totalTransactions: sales.length,
        averageOrderValue: sales.length > 0 ? totalSales / sales.length : 0,
        salesGrowth: Number(calculatedGrowth.toFixed(1)),
        topSellingProduct: topSellingProduct,
        lowStockAlerts: lowStockCount,
        wasteReduction: wasteReduction,
        co2Saved: co2Saved,
        customerSatisfaction: 0
      };

    } catch (error) {
      console.error('❌ Error fetching dashboard analytics:', error);
      // Fallback
      return {
        totalSales: 0,
        totalTransactions: 0,
        averageOrderValue: 0,
        salesGrowth: 0,
        topSellingProduct: "N/A",
        lowStockAlerts: 0,
        wasteReduction: 0,
        co2Saved: 0,
        customerSatisfaction: 0
      };
    }
  },

  async fetchRiskEngine(userId: string): Promise<RiskEngine> {
    if (!userId) return {
      stockoutRisk: 0,
      overstockRisk: 0,
      weatherSensitivity: 'Low',
      volatilityIndex: 'Low',
      criticalProducts: []
    };
    try {
      const productsQuery = query(collection(db, 'products'), where('tenant_id', '==', userId));
      const productsSnapshot = await getDocs(productsQuery);
      const products = productsSnapshot.docs.map(d => d.data());

      const totalProducts = products.length || 1;

      // Enhanced stockout risk: Consider expiring products and low stock
      const today = new Date();
      const lowStockProducts = products.filter((p: any) => (Number(p.stock_quantity) || Number(p.quantity) || 0) < 10);
      const expiringProducts = products.filter((p: any) => {
        if (!p.expiration_date) return false;
        const expDate = new Date(p.expiration_date);
        const diffDays = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        return diffDays >= 0 && diffDays <= 7;
      });

      // Combine both metrics for more accurate risk
      const atRiskProducts = new Set([...lowStockProducts, ...expiringProducts]);
      const stockoutRisk = Math.min((atRiskProducts.size / totalProducts) * 100, 100);

      // Overstock risk: Very high quantities (>100) relative to average
      const highStockProducts = products.filter((p: any) => {
        const qty = Number(p.stock_quantity) || Number(p.quantity) || 0;
        return qty > 100;
      });
      const overstockRisk = (highStockProducts.length / totalProducts) * 100;

      // Critical products list: Show expiring AND low stock
      const criticalProductsList: any[] = [];

      // Add expiring products first (highest priority)
      expiringProducts.slice(0, 3).forEach((p: any) => {
        const expDate = new Date(p.expiration_date);
        const diffDays = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        criticalProductsList.push({
          sku: p.sku || 'N/A',
          name: p.product_name || p.name || 'Unknown',
          reason: diffDays === 0 ? '¡Caduca hoy!' : diffDays === 1 ? 'Caduca mañana' : `Caduca en ${diffDays} días`,
          severity: diffDays <= 1 ? 'high' : diffDays <= 3 ? 'medium' : 'low'
        });
      });

      // Add low stock products
      lowStockProducts.slice(0, 5 - criticalProductsList.length).forEach((p: any) => {
        const qty = Number(p.stock_quantity) || Number(p.quantity) || 0;
        criticalProductsList.push({
          sku: p.sku || 'N/A',
          name: p.product_name || p.name || 'Unknown',
          reason: qty === 0 ? 'Agotado' : `Stock crítico (${qty} uds)`,
          severity: qty === 0 ? 'high' : qty <= 3 ? 'medium' : 'low'
        });
      });

      // Volatility index based on risk distribution
      let volatilityIndex = 'Low';
      if (stockoutRisk > 30 || overstockRisk > 30) volatilityIndex = 'High';
      else if (stockoutRisk > 15 || overstockRisk > 15) volatilityIndex = 'Medium';

      // Weather sensitivity (can be enhanced with actual weather API)
      let weatherSensitivity = 'Low';
      if (expiringProducts.length > 5) weatherSensitivity = 'High';
      else if (expiringProducts.length > 2) weatherSensitivity = 'Medium';

      console.log('🤖 Risk Logic: ', { stockoutRisk, overstockRisk, atRiskProducts: atRiskProducts.size });

      const safeStockout = isNaN(stockoutRisk) ? 0 : Number(stockoutRisk.toFixed(1));
      const safeOverstock = isNaN(overstockRisk) ? 0 : Number(overstockRisk.toFixed(1));

      return {
        stockoutRisk: safeStockout,
        overstockRisk: safeOverstock,
        weatherSensitivity,
        volatilityIndex,
        criticalProducts: criticalProductsList.slice(0, 5) as any
      };
    } catch (error) {
      console.error('Error fetching risk engine:', error);
      return {
        stockoutRisk: 0,
        overstockRisk: 0,
        weatherSensitivity: 'Low',
        volatilityIndex: 'Low',
        criticalProducts: []
      };
    }
  },

  async fetchTopProducts(userId: string): Promise<TopProduct[]> {
    if (!userId) return [];
    try {
      // Fetch current stock
      const productsQuery = query(collection(db, 'products'), where('tenant_id', '==', userId));
      const productsSnapshot = await getDocs(productsQuery);
      const products = productsSnapshot.docs.map(d => {
        const data = d.data();
        return {
          name: data.product_name || data.name || 'Producto sin nombre',
          stock: Number(data.stock_quantity) || Number(data.quantity) || 0,
          price: Number(data.price) || 0,
          ...data
        };
      });

      // Fetch sales to determine popularity
      const salesQuery = query(collection(db, 'sales'), where('tenant_id', '==', userId));
      const salesSnapshot = await getDocs(salesQuery);
      const sales = salesSnapshot.docs.map(d => d.data());

      // Aggregate sales by product
      const productStats: Record<string, { qty: number, revenue: number }> = {};
      sales.forEach((s: any) => {
        if (s.products && Array.isArray(s.products)) {
          s.products.forEach((p: any) => {
            const name = p.name || p.product_name || 'Unknown';
            if (!productStats[name]) productStats[name] = { qty: 0, revenue: 0 };
            productStats[name].qty += (p.quantity || 1);
            productStats[name].revenue += ((p.price || 0) * (p.quantity || 1));
          });
        } else {
          const name = s.product_name || s.name || 'Unknown';
          if (name !== 'Unknown') {
            if (!productStats[name]) productStats[name] = { qty: 0, revenue: 0 };
            productStats[name].qty += (s.quantity || 1);
            productStats[name].revenue += (s.total_price || 0);
          }
        }
      });

      let topProducts: any[] = [];

      // If we have sales data, use it
      if (Object.keys(productStats).length > 0) {
        // Sort by Revenue and take top 5
        const sortedBySales = Object.entries(productStats)
          .sort(([, a], [, b]) => b.revenue - a.revenue)
          .slice(0, 5);

        topProducts = sortedBySales.map(([name, stats]) => {
          const product = products.find((p: any) => p.name === name);
          const currentStock = product?.stock || 0;
          const avgDailySales = stats.qty / 30; // Assuming 30 days data

          // [UPDATED] Use AI Forecast if available (Naive fallback removed)
          const forecastDemand = 0; // Default to 0 if no AI model output handy

          // Note: In a real scenario, we should fetch all forecasts once outside this map loop optimization.
          // For now, we keep simpler logic or rely on the assumption that TimesFM data is the 'gold standard'
          // if we had it. Since this is a list view, we will improve it in a future refactor to use 
          // `timesFmService.getAllProductForecasts` for bulk efficiency.

          let riskLevelCode: 'high' | 'low' | 'overstock' = 'low';
          let recommendationCode: 'maintain' | 'restock_urgent' | 'promote' = 'maintain';

          // Risk Logic based on History (or Future if we integrated it here)
          if (currentStock < avgDailySales * 3) {
            riskLevelCode = 'high';
            recommendationCode = 'restock_urgent';
          } else if (currentStock > avgDailySales * 60) {
            riskLevelCode = 'overstock';
            recommendationCode = 'promote';
          }

          return {
            name,
            riskLevelCode,
            currentStock,
            forecastDemand, // Keeping naive for list view speed, Engine Card does deep dive
            avgDailySales: Number(avgDailySales.toFixed(1)),
            recommendationCode
          };
        });
      } else {
        // No sales data - show products by current stock (highest first)
        console.log('⚠️ No sales data found, showing products by stock level');
        topProducts = products
          .sort((a: any, b: any) => b.stock - a.stock)
          .slice(0, 5)
          .map((p: any) => {
            // STRICT MODE: No mock forecast demand
            const forecastDemand = 0;

            return {
              name: p.name,
              riskLevelCode: p.stock < 10 ? 'high' : (p.stock > 100 ? 'overstock' : 'low') as 'high' | 'low' | 'overstock',
              currentStock: p.stock,
              forecastDemand,
              avgDailySales: 0,
              recommendationCode: p.stock < 10 ? 'restock_urgent' : 'maintain' as 'maintain' | 'restock_urgent' | 'promote'
            };
          });
      }

      return topProducts;

    } catch (error) {
      console.error('Error fetching top products:', error);
      return [];
    }
  },

  // Alias for compatibility
  async getAlerts(userId: string): Promise<Alert[]> {
    return this.fetchAlerts(userId);
  },

  async fetchDailyImpactMetrics(userId: string): Promise<DailyImpactMetrics> {
    try {
      const kpis = await this.fetchKPIMetrics(userId);
      return {
        co2Saved: kpis.co2Impact.value,
        wasteReduction: kpis.wasteReduction.value,
        donatedMeals: kpis.donatedMeals.value,
        savings: kpis.operationalSavings.value
      };
    } catch (e) {
      return { co2Saved: '0', wasteReduction: '0', donatedMeals: '0', savings: '0' };
    }
  },

  async fetchUrgentExpiryStats(userId: string): Promise<UrgentExpiryStats> {
    try {
      const productsQuery = query(collection(db, 'products'), where('tenant_id', '==', userId));
      const snapshot = await getDocs(productsQuery);
      const products = snapshot.docs.map(d => d.data());

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      let todayCount = 0;
      let tomorrowCount = 0;
      let totalValue = 0;

      products.forEach((p: any) => {
        if (p.expiration_date) {
          const expDate = new Date(p.expiration_date);
          expDate.setHours(0, 0, 0, 0);
          if (expDate.getTime() === today.getTime()) {
            todayCount++;
            totalValue += (p.price || 0) * (p.quantity || 1);
          } else if (expDate.getTime() === tomorrow.getTime()) {
            tomorrowCount++;
            totalValue += (p.price || 0) * (p.quantity || 1);
          }
        }
      });

      return { todayCount, tomorrowCount, totalValue };
    } catch (e) {
      return { todayCount: 0, tomorrowCount: 0, totalValue: 0 };
    }
  }
};
