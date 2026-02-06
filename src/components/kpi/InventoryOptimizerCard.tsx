import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HelpTooltip } from "@/components/dashboard/HelpTooltip";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertTriangle, CheckCircle, AlertCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { performanceEngineService, InventoryItem } from "@/services/performanceEngineService";
import { useAuth } from "@/context/AuthContext";
import { useTranslation } from "react-i18next";

import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

interface InventoryOptimizerCardProps {
  isLoading?: boolean;
}

const InventoryOptimizerCard = ({ isLoading: externalLoading }: InventoryOptimizerCardProps) => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [inventoryData, setInventoryData] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchProduct, setSearchProduct] = useState("");
  const [searchSku, setSearchSku] = useState("");

  useEffect(() => {
    const loadData = async () => {
      if (!user?.uid) return;

      setLoading(true);
      try {
        const data = await performanceEngineService.getInventoryData(user.uid);
        setInventoryData(data);
      } catch (error) {
        console.error("Error loading inventory data:", error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [user?.uid]);

  const isLoading = externalLoading || loading;

  const getRiskBadgeVariant = (risk: "high" | "medium" | "low") => {
    if (risk === "high") return "destructive";
    if (risk === "medium") return "secondary";
    return "default";
  };

  const getRiskIcon = (risk: "high" | "medium" | "low") => {
    if (risk === "high") return <AlertTriangle className="h-4 w-4 text-destructive" />;
    if (risk === "medium") return <AlertCircle className="h-4 w-4 text-orange-500" />;
    return <CheckCircle className="h-4 w-4 text-green-600" />;
  };

  const getStockComparison = (current: number, recommended: number) => {
    const diff = ((current - recommended) / recommended) * 100;
    if (Math.abs(diff) < 10) return "text-green-600";
    if (current < recommended) return "text-orange-600";
    return "text-blue-600";
  };

  if (isLoading) {
    return (
      <Card className="apple-card">
        <CardHeader>
          <CardTitle>{t('cards.inventory_optimizer.title')}</CardTitle>
          <p className="text-sm text-muted-foreground">
            Predicciones basadas en historial, clima, eventos y estacionalidad
          </p>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[400px] w-full" />
        </CardContent>
      </Card>
    );
  }

  // Filter Logic
  const filteredData = inventoryData.filter(item => {
    const term = searchProduct.trim().toLowerCase();
    const skuTerm = searchSku.trim().toLowerCase();

    const itemName = String(item.productName || "").toLowerCase();
    const itemSku = String(item.sku || "").toLowerCase();

    const matchesProduct = term === "" || itemName.includes(term);
    const matchesSku = skuTerm === "" || itemSku.includes(skuTerm);

    return matchesProduct && matchesSku;
  });

  const isSearching = searchProduct.trim() !== "" || searchSku.trim() !== "";
  let displayData: InventoryItem[] = [];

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
    <Card className="apple-card">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2">
              {t('cards.inventory_optimizer.title')}
              <HelpTooltip kpiName={t('cards.inventory_optimizer.title')} />
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Algoritmo IEP (Índice de Excedente Probable) con TimesFM para minimizar desperdicios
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
        {/* Inventory Table */}
        <div className="rounded-md border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="font-semibold">{t('cards.inventory_optimizer.table.sku')}</TableHead>
                <TableHead className="font-semibold text-right">{t('cards.inventory_optimizer.table.current')}</TableHead>
                <TableHead className="font-semibold text-right">{t('cards.inventory_optimizer.table.recommended')}</TableHead>
                <TableHead className="font-semibold">{t('cards.inventory_optimizer.table.risk')}</TableHead>
                <TableHead className="font-semibold">Acción Recomendada</TableHead>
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
                    <TableCell className={`text-right font-medium ${getStockComparison(item.currentStock, item.recommendedStock)}`}>
                      {item.currentStock} {t('units', 'units')}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {item.recommendedStock} {t('units', 'units')}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getRiskIcon(item.riskLevel)}
                        <Badge variant={getRiskBadgeVariant(item.riskLevel)}>
                          {t(`risk.${item.riskLevel}`, item.riskLevel.charAt(0).toUpperCase() + item.riskLevel.slice(1))}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      {item.suggestedAction ? (
                        <div className="flex flex-col gap-1">
                          {/* Action Badge */}
                          {item.suggestedAction === 'donate' && (
                            <Badge variant="destructive" className="w-fit">
                              🚨 Donar a Plan B
                            </Badge>
                          )}
                          {item.suggestedAction === 'discount' && (
                            <Badge variant="secondary" className="w-fit bg-orange-100 text-orange-800 border-orange-200">
                              💰 Descuento -{item.discountPercentage}%
                            </Badge>
                          )}
                          {item.suggestedAction === 'maintain' && (
                            <Badge variant="default" className="w-fit bg-green-100 text-green-800 border-green-200">
                              ✅ Precio completo
                            </Badge>
                          )}

                          {/* IEP Details */}
                          {item.iep !== undefined && (
                            <span className="text-[10px] text-muted-foreground">
                              IEP: {item.iep > 0 ? '+' : ''}{item.iep.toFixed(0)} un.
                              ({item.iepPercentage !== undefined ? `${item.iepPercentage.toFixed(0)}%` : '0%'})
                              {item.daysUntilExpiration !== undefined && ` · ${item.daysUntilExpiration}d`}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">
                          {t('cards.inventory_optimizer.suggestion.order', { count: item.suggestedOrderQuantity, defaultValue: `Order ${item.suggestedOrderQuantity} units` })}
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Explanation */}
        <p className="text-sm text-muted-foreground leading-relaxed">
          {t('cards.inventory_optimizer.explanation')}
        </p>
      </CardContent>
    </Card>
  );
};
export default InventoryOptimizerCard;
