import { CalendarIcon, Bell, Download, Lock, Home, Plus, User, Package, AlertTriangle, Sun, Cloud, Wind, Settings, Users, TrendingUp, Clock, Sparkles, BarChart3, DollarSign, ArrowUp, ArrowDown, ShoppingCart, CheckCircle, X, ExternalLink, Plug, LogOut, ThumbsUp, Truck, Send } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Area, AreaChart, ResponsiveContainer, XAxis, YAxis, LineChart, Line, CartesianGrid, Tooltip } from "recharts";
import { Link, useNavigate } from "react-router-dom";
import { BottomNav } from "@/components/Dashboard";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { LogoutButton } from "@/components/LogoutButton";
import { productService, Product } from "@/services/productService";
import { useAuth } from "@/context/AuthContext";
import { AIRecommendations } from "@/components/AIRecommendations";
import SuppliersCard from "@/components/kpi/SuppliersCard";
import RatingInsightCard from "@/components/kpi/RatingInsightCard";
import RiskEngineSection from "@/components/kpi/RiskEngineSection";
import RecommendationEngineCard from "@/components/kpi/RecommendationEngineCard";
import BusinessHealthCards from "@/components/kpi/BusinessHealthCards";
import AlertCenterCard from "@/components/kpi/AlertCenterCard";
import SalesForecastCard from "@/components/kpi/SalesForecastCard";
import TopProductsForecastCard from "@/components/kpi/TopProductsForecastCard";
import InfluencingFactorsCard from "@/components/kpi/InfluencingFactorsCard";
import ForecastEngineCard from "@/components/kpi/ForecastEngineCard";
import PricingEngineCard from "@/components/kpi/PricingEngineCard";
import InventoryOptimizerCard from "@/components/kpi/InventoryOptimizerCard";
import UploadTrainingDataDialog from "@/components/ai/UploadTrainingDataDialog";
import { AustralianComplianceDialog } from "@/components/AustralianComplianceDialog";

import { DynamicGreeting } from '@/components/DynamicGreeting';
import { NegentropyChatPanel } from "@/components/ai/NegentropyChatPanel";
import { ActionDetailsDialog } from "@/components/ActionDetailsDialog";
import { aiInsightsService } from "@/services/aiInsightsService";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { IntelligentNewsCards } from "@/components/kpi/IntelligentNewsCards";
import hiMateBanner from "@/assets/hi-mate-banner.png";
import { useDashboardAnalytics } from "@/hooks/useDashboardAnalytics";
import { dashboardAnalyticsService, RiskEngine, TopProduct, Recommendation, Alert, InfluencingFactor } from "@/services/dashboardAnalyticsService";
import { RefreshCw } from "lucide-react";

import { useUnifiedDashboard } from "@/hooks/useUnifiedDashboard";
import { ImpactMonitorWidget } from "@/components/dashboard/ImpactMonitorWidget";
import { PrescriptiveActions } from "@/components/dashboard/PrescriptiveActions";

import { useTranslation } from "react-i18next";

import { storeProfileService } from "@/services/storeProfileService";
import { StoreProfile } from "@/types/store.types";
import { HelpTooltip } from "@/components/dashboard/HelpTooltip";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { SustainabilityCard } from "@/components/dashboard/SustainabilityCard";
import { TimeFilterButton } from "@/components/dashboard/TimeFilterButton";
import { InsightCard } from "@/components/dashboard/InsightCard";

// Date Picker Imports
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format, subDays, isWithinInterval } from "date-fns";
import { cn } from "@/lib/utils";
import { DateRange } from "react-day-picker";

