import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HelpTooltip } from "@/components/dashboard/HelpTooltip";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowUp, ArrowDown, Minus } from "lucide-react";
import { useEffect, useState } from "react";
import { performanceEngineService, PricingItem } from "@/services/performanceEngineService";
import { useAuth } from "@/context/AuthContext";
import { useTranslation } from "react-i18next";

import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

interface PricingEngineCardProps {
  isLoading?: boolean;
}

const PricingEngineCard = ({ isLoading: externalLoading }: PricingEngineCardProps) => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [pricingData, setPricingData] = useState<PricingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchProduct, setSearchProduct] = useState("");
  const [searchSku, setSearchSku] = useState("");

  useEffect(() => {
    const loadData = async () => {
      if (!user?.uid) return;

      setLoading(true);
      try {
        const data = await performanceEngineService.getPricingData(user.uid);
        setPricingData(data);
      } catch (error) {
        console.error("Error loading pricing data:", error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [user?.uid]);

  const isLoading = externalLoading || loading;

  const getPriceIcon = (direction: "up" | "down" | "neutral") => {
    if (direction === "up") return <ArrowUp className="h-3 w-3 text-green-600" />;
    if (direction === "down") return <ArrowDown className="h-3 w-3 text-orange-600" />;
    return <Minus className="h-3 w-3 text-muted-foreground" />;
  };

  const getImpactColor = (impact: string) => {
    if (impact.startsWith("+")) return "text-green-600";
    if (impact.startsWith("-")) return "text-orange-600";
    return "text-muted-foreground";
  };

  if (isLoading) {
    return (
      <Card className="glass-card">
        <CardHeader>
          <CardTitle>{t('cards.pricing_engine.title')}</CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[350px] w-full" />
        </CardContent>
      </Card>
    );
  }

  // Filter Logic (Same as ForecastEngine)
  const filteredData = pricingData.filter(item => {
    const term = searchProduct.trim().toLowerCase();
    const skuTerm = searchSku.trim().toLowerCase();

    // Safety check for null/undefined fields
    const itemName = String(item.productName || "").toLowerCase();
    const itemSku = String(item.sku || "").toLowerCase();

    const matchesProduct = term === "" || itemName.includes(term);
    const matchesSku = skuTerm === "" || itemSku.includes(skuTerm);

    return matchesProduct && matchesSku;
  });

  const isSearching = searchProduct.trim() !== "" || searchSku.trim() !== "";
  let displayData: PricingItem[] = [];

  if (isSearching) {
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
        if (nameA.startsWith(term) && !nameB.startsWith(term)) return -1;
        if (nameB.startsWith(term) && !nameA.startsWith(term)) return 1;
      }

      // 2. SKU Relevance
      if (skuTerm) {
        if (skuA === skuTerm && skuB !== skuTerm) return -1;
        if (skuB === skuTerm && skuA !== skuTerm) return 1;
        if (skuA.startsWith(skuTerm) && !skuB.startsWith(skuTerm)) return -1;
        if (skuB.startsWith(skuTerm) && !skuA.startsWith(skuTerm)) return 1;
      }

      return 0;
    }).slice(0, 5);
  } else {
    displayData = filteredData.slice(0, 5);
  }

  return (
    <Card className="glass-card">
      <CardHeader>
        <div className="flex items-start justify-between">
          <CardTitle className="flex items-center gap-2">
            {t('cards.pricing_engine.title')}
            <HelpTooltip kpiName={t('cards.pricing_engine.title')} />
          </CardTitle>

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
        {/* Pricing Table */}
        <div className="rounded-md border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="font-semibold">{t('cards.pricing_engine.table.sku')}</TableHead>
                <TableHead className="font-semibold text-right">{t('cards.pricing_engine.table.current')}</TableHead>
                <TableHead className="font-semibold text-right">{t('cards.pricing_engine.table.recommended')}</TableHead>
                <TableHead className="font-semibold text-right">{t('cards.pricing_engine.table.margin_impact')}</TableHead>
                <TableHead className="font-semibold text-right">{t('cards.pricing_engine.table.demand_impact')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {displayData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    {t('cards.forecast_engine.no_data')}
                  </TableCell>
                </TableRow>
              ) : (
                displayData.map((item) => (
                  <TableRow key={item.sku}>
                    <TableCell className="font-medium">
                      <div className="flex flex-col">
                        <span>{item.sku}</span>
                        <span className="text-xs text-muted-foreground">{item.productName}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">${item.currentPrice.toFixed(2)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        {getPriceIcon(item.direction)}
                        <span className="font-medium">${item.recommendedPrice.toFixed(2)}</span>
                      </div>
                    </TableCell>
                    <TableCell className={`text-right font-medium ${getImpactColor(item.marginImpact)}`}>
                      {item.marginImpact}
                    </TableCell>
                    <TableCell className={`text-right font-medium ${getImpactColor(item.demandImpact)}`}>
                      {item.demandImpact}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Explanation */}
        <p className="text-sm text-muted-foreground leading-relaxed">
          {t('cards.pricing_engine.explanation')}
        </p>
      </CardContent>
    </Card>
  );
};
export default PricingEngineCard;
