// Interfaces for engine data
export interface ForecastItem {
  sku: string;
  productName: string;
  demandForecast: number;
  confidence: number;
  drivers: string;
}

export interface ForecastChartData {
  day: string;
  demand: number;
}

export interface PricingItem {
  sku: string;
  productName: string;
  currentPrice: number;
  recommendedPrice: number;
  marginImpact: string;
  demandImpact: string;
  direction: "up" | "down" | "neutral";
}

export interface InventoryItem {
  sku: string;
  productName: string;
  currentStock: number;
  recommendedStock: number;
  riskLevel: "high" | "medium" | "low";
  suggestedOrderQuantity: number;
}

// Service to calculate performance metrics from real product data
import { salesService } from "./salesService";
import { productService } from "./productService";

// Service to calculate performance metrics from real product data
export const performanceEngineService = {
  async getForecastData(userId: string): Promise<{
    forecastData: ForecastItem[];
    chartData: ForecastChartData[];
  }> {
    try {
      const sales = await salesService.getSales(userId);
      const today = new Date();
      const lastWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);

      // 1. Chart Data: Daily Sales last 7 days
      const dailyMap = new Map<string, number>();
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

      // Initialize last 7 days
      for (let i = 6; i >= 0; i--) {
        const d = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
        const dayName = days[d.getDay()];
        dailyMap.set(dayName, 0);
      }

      sales.forEach(sale => {
        const saleDate = new Date(sale.sale_date);
        if (saleDate >= lastWeek) {
          const dayName = days[saleDate.getDay()];
          const current = dailyMap.get(dayName) || 0;
          dailyMap.set(dayName, current + sale.amount);
        }
      });

      const chartData: ForecastChartData[] = Array.from(dailyMap.entries()).map(([day, demand]) => ({
        day,
        demand
      }));

      // 2. Forecast Data: Top products + simple projection
      const productSales = new Map<string, { name: string, qty: number }>();
      sales.forEach(sale => {
        sale.products.forEach(item => {
          // Use name as ID since we don't have product_id in SaleProduct
          const id = item.name;
          const current = productSales.get(id) || { name: item.name, qty: 0 };
          productSales.set(id, { name: item.name, qty: current.qty + item.quantity });
        });
      });

      const forecastData: ForecastItem[] = Array.from(productSales.entries())
        .map(([id, data]) => ({
          sku: id,
          productName: data.name,
          demandForecast: Math.ceil(data.qty * 1.1), // Simple +10% forecast
          confidence: 85, // Static high confidence for real data
          drivers: "Historical Trend"
        }))
        .sort((a, b) => b.demandForecast - a.demandForecast)
        .slice(0, 5);

      if (forecastData.length === 0) {
        // Return empty structure instead of DEMO data
        return {
          forecastData: [],
          chartData: chartData.length > 0 ? chartData : []
        };
      }

      return { forecastData, chartData };

    } catch (e) {
      console.error("Error generating forecast:", e);
      return { forecastData: [], chartData: [] };
    }
  },

  async getPricingData(userId: string): Promise<PricingItem[]> {
    try {
      const products = await productService.getProductsByUser(userId);

      // Filter for products that might need repricing (e.g. expiring soon or low turn)
      // For now, simplify: return top 5 products with pricing info
      return products.slice(0, 5).map(p => {
        const price = Number((p as any).current_price || p.price || 0);
        // Mock recommendation logic: +/- 5% random
        const change = Math.random() > 0.5 ? 1.05 : 0.95;
        const recommended = Number((price * change).toFixed(2));
        const direction = recommended > price ? "up" : "down";

        return {
          sku: p.id as string,
          productName: p.name,
          currentPrice: price,
          recommendedPrice: recommended,
          marginImpact: direction === "up" ? "+5%" : "-5%",
          demandImpact: direction === "down" ? "+10%" : "-2%",
          direction: direction
        };
      });
    } catch (e) {
      console.error("Error generating pricing data:", e);
      return [];
    }
  },

  async getInventoryData(userId: string): Promise<InventoryItem[]> {
    try {
      const products = await productService.getProductsByUser(userId);

      // Identify risks: Low stock, Expiring soon
      return products
        .filter(p => (Number(p.quantity) || 0) < 20) // Low stock threshold
        .slice(0, 5)
        .map(p => {
          const stock = Number(p.quantity) || 0;
          const recStock = Math.max(stock * 2, 20); // Heuristic reorder

          return {
            sku: p.id as string,
            productName: p.name,
            currentStock: stock,
            recommendedStock: recStock,
            riskLevel: stock < 5 ? "high" : "medium",
            suggestedOrderQuantity: recStock - stock
          };
        });
    } catch (e) {
      console.error("Error generating inventory data:", e);
      return [];
    }
  },
};