type TimeFilterPeriod = "Today" | "Week" | "Month" | "Quarter" | "Year";
const chartDataSamples: Record<TimeFilterPeriod, {
  label: string;
  value: number;
}[]> = {
  Today: [{
    label: "9AM",
    value: 200
  }, {
    label: "10AM",
    value: 320
  }, {
    label: "11AM",
    value: 450
  }, {
    label: "12PM",
    value: 600
  }, {
    label: "1PM",
    value: 520
  }, {
    label: "2PM",
    value: 680
  }, {
    label: "3PM",
    value: 740
  }, {
    label: "4PM",
    value: 820
  }, {
    label: "5PM",
    value: 900
  }],
  Week: [{
    label: "Mon",
    value: 2500
  }, {
    label: "Tue",
    value: 1500
  }, {
    label: "Wed",
    value: 3500
  }, {
    label: "Thu",
    value: 4000
  }, {
    label: "Fri",
    value: 4500
  }, {
    label: "Sat",
    value: 4000
  }, {
    label: "Sun",
    value: 4200
  }],
  Month: [{
    label: "W1",
    value: 8200
  }, {
    label: "W2",
    value: 9100
  }, {
    label: "W3",
    value: 8800
  }, {
    label: "W4",
    value: 9800
  }],
  Quarter: [{
    label: "W1",
    value: 3000
  }, {
    label: "W2",
    value: 3600
  }, {
    label: "W3",
    value: 4200
  }, {
    label: "W4",
    value: 3900
  }, {
    label: "W5",
    value: 4400
  }, {
    label: "W6",
    value: 4800
  }, {
    label: "W7",
    value: 5100
  }, {
    label: "W8",
    value: 5300
  }, {
    label: "W9",
    value: 5500
  }, {
    label: "W10",
    value: 5700
  }, {
    label: "W11",
    value: 5900
  }, {
    label: "W12",
    value: 6100
  }],
  Year: [{
    label: "Jan",
    value: 12000
  }, {
    label: "Feb",
    value: 11500
  }, {
    label: "Mar",
    value: 14000
  }, {
    label: "Apr",
    value: 13500
  }, {
    label: "May",
    value: 15000
  }, {
    label: "Jun",
    value: 14500
  }, {
    label: "Jul",
    value: 16000
  }, {
    label: "Aug",
    value: 15800
  }, {
    label: "Sep",
    value: 14900
  }, {
    label: "Oct",
    value: 15500
  }, {
    label: "Nov",
    value: 16200
  }, {
    label: "Dec",
    value: 17000
  }]
};
// Component definitions moved to separate files for better code organization
const KPI = () => {
  const [activeTimeFilter, setActiveTimeFilter] = useState<TimeFilterPeriod>("Week");
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);

  // Date Range State
  const [date, setDate] = useState<DateRange | undefined>({
    from: subDays(new Date(), 30),
    to: new Date(),
  });

  // Inventory POS state
  const {
    user,
    signOut
  } = useAuth();

  // Debug: Log user state at mount
  console.log('🔐 KPI Component - User:', user?.uid, 'Email:', user?.email);

  const navigate = useNavigate();
  const { t } = useTranslation();
  const [products, setProducts] = useState<Product[]>([]);
  const [suppliers, setSuppliers] = useState<Array<{
    id: string;
    name: string;
    type: string;
  }>>([]);
  const [loadingInventory, setLoadingInventory] = useState(true);
  const [storeProfile, setStoreProfile] = useState<StoreProfile | null>(null);

  // AI insights state
  const [isGeneratingInsights, setIsGeneratingInsights] = useState(false);
  const [aiInsights, setAiInsights] = useState<any | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [currentActionDetails, setCurrentActionDetails] = useState<any>(null);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  // Real business data state
  const [realData, setRealData] = useState({
    co2Saved: "0 kg",
    co2Change: "+0%",
    wasteReduced: "0%",
    wasteTarget: "90%",
    conversionRate: "0%",
    conversionChange: "+0%",
    returnRate: "0%",
    returnChange: "+0%",
    costSavings: "$0",
    costChange: "+0%",
    foodWasteReduced: "0 kg",
    foodWasteChange: "+0%",
    totalSales: "$0",
    salesTrend: "0%",
    transactions: "0",
    transactionsTrend: "0%",
    profit: "$0",
    profitTrend: "0%",
    savings: "$0",
    savingsTrend: "0%",
    revenue: "$0",
    revenueTrend: "0%",
    avgOrderValue: "$0",
    avgOrderTrend: "0%"
  });

  // Dashboard analytics with real-time data
  const { data: dashboardData, isLoading: isDashboardLoading, refetch: refetchDashboard } = useDashboardAnalytics();

  const {
    kpiMetrics,
    salesHistory,
    salesStats,
    stockByCategory,
    integrations,
    isLoading: isUnifiedLoading,
    error: unifiedError,
    refreshData,
    activeScenario,
    setScenario,
    selectedLocation,
    setSelectedLocation,
    userRole,
  } = useUnifiedDashboard();

  // Debug: Log unified dashboard data
  console.log('📊 useUnifiedDashboard returned:', {
    salesStats,
    isLoading: isUnifiedLoading,
    error: unifiedError?.message
  });

  // AI Predictive Insights state
  const [predictiveData, setPredictiveData] = useState({
    topSellingProduct: "Loading...",
    topSellingRate: "0%",
    overstockedItem: "Loading...",
    overstockAmount: "0 units",
    demandForecast: "0%",
    forecastPeriod: "Next week",
    optimalReorder: "3",
    reorderCategory: "Loading..."
  });

  // Risk & Analytics State
  const [riskData, setRiskData] = useState<RiskEngine | undefined>(undefined);
  const [topProductsData, setTopProductsData] = useState<TopProduct[]>([]);
  const [recommendationsData, setRecommendationsData] = useState<Recommendation[]>([]);
  const [alertsData, setAlertsData] = useState<Alert[]>([]);
  const [factorsData, setFactorsData] = useState<InfluencingFactor[]>([]);

  // Load real business data
  const loadRealData = async () => {
    try {
      if (!user?.uid) return;

      console.log('Loading real data for user:', user.uid);

      // 1. Fetch Store Profile
      const profile = await storeProfileService.getStoreProfile(user.uid);
      if (profile) {
        setStoreProfile(profile);
      }

      // 2. Fetch Real Products
      setLoadingInventory(true);
      const userProducts = await productService.getProductsByUser(user.uid);
      setProducts(userProducts);
      setLoadingInventory(false);

      // 3. Extract Suppliers from Products (using Brand/Category as proxy if no user field)
      const uniqueBrands = [...new Set(userProducts.map(p => p.brand).filter(Boolean))];
      const realSuppliers = uniqueBrands.map((brand, index) => ({
        id: `sup-${index}`,
        name: brand,
        type: 'supplier'
      }));

      if (realSuppliers.length > 0) {
        setSuppliers(realSuppliers);
      } else {
        // Fallback if no brands found
        setSuppliers([
          { id: '1', name: 'Local Farm Co.', type: 'produce' },
          { id: '2', name: 'Organic Supply', type: 'organic' },
          { id: '3', name: 'Fresh Distributors', type: 'dairy' }
        ]);
      }

      // 4. Fetch Advanced Analytics (Risk, Top Products, Recommendations)
      try {
        const risk = await dashboardAnalyticsService.fetchRiskEngine(user.uid);
        setRiskData(risk);

        const topProds = await dashboardAnalyticsService.fetchTopProducts(user.uid);
        setTopProductsData(topProds);

        const recs = await dashboardAnalyticsService.fetchRecommendations(user.uid);
        setRecommendationsData(recs);

        const realAlerts = await dashboardAnalyticsService.fetchAlerts(user.uid);
        setAlertsData(realAlerts);

        const realFactors = await dashboardAnalyticsService.fetchInfluencingFactors(user.uid);
        setFactorsData(realFactors);
      } catch (analyticsErr) {
        console.error("Error loading analytics sub-modules:", analyticsErr);
      }

    } catch (error) {
      console.error('Error loading real data:', error);
      setLoadingInventory(false);
    }
  };
  useEffect(() => {
    loadRealData();
  }, []);

  // Update realData state when salesStats OR date change
  useEffect(() => {
    // Helper to format currency
    const formatCurrency = (value: number) => {
      return new Intl.NumberFormat('en-AU', {
        style: 'currency',
        currency: 'AUD',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(value);
    };

    if (salesStats && salesStats.totalSales > 0 && date?.from && date?.to) {
      // 1. Calculate Filtered Sales from History
      const filteredSales = (salesHistory || [])
        .filter(item => {
          const itemDate = new Date(item.fullDate);
          return isWithinInterval(itemDate, { start: date.from!, end: date.to! });
        })
        .reduce((sum, item) => sum + item.actual, 0);

      // 2. Calculate Ratio (Filtered / Total) to approximate other metrics
      // If totalSales is 0 avoid NaN. If filteredSales is 0 ratio is 0.
      const ratio = salesStats.totalSales > 0 ? filteredSales / salesStats.totalSales : 0;

      console.log('📅 Date Filter Applied:', date.from, 'to', date.to);
      console.log('📊 Filtered Sales:', filteredSales, 'Ratio:', ratio);

      setRealData(prev => ({
        ...prev,
        totalSales: formatCurrency(filteredSales),
        salesTrend: "+0%", // Dynamic trend calculation is complex, keeping proportional or static for MVP
        transactions: Math.round(salesStats.totalTransactions * ratio).toString(),
        transactionsTrend: "+0%",
        profit: formatCurrency(salesStats.totalProfit * ratio),
        profitTrend: "+0%",
        revenue: formatCurrency(salesStats.totalRevenue * ratio),
        revenueTrend: "+0%",
        avgOrderValue: formatCurrency(salesStats.averageOrderValue), // Average likely remains similar
        avgOrderTrend: "+0%",
        savings: formatCurrency((kpiMetrics?.operationalSavings?.rawValue || 0) * ratio),
        // Applying ratio to sustainability metrics too if they are cumulative
        co2Saved: `${Math.round((kpiMetrics?.co2Impact?.rawValue || 0) * ratio)} kg`,
        foodWasteReduced: `${Math.round((kpiMetrics?.wasteReduction?.value ? parseFloat(kpiMetrics.wasteReduction.value as string) : 0) * ratio)} kg`
      }));
    } else if (salesStats && salesStats.totalSales > 0) {
      // Fallback to Total if no date range
      setRealData(prev => ({
        ...prev,
        totalSales: formatCurrency(salesStats.totalSales),
        transactions: salesStats.totalTransactions.toString(),
        profit: formatCurrency(salesStats.totalProfit),
        revenue: formatCurrency(salesStats.totalRevenue),
        avgOrderValue: formatCurrency(salesStats.averageOrderValue),
        savings: kpiMetrics?.operationalSavings?.value ? String(kpiMetrics.operationalSavings.value) : "$0",
      }));
    }
  }, [salesStats, isUnifiedLoading, unifiedError, date, salesHistory, kpiMetrics]);

  // Derived chart data from active period
  const chartData = chartDataSamples[activeTimeFilter] ?? chartDataSamples["Week"];
  const handleTimeFilterClick = (filter: TimeFilterPeriod) => {
    setActiveTimeFilter(filter);
  };
  const handleDownloadReport = async () => {
    try {
      setIsGeneratingReport(true);
      toast.info("Generating NSW EPA compliance report...");

      const complianceData = {
        reportType: 'australia_epa' as const,
        startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
        endDate: new Date().toISOString(),
        businessName: storeProfile?.name || "WiseBite Demo Store",
        tenantId: user?.uid || 'demo-tenant'
      };

      // Call the service to generate the report
      // Dynamically import the service to avoid circular dependencies if any
      const { complianceReportService } = await import('@/services/complianceReportService');

      // Fixed for real service implementation
      const now = new Date();
      await complianceReportService.generateMonthlyReport(user?.uid || 'demo-tenant', now.getMonth() + 1, now.getFullYear());

      toast.success("Reporte de cumplimiento generado!");

    } catch (error) {
      console.error("Error generating report:", error);
      toast.error("An error occurred while generating the report.");
    } finally {
      setIsGeneratingReport(false);
    }
  };
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
      case "urgent":
        return "bg-red-100 text-red-800";
      case "medium":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };
  const showActionDetails = (actionDetails: any, action: () => void) => {
    setCurrentActionDetails(actionDetails);
    setPendingAction(() => action);
    setDialogOpen(true);
  };
  const handleConfirmAction = () => {
    if (pendingAction) {
      pendingAction();
      setDialogOpen(false);
      setPendingAction(null);
      setCurrentActionDetails(null);
    }
  };
  const handleCancelAction = () => {
    setDialogOpen(false);
    setPendingAction(null);
    setCurrentActionDetails(null);
  };
  const handleGenerateInsightsWithDetails = () => {
    const details = {
      title: "Generate AI Business Insights",
      description: "This action will analyze your current business data using advanced AI to provide personalized recommendations and predictions.",
      impact: {
        financial: 'Complete financial KPIs and cost savings analysis',
        inventory: 'Detailed waste reduction and optimization metrics',
        environmental: 'Sustainability impact measurement and improvement suggestions',
        timeframe: 'Analysis based on last 30 days of data'
      },
      changes: ['Analyze sales patterns and customer behavior', 'Generate inventory optimization recommendations', 'Create sustainability impact reports', 'Predict demand and market trends'],
      benefits: ['Data-driven decision making', 'Optimized inventory management', 'Improved sustainability practices', 'Competitive advantage through AI insights'],
      risks: ['Recommendations based on historical data patterns', 'Market conditions may vary from predictions']
    };
    showActionDetails(details, handleGenerateInsights);
  };
  const handleDownloadReportWithDetails = () => {
    const details = {
      title: "Generate NSW EPA Compliance Report",
      description: "This action will create a comprehensive NSW Environmental Protection Authority compliance report with your food waste reduction data and Negentropy platform impact.",
      impact: {
        financial: 'Detailed cost savings from waste reduction',
        inventory: 'Complete waste management and reduction metrics',
        environmental: 'Full environmental impact assessment and compliance verification',
        timeframe: 'Report covers all historical data and current compliance status'
      },
      changes: ['Compile all food waste data', 'Calculate environmental impact metrics', 'Generate official EPA compliance documentation', 'Include Negentropy platform contribution analysis'],
      benefits: ['Official EPA compliance verification', 'Regulatory requirement fulfillment', 'Environmental impact documentation', 'Potential tax benefits and incentives'],
      risks: ['Compliance requirements may change', 'Data accuracy dependent on input quality']
    };
    showActionDetails(details, handleDownloadReport);
  };
  const handleGenerateInsights = async () => {
    try {
      if (!user) {
        toast.error("You must be logged in to generate insights");
        return;
      }
      setIsGeneratingInsights(true);
      toast.info("Generating AI insights...");

      // Refresh real data when generating insights
      await loadRealData();

      const realTimeData = await aiInsightsService.fetchRealTimeData(user.uid);
      const data = await aiInsightsService.generateAIInsights(realTimeData);

      setAiInsights(data);
      toast.success("Insights generated successfully.");
    } catch (err) {
      console.error("AI insights error:", err);
      toast.error("Could not generate insights.");
    } finally {
      setIsGeneratingInsights(false);
    }
  };
  return <div className="min-h-screen bg-white pb-20 md:pb-0">
    <div className="w-full min-h-screen page-transition-enter">
      <header className="px-6 pt-8 pb-6">
        <div className="flex justify-between items-center mb-1">
          <div>
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
              <div className="flex items-center gap-4">
                <h1 className="text-3xl font-bold tracking-tight text-gray-900">Dashboard</h1>

                {/* Location Selector - Admin Only */}
                {userRole === 'admin' ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" className="flex items-center gap-2 border-gray-200">
                        <Home className="w-4 h-4 text-gray-500" />
                        <span>{selectedLocation || 'Todas las sedes'}</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-[200px]">
                      <DropdownMenuItem onClick={() => setSelectedLocation(undefined)}>
                        Todas las sedes
                      </DropdownMenuItem>
                      {integrations.filter(i => i.location_nick).map(lib => (
                        <DropdownMenuItem key={lib.id} onClick={() => setSelectedLocation(lib.location_nick)}>
                          {lib.location_nick}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-md text-gray-600 text-sm">
                    <Home className="w-4 h-4 text-gray-500" />
                    <span>{selectedLocation || 'Sede Local'}</span>
                  </div>
                )}

              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main dashboard content and chart - Moved to top */}
      <section className="px-6 mt-0 mb-8 space-y-6">

        {/* Date Filter Bar */}
        <div className="flex items-center justify-between bg-gray-50/50 p-2 rounded-lg border border-gray-100">
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-gray-500 ml-2" />
            <span className="text-sm font-medium text-gray-700">Periodo de Análisis:</span>
          </div>

          <div className="flex items-center gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  id="date"
                  variant={"outline"}
                  className={cn(
                    "w-[260px] justify-start text-left font-normal",
                    !date && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {date?.from ? (
                    date.to ? (
                      <>
                        {format(date.from, "LLL dd, y")} -{" "}
                        {format(date.to, "LLL dd, y")}
                      </>
                    ) : (
                      format(date.from, "LLL dd, y")
                    )
                  ) : (
                    <span>Pick a date</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <Calendar
                  initialFocus
                  mode="range"
                  defaultMonth={date?.from}
                  selected={date}
                  onSelect={setDate}
                  numberOfMonths={2}
                />
              </PopoverContent>
            </Popover>
          </div>
        </div>

        {/* Time Filters */}


        {/* Impact Monitor Row Removed per user request */}

        {/* Performance Title */}
        <h2 className="text-2xl font-semibold text-gray-900">{t('sidebar.performance')}</h2>

        {/* KPI Metrics - Expanded with Profit, Savings, Revenue */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <MetricCard icon={AreaChart} value={realData.totalSales} label={t('kpi.metrics.total_sales')} trend={realData.salesTrend} />
          <MetricCard icon={Lock} value={realData.transactions} label={t('kpi.metrics.transactions')} trend={realData.transactionsTrend} />
          <MetricCard icon={Package} value={realData.profit} label={t('kpi.metrics.profit')} trend={realData.profitTrend} />
          <MetricCard icon={AlertTriangle} value={realData.savings} label={t('kpi.metrics.operational_savings')} trend={realData.savingsTrend} />
          <MetricCard icon={Plus} value={realData.revenue} label={t('kpi.metrics.revenue')} trend={realData.revenueTrend} />
          <MetricCard icon={User} value={realData.avgOrderValue} label={t('kpi.metrics.avg_order_value')} trend={realData.avgOrderTrend} />
        </div>

        {/* Surprise Bags Performance - Moved To Top */}
        <div className="mt-6">
          <h3 className="text-lg font-semibold mb-3">{t('kpi.surprise_bags.performance_title')}</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 items-stretch">
            <SustainabilityCard label={t('kpi.surprise_bags.active')} value={products.filter(p => p.isSurpriseBag && Number(p.quantity) > 0).length.toString()} subtext={t('kpi.surprise_bags.total_created', { count: products.filter(p => p.isSurpriseBag).length })} />
            <SustainabilityCard label={t('kpi.surprise_bags.revenue')} value={`$${Math.round(parseFloat(realData.totalSales.replace(/[$,]/g, '')) * 0.15).toLocaleString()}`} subtext={t('kpi.surprise_bags.sales_percentage')} />
            <SustainabilityCard label={t('kpi.surprise_bags.waste_prevented')} value={`${Math.round(products.filter(p => p.isSurpriseBag).length * 2.5)} kg`} subtext={t('kpi.surprise_bags.through_bags')} />
            <SustainabilityCard label={t('kpi.surprise_bags.environmental_impact')} value={`${Math.round(products.filter(p => p.isSurpriseBag).length * 1.8)} kg CO₂`} subtext={t('kpi.surprise_bags.emissions_saved')} />
          </div>
        </div>

        {/* Sustainability Impact - Core Negentropy Metric */}
        <div className="mt-6">
          <h3 className="text-lg font-semibold mb-3">{t('kpi_sections.sustainability_impact')}</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 items-stretch">
            <div className="stagger-item">
              <SustainabilityCard
                label={t('kpi.sustainability.co2_saved')}
                value={kpiMetrics?.co2Impact?.value || "0 kg"}
                subtext={kpiMetrics?.co2Impact?.change || "+0%"}
              />
            </div>
            <div className="stagger-item">
              <SustainabilityCard
                label={t('kpi.sustainability.waste_reduced')}
                value={kpiMetrics?.wasteReduction?.value || "0 kg"}
                subtext={kpiMetrics?.wasteReduction?.description || "via donaciones"}
              />
            </div>
          </div>
        </div>

        {/* Savings & Food Waste - Core Negentropy Metric */}
        <div className="mt-6">
          <h3 className="text-lg font-semibold mb-3">{t('kpi_sections.savings_waste')}</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 items-stretch">
            <SustainabilityCard
              label={t('kpi.sustainability.cost_savings')}
              value={kpiMetrics?.operationalSavings?.value || "$0"}
              subtext={kpiMetrics?.operationalSavings?.change || "+0%"}
            />
            <SustainabilityCard
              label={t('kpi.sustainability.food_waste_reduced')}
              value={kpiMetrics?.wasteReduction?.value || "0 kg"}
              subtext={kpiMetrics?.wasteReduction?.change || "+0%"}
            />
          </div>
        </div>

        {/* Deliverect Quick Access Button */}
        <Card className="bg-gradient-to-r from-blue-500 to-indigo-600 border-0 shadow-lg hover:shadow-xl transition-shadow">

        </Card>



        {aiInsights && <div className="space-y-4">
          {/* Main AI Summary */}
          <div className="apple-card-hover p-6 bg-white backdrop-blur-sm border border-gray-200">
            <h4 className="font-semibold mb-2 text-indigo-900">{t('cards.ai_summary.title')}</h4>
            <p className="text-sm text-indigo-700/80 mb-3">{aiInsights.executive_summary}</p>
            {Array.isArray(aiInsights.recommendations) && aiInsights.recommendations.length > 0 && <div>
              <h5 className="text-sm font-medium mb-1 text-indigo-800">{t('cards.ai_summary.recommendations')}</h5>
              <ul className="list-disc pl-5 text-sm text-indigo-700">
                {aiInsights.recommendations.slice(0, 3).map((r: any, i: number) => <li key={i}>{typeof r === 'string' ? r : r.title || JSON.stringify(r)}</li>)}
              </ul>
            </div>}
          </div>

          {/* Sustainability Impact Cards */}
          {aiInsights.sustainability_impact && <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="apple-card-hover p-4 bg-white backdrop-blur-sm border border-gray-200">
              <h4 className="font-semibold text-emerald-800 mb-2">Sustainability Impact</h4>
              <div className="space-y-3">
                <div>
                  <p className="text-emerald-700/80 text-sm font-medium">CO₂ Saved</p>
                  <p className="text-2xl font-bold text-emerald-900">{aiInsights.sustainability_impact.co2_saved_kg} kg</p>
                  <p className="text-emerald-600 text-sm font-medium">{aiInsights.sustainability_impact.co2_saved_change}</p>
                </div>
                <div>
                  <p className="text-emerald-700/80 text-sm font-medium">Waste Reduced</p>
                  <p className="text-2xl font-bold text-emerald-900">{aiInsights.sustainability_impact.waste_reduced_percentage}%</p>
                  <p className="text-emerald-600 text-sm font-medium">Target: {aiInsights.sustainability_impact.waste_target}%</p>
                </div>
              </div>
            </div>

            <div className="apple-card-hover p-4 bg-white backdrop-blur-sm border border-gray-200">
              <h4 className="font-semibold text-blue-800 mb-2">{t('kpi.insights.title', 'Customer Insights')}</h4>
              <div className="space-y-3">
                <div>
                  <p className="text-foreground text-sm font-medium">{t('kpi.insights.conversion_rate', 'Conversion Rate')}</p>
                  <p className="text-2xl font-bold text-blue-900">{aiInsights.customer_insights.conversion_rate}%</p>
                  <p className="text-emerald-600 text-sm font-medium">{aiInsights.customer_insights.conversion_change}</p>
                </div>
                <div>
                  <p className="text-foreground text-sm font-medium">{t('kpi.insights.return_rate', 'Return Rate')}</p>
                  <p className="text-2xl font-bold text-blue-900">{aiInsights.customer_insights.return_rate}%</p>
                  <p className="text-orange-600 text-sm font-medium">{aiInsights.customer_insights.return_change}</p>
                </div>
              </div>
            </div>

            <div className="apple-card-hover p-4 bg-white backdrop-blur-sm border border-gray-200">
              <h4 className="font-semibold text-purple-800 mb-2">{t('kpi.savings_waste.title', 'Savings & Food Waste')}</h4>
              <div className="space-y-3">
                <div>
                  <p className="text-purple-700/80 text-sm font-medium">{t('kpi.savings_waste.cost_savings', 'Cost Savings')}</p>
                  <p className="text-2xl font-bold text-purple-900">${aiInsights.sustainability_impact.cost_savings}</p>
                  <p className="text-emerald-600 text-sm font-medium">{aiInsights.sustainability_impact.cost_savings_change}</p>
                </div>
                <div>
                  <p className="text-purple-700/80 text-sm font-medium">{t('kpi.savings_waste.waste_reduced', 'Food Waste Reduced')}</p>
                  <p className="text-2xl font-bold text-purple-900">{aiInsights.sustainability_impact.food_waste_reduced_kg} kg</p>
                  <p className="text-emerald-600 text-sm font-medium">{aiInsights.sustainability_impact.food_waste_change}</p>
                </div>
              </div>
            </div>
          </div>}
        </div>}
      </section>

      <main className="px-6 md:grid md:grid-cols-4 md:gap-6">
        {/* KPI groups in a single row */}
        <section className="md:col-span-4 order-1 md:order-0 mt-6">
          {/* Forecasting Overview */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-semibold text-foreground">{t('kpi_sections.forecasting_overview')}</h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              {/* Sales Forecast Card - Adapted from Unified Data */}
              {(() => {
                // Adapt salesHistory to SalesForecast format
                const items = (salesHistory || []).map(item => ({
                  day: item.date,
                  fullDate: item.fullDate,
                  forecast: item.forecast, // Keep as is (could be null)
                  actual: item.actual, // Keep as is (could be null)
                  confidence: item.confidence || 0,
                  isToday: item.isToday || false
                }));

                console.log('📈 [KPI.tsx] Raw salesHistory:', salesHistory?.length || 0, 'items');
                console.log('📈 [KPI.tsx] Mapped items:', items.length, items);

                const todayIndex = items.findIndex(i => i.isToday);
                // Important: Slice history and forecast correctly
                // pastItems includes Today
                const pastItems = todayIndex >= 0 ? items.slice(0, todayIndex + 1) : items;
                // futureItems starts from the day AFTER today
                const futureItems = todayIndex >= 0 ? items.slice(todayIndex + 1) : [];

                console.log('📈 Chart Data Breakdown:', {
                  totalPoints: items.length,
                  todayIndex,
                  pastPoints: pastItems.length,
                  futurePoints: futureItems.length,
                  firstFutureDay: futureItems[0]?.day,
                  samplePast: pastItems.slice(-2),
                  sampleFuture: futureItems.slice(0, 2)
                });

                const next7Days = items;
                const totalForecast = futureItems.reduce((sum, item) => sum + (item.forecast || 0), 0);
                const totalActual = pastItems.reduce((sum, item) => sum + (item.actual || 0), 0);

                // Calculate real growth: (forecast - actual) / actual * 100
                let growthVsLastWeek = 0;
                if (totalActual > 0) {
                  growthVsLastWeek = ((totalForecast - totalActual) / totalActual) * 100;
                }

                // Mock sales forecast object
                const adaptedSalesForecast = {
                  next7Days: next7Days as any, // Temporary cast until interface update
                  totalForecast,
                  growthVsLastWeek: Number(growthVsLastWeek.toFixed(1)),
                  confidenceScore: 88,
                  isToday: items.find(i => i.isToday)?.fullDate // Use fullDate as unique reference
                };


                return <SalesForecastCard data={adaptedSalesForecast} isLoading={isUnifiedLoading} />;
              })()}

              {/* Key Influencing Factors Card */}
              <InfluencingFactorsCard data={factorsData} isLoading={isUnifiedLoading} />
            </div>

            {/* Top Products Forecast Table - Mock Data */}
            {/* Top Products Forecast Table */}
            <TopProductsForecastCard data={topProductsData} isLoading={isUnifiedLoading || loadingInventory} />
          </div>

          {/* Forecast Engine Section */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-semibold text-foreground">{t('kpi_sections.forecast_engine')}</h2>
            </div>
            <ForecastEngineCard isLoading={isUnifiedLoading} />
          </div>

          {/* Pricing Engine Section */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-semibold text-foreground">{t('kpi_sections.pricing_engine')}</h2>
            </div>
            <PricingEngineCard isLoading={isUnifiedLoading} />
          </div>

          {/* Inventory Optimizer Section */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-semibold text-foreground">{t('kpi_sections.inventory_optimizer')}</h2>
            </div>
            <InventoryOptimizerCard isLoading={isUnifiedLoading} />
          </div>

          {/* Risk Engine & Recommendation Engine - Same Row */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-semibold text-foreground">{t('kpi_sections.risk_engine')}</h2>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => refreshData()}
                  disabled={isUnifiedLoading}
                >
                  <RefreshCw className={`h-4 w-4 mr-2 ${isUnifiedLoading ? 'animate-spin' : ''}`} />
                  {t('dashboard.refresh')}
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <RiskEngineSection data={riskData} isLoading={isUnifiedLoading || loadingInventory} />
              <RecommendationEngineCard data={recommendationsData} isLoading={isUnifiedLoading || loadingInventory} />
            </div>
          </div>
        </section>

      </main>

      {/* Main dashboard content and chart - Moved to bottom */}


      {/* Auto Tasks and Suppliers Row */}
      <section className="px-6">
        {/* NSW EPA Compliance Report */}
        <div className="mt-8 max-w-md mx-auto">
          <Card className="bg-white/80">


          </Card>
        </div>

        <div className="text-center text-sm text-gray-500 space-y-2 mb-6 mt-8">
          <div className="flex flex-col gap-4">
            <AustralianComplianceDialog />

          </div>
        </div>
      </section>
    </div>

    {/* Action Details Dialog */}
    <ActionDetailsDialog open={dialogOpen} onOpenChange={setDialogOpen} actionDetails={currentActionDetails} onConfirm={handleConfirmAction} onCancel={handleCancelAction} />

    <BottomNav />
  </div>;
};
export default KPI;