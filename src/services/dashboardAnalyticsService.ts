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

import { db } from '@/lib/firebase';
import { collection, getDocs, query, where, Timestamp } from 'firebase/firestore';

export const dashboardAnalyticsService = {
  async fetchInfluencingFactors(userId: string): Promise<InfluencingFactor[]> {
    return [
      {
        factor: "Seasonality",
        factorCode: "influencing_factors.seasonality.title",
        description: "Standard seasonal demand",
        descriptionCode: "influencing_factors.seasonality.description",
        impact: "Neutral",
        impactCode: "neutral"
      },
      {
        factor: "Weather",
        factorCode: "influencing_factors.weather.title",
        description: "No significant weather alerts",
        descriptionCode: "influencing_factors.weather.description",
        impact: "Neutral",
        impactCode: "neutral"
      },
      {
        factor: "Local Trends",
        factorCode: "influencing_factors.local_trends.title",
        description: "Steady foot traffic expected",
        descriptionCode: "influencing_factors.local_trends.description",
        impact: "Positive",
        impactCode: "positive"
      }
    ];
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
            description: `High risk for ${item.product}: Nixtla predicts surplus of ${item.quantity} units.`,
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

      // 3. Fetch Sales (Real aggregation)
      const salesQuery = query(collection(db, 'sales'), where('tenant_id', '==', userId));
      const salesSnapshot = await getDocs(salesQuery);
      const sales = salesSnapshot.docs.map(d => d.data());

      // Calculations
      const totalSales = sales.reduce((sum, s: any) => sum + (s.total_price || 0), 0);
      const lowStockCount = products.filter((p: any) => (Number(p.stock_quantity) || Number(p.quantity) || 0) < 10).length;
      const wasteReduction = donations.reduce((sum, d: any) => sum + (d.quantity || 0), 0);
      const co2Saved = wasteReduction * 2.5;

      // Find top selling product
      const productSalesMap: Record<string, number> = {};
      sales.forEach((s: any) => {
        if (s.product_name) {
          productSalesMap[s.product_name] = (productSalesMap[s.product_name] || 0) + (s.total_price || 0);
        }
      });
      const topSellingProduct = Object.keys(productSalesMap).reduce((a, b) => productSalesMap[a] > productSalesMap[b] ? a : b, "Ninguno");

      return {
        totalSales: totalSales || 0,
        totalTransactions: sales.length,
        averageOrderValue: sales.length > 0 ? totalSales / sales.length : 0,
        salesGrowth: 5.2, // Still mock or calculated via date intervals
        topSellingProduct: topSellingProduct,
        lowStockAlerts: lowStockCount,
        wasteReduction: wasteReduction,
        co2Saved: co2Saved,
        customerSatisfaction: 4.8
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

      return {
        stockoutRisk: Number(stockoutRisk.toFixed(1)),
        overstockRisk: Number(overstockRisk.toFixed(1)),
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
      // Fetch sales to determine popularity
      const salesQuery = query(collection(db, 'sales'), where('tenant_id', '==', userId));
      const salesSnapshot = await getDocs(salesQuery);
      const sales = salesSnapshot.docs.map(d => d.data());

      // Fetch current stock
      const productsQuery = query(collection(db, 'products'), where('tenant_id', '==', userId));
      const productsSnapshot = await getDocs(productsQuery);
      const productsMap = new Map(productsSnapshot.docs.map(d => {
        const data = d.data();
        return [data.product_name || data.name, data];
      }));

      // Aggregate sales
      const productStats: Record<string, { qty: number, revenue: number }> = {};
      sales.forEach((s: any) => {
        const name = s.product_name || 'Unknown';
        if (!productStats[name]) productStats[name] = { qty: 0, revenue: 0 };
        productStats[name].qty += (s.quantity || 1);
        productStats[name].revenue += (s.total_price || 0);
      });

      // Sort by Revenue
      const sortedProducts = Object.entries(productStats)
        .sort(([, a], [, b]) => b.revenue - a.revenue)
        .slice(0, 5);

      return sortedProducts.map(([name, stats]) => {
        const product = productsMap.get(name);
        const currentStock = Number(product?.stock_quantity) || 0;
        const avgDailySales = stats.qty / 30; // Assuming 30 days data

        let riskLevelCode: 'high' | 'low' | 'overstock' = 'low';
        let recommendationCode: 'maintain' | 'restock_urgent' | 'promote' = 'maintain';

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
          forecastDemand: Math.round(avgDailySales * 7), // Next 7 days
          avgDailySales: Number(avgDailySales.toFixed(1)),
          recommendationCode
        };
      });

    } catch (error) {
      console.error('Error fetching top products:', error);
      return [];
    }
  },

  // Alias for compatibility
  async getAlerts(userId: string): Promise<Alert[]> {
    return this.fetchAlerts(userId);
  }
};
