import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HelpTooltip } from "@/components/dashboard/HelpTooltip";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { useEffect, useState } from "react";
import { performanceEngineService, ForecastItem, ForecastChartData } from "@/services/performanceEngineService";
import { useAuth } from "@/context/AuthContext";
import { useTranslation } from "react-i18next";
import { Search } from "lucide-react";

interface ForecastEngineCardProps {
  isLoading?: boolean;
}

const ForecastEngineCard = ({ isLoading: externalLoading }: ForecastEngineCardProps) => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [forecastData, setForecastData] = useState<ForecastItem[]>([]);
  const [chartData, setChartData] = useState<ForecastChartData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchProduct, setSearchProduct] = useState("");
  const [searchSku, setSearchSku] = useState("");

  useEffect(() => {
    const loadData = async () => {
      if (!user?.uid) return;

      setLoading(true);
      try {
        const data = await performanceEngineService.getForecastData(user.uid);
        setForecastData(data.forecastData);
        setChartData(data.chartData);
      } catch (error) {
        console.error("Error loading forecast data:", error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [user?.uid]);

  const isLoading = externalLoading || loading;

  const getConfidenceBadgeVariant = (confidence: number) => {
    if (confidence >= 85) return "default";
    if (confidence >= 75) return "secondary";
    return "outline";
  };

  if (isLoading) {
    return (
      <Card className="apple-card">
        <CardHeader>
          <CardTitle>{t('cards.forecast_engine.title')}</CardTitle>
          <p className="text-sm text-muted-foreground">
            Predicciones basadas en historial, clima, eventos y estacionalidad
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          <Skeleton className="h-[200px] w-full" />
          <Skeleton className="h-[300px] w-full" />
        </CardContent>
      </Card>
    );
  }

  // Filter forecast data based on search
  // Filter forecast data based on search
  const filteredData = forecastData.filter(item => {
    const term = searchProduct.trim().toLowerCase();
    const skuTerm = searchSku.trim().toLowerCase();

    // Safety check for null/undefined fields
    const itemName = String(item.productName || "").toLowerCase();
    const itemSku = String(item.sku || "").toLowerCase();

    const matchesProduct = term === "" || itemName.includes(term);
    const matchesSku = skuTerm === "" || itemSku.includes(skuTerm);

    return matchesProduct && matchesSku;
  });

  // Optimize Search Display: Relevance Sorting
  // This ensures that if I search "Milk", "Milk 1L" (Exact/Start) floats to top over "Soy Milk" (Contains),
  // effectively solving the "I can't find my product in the top 5" issue.
  const isSearching = searchProduct.trim() !== "" || searchSku.trim() !== "";
  let displayData: ForecastItem[] = [];

  if (isSearching) {
    // Sort a clone to avoid mutating the filtered reference processing
    displayData = [...filteredData].sort((a, b) => {
      const term = searchProduct.trim().toLowerCase();
      const skuTerm = searchSku.trim().toLowerCase();

      const nameA = String(a.productName || "").toLowerCase();
      const nameB = String(b.productName || "").toLowerCase();
      const skuA = String(a.sku || "").toLowerCase();
      const skuB = String(b.sku || "").toLowerCase();

      // 1. Exact Name Match Priority
      if (term) {
        if (nameA === term && nameB !== term) return -1;
        if (nameB === term && nameA !== term) return 1;

        // 2. Starts With Name Priority
        if (nameA.startsWith(term) && !nameB.startsWith(term)) return -1;
        if (nameB.startsWith(term) && !nameA.startsWith(term)) return 1;
      }

      // 3. SKU Relevance
      if (skuTerm) {
        if (skuA === skuTerm && skuB !== skuTerm) return -1;
        if (skuB === skuTerm && skuA !== skuTerm) return 1;

        if (skuA.startsWith(skuTerm) && !skuB.startsWith(skuTerm)) return -1;
        if (skuB.startsWith(skuTerm) && !skuA.startsWith(skuTerm)) return 1;
      }

      // Default: Keep Demand Sort (Stable Sort)
      return 0;
    }).slice(0, 5);
  } else {
    displayData = filteredData.slice(0, 5);
  }

  return (
    <Card className="apple-card">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="space-y-1 flex-1">
            <CardTitle className="flex items-center gap-2">
              {t('cards.forecast_engine.title')}
              <HelpTooltip kpiName={t('cards.forecast_engine.title')} />
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Predicciones de los próximos 7 días
              {isSearching ? (
                <span className="font-medium text-primary ml-1">• Top 5 resultados de búsqueda</span>
              ) : (
                <span className="ml-1">• Top 5 (Mayor Demanda)</span>
              )}
            </p>
          </div>

          {/* Search Filters */}
          <div className="flex gap-2">
            <div className="relative w-48">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar producto..."
                value={searchProduct}
                onChange={(e) => setSearchProduct(e.target.value)}
                className="pl-8"
              />
            </div>
            <div className="relative w-32">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="SKU..."
                value={searchSku}
                onChange={(e) => setSearchSku(e.target.value)}
                className="pl-8"
              />
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Forecast Table */}
        <div className="rounded-md border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="font-semibold">Producto</TableHead>
                <TableHead className="font-semibold text-right">{t('cards.forecast_engine.table.forecast')}</TableHead>
                <TableHead className="font-semibold text-right">{t('cards.forecast_engine.table.confidence')}</TableHead>
                <TableHead className="font-semibold">{t('cards.forecast_engine.table.drivers')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {displayData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                    {searchProduct || searchSku ? 'No se encontraron productos' : t('cards.forecast_engine.no_data')}
                  </TableCell>
                </TableRow>
              ) : (
                displayData.map((item) => (
                  <TableRow key={item.sku}>
                    <TableCell className="font-medium">
                      <div className="flex flex-col">
                        <span className="text-sm">{item.productName}</span>
                        <span className="text-xs text-muted-foreground">SKU: {item.sku}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">{item.demandForecast} units</TableCell>
                    <TableCell className="text-right">
                      <Badge variant={getConfidenceBadgeVariant(item.confidence)}>
                        {item.confidence}%
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">{item.drivers}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Explanation */}
        <p className="text-sm text-muted-foreground leading-relaxed">
          {t('cards.forecast_engine.explanation')}
        </p>
      </CardContent>
    </Card>
  );
};

export default ForecastEngineCard;
