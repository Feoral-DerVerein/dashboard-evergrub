import { useState, useEffect, memo } from 'react';
import { HelpTooltip } from '@/components/dashboard/HelpTooltip';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { predictiveAnalyticsService, SalesPrediction } from '@/services/predictiveAnalyticsService';
import { productService } from '@/services/productService';
import {
  TrendingUp,
  ChevronsUpDown,
  Check,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  AlertTriangle,
  Search
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/context/AuthContext';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Button } from '@/components/ui/button';
import { cn } from "@/lib/utils";
import { Input } from '@/components/ui/input';

const SalesPredictionChart = memo(() => {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const [timeRange, setTimeRange] = useState<'hour' | 'day' | 'week' | 'month'>('day');

  // Independent Filter States
  const [selectedProduct, setSelectedProduct] = useState<string | null>(null); // By Name
  const [selectedSku, setSelectedSku] = useState<string | null>(null); // By SKU

  const [products, setProducts] = useState<any[]>([]);
  const [data, setData] = useState<SalesPrediction[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Combobox verification states
  const [openProductCombo, setOpenProductCombo] = useState(false);
  const [openSkuCombo, setOpenSkuCombo] = useState(false);

  // Fetch available products
  useEffect(() => {
    const fetchProducts = async () => {
      if (user?.uid) {
        try {
          const fetchedProducts = await productService.getProductsByUser(user.uid);
          // Enrich with mock SKUs if missing for demo purposes
          const productsWithSku = fetchedProducts.map((p, index) => ({
            ...p,
            sku: p.sku || `SKU-${1000 + index}` // Fallback SKU generation
          }));
          setProducts(productsWithSku);
        } catch (error) {
          console.error("Error fetching products:", error);
        }
      }
    };
    fetchProducts();
  }, [user]);

  // Fetch forecast data
  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      setIsLoading(true);

      // determine effective filter
      let effectiveProductFilter: string | undefined = undefined;

      if (selectedProduct) {
        effectiveProductFilter = selectedProduct;
      } else if (selectedSku) {
        // Resolve SKU to product name for the API (assuming API expects name for now)
        const product = products.find(p => p.sku === selectedSku);
        if (product) effectiveProductFilter = product.name;
      }

      const predictions = await predictiveAnalyticsService.getSalesPrediction(
        user.uid,
        timeRange,
        effectiveProductFilter
      );
      setData(predictions);
      setIsLoading(false);
    };
    fetchData();
  }, [timeRange, selectedProduct, selectedSku, user, products]);


  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const locale = i18n.language === 'en' ? 'en-GB' :
      i18n.language === 'es' ? 'es-MX' :
        i18n.language === 'ca' ? 'ca-ES' : 'de-DE';

    switch (timeRange) {
      case 'hour':
        return date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
      case 'day':
        return date.toLocaleDateString(locale, { weekday: 'short', day: 'numeric' });
      case 'week':
        return `W ${Math.ceil(date.getDate() / 7)}`;
      case 'month':
        return date.toLocaleDateString(locale, { month: 'short' });
      default:
        return '';
    }
  };

  const chartData = data.map((item) => ({
    date: formatDate(item.date),
    actual: item.actual,
    predicted: item.predicted,
    confidence: item.confidence,
  }));

  const CustomDot = (props: any) => {
    const { cx, cy, stroke, value } = props;
    if (!cx || !cy) return null;
    return (
      <g>
        <circle cx={cx} cy={cy} r={6} fill="#ffffff" stroke="#22c55e" strokeWidth={2} />
        <circle cx={cx} cy={cy} r={4} fill="#22c55e" className="animate-pulse" />
        <circle cx={cx} cy={cy} r={12} fill="#22c55e" opacity={0.2} filter="url(#glow)" />
      </g>
    );
  };

  return (
    <Card className="overflow-hidden border-primary/20 bg-background/50 backdrop-blur-sm">
      <CardHeader className="pb-2">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-primary/10 rounded-lg">
              <TrendingUp className="h-5 w-5 text-primary" />
            </div>
            <CardTitle className="flex items-center gap-2">
              {t('sales_prediction.title')}
              <HelpTooltip kpiName="Predicción de Ventas - Próximos 7 Días" />
            </CardTitle>
          </div>

          <div className="flex flex-wrap gap-2 w-full md:w-auto">
            {/* Time Selector */}
            <Select value={timeRange} onValueChange={(value: any) => setTimeRange(value)}>
              <SelectTrigger className="w-[110px] bg-background/50 border-primary/20">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="hour">{t('sales_prediction.filters.time_range.hourly')}</SelectItem>
                <SelectItem value="day">{t('sales_prediction.filters.time_range.daily')}</SelectItem>
                <SelectItem value="week">{t('sales_prediction.filters.time_range.weekly')}</SelectItem>
                <SelectItem value="month">{t('sales_prediction.filters.time_range.monthly')}</SelectItem>
              </SelectContent>
            </Select>

            {/* Product Name Search */}
            <Popover open={openProductCombo} onOpenChange={setOpenProductCombo}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={openProductCombo}
                  className="min-w-[140px] justify-start gap-2 border-primary/20 bg-background/50"
                >
                  <span className="truncate">
                    {selectedProduct || "Productos"}
                  </span>
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[200px] p-0">
                <Command>
                  <CommandInput placeholder="Nombre del producto..." />
                  <CommandList>
                    <CommandEmpty>No encontrado.</CommandEmpty>
                    <CommandGroup>
                      <CommandItem
                        value="all"
                        onSelect={() => {
                          setSelectedProduct(null); // Clear filter
                          setOpenProductCombo(false);
                        }}
                      >
                        <Check className={cn("mr-2 h-4 w-4", !selectedProduct ? "opacity-100" : "opacity-0")} />
                        Todos los productos
                      </CommandItem>
                      {Array.from(new Set(products.map(p => p.name).filter(Boolean))).filter(name => !name.toLowerCase().includes('test product')).sort().map((productName) => (
                        <CommandItem
                          key={`prod-${productName}`}
                          value={productName}
                          onSelect={(currentValue) => {
                            setSelectedProduct(currentValue === selectedProduct ? null : currentValue);
                            setSelectedSku(null); // Clear SKU when product selected
                            setOpenProductCombo(false);
                          }}
                        >
                          <Check className={cn("mr-2 h-4 w-4", selectedProduct === productName ? "opacity-100" : "opacity-0")} />
                          {productName}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>

            {/* SKU Search */}
            <Popover open={openSkuCombo} onOpenChange={setOpenSkuCombo}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={openSkuCombo}
                  className="w-[140px] justify-between border-primary/20 bg-background/50"
                >
                  <span className="truncate">
                    {selectedSku ? `SKU: ${selectedSku}` : "SKU"}
                  </span>
                  <Search className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[200px] p-0">
                <Command>
                  <CommandInput placeholder="Buscar SKU..." />
                  <CommandList>
                    <CommandEmpty>SKU no encontrado.</CommandEmpty>
                    <CommandGroup>
                      <CommandItem
                        value="all_skus"
                        onSelect={() => {
                          setSelectedSku(null);
                          setOpenSkuCombo(false);
                        }}
                      >
                        <Check className={cn("mr-2 h-4 w-4", !selectedSku ? "opacity-100" : "opacity-0")} />
                        Todos
                      </CommandItem>
                      {products.map((product) => (
                        <CommandItem
                          key={`sku-${product.id}`}
                          value={product.sku}
                          onSelect={(currentValue) => {
                            // Find the actual SKU string based on value (which might be lowercased by command)
                            // Use the product's actual SKU
                            setSelectedSku(product.sku === selectedSku ? null : product.sku);
                            setSelectedProduct(null); // Clear Prod Name when SKU selected
                            setOpenSkuCombo(false);
                          }}
                        >
                          <Check className={cn("mr-2 h-4 w-4", selectedSku === product.sku ? "opacity-100" : "opacity-0")} />
                          {product.sku} <span className="ml-2 text-xs text-muted-foreground truncate">({product.name})</span>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>

          </div>
        </div>
        <CardDescription>
          {selectedProduct
            ? `Predicción para: ${selectedProduct}`
            : selectedSku
              ? `Predicción para SKU: ${selectedSku} (${products.find(p => p.sku === selectedSku)?.name || '...'})`
              : t('sales_prediction.description')}
        </CardDescription>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <Skeleton className="h-[400px] w-full" />
        ) : (
          <div className="p-4 bg-gradient-to-b from-background/50 to-background border border-primary/10 rounded-xl shadow-inner">
            {data.length > 0 ? (
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 10 }}>
                  <defs>
                    <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.2} />
                      <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                    <filter id="glow" height="300%" width="300%" x="-75%" y="-75%">
                      <feGaussianBlur stdDeviation="4" result="coloredBlur" />
                      <feMerge>
                        <feMergeNode in="coloredBlur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" opacity={0.4} />
                  <XAxis dataKey="date" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} tickLine={false} axisLine={false} dy={10} />
                  <YAxis tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} tickLine={false} axisLine={false} tickFormatter={(value) => `€${value}`} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                    itemStyle={{ color: '#000000', padding: '4px 0' }}
                    labelStyle={{ color: '#000000', fontWeight: 'bold' }}
                    formatter={(value: number, name: string) => [`€${value.toFixed(2)}`, name === 'Actual Sales' ? 'Ventas Reales' : 'Predicción AI']}
                  />
                  <Legend iconType="circle" />
                  <Line type="monotone" dataKey="actual" stroke="#3b82f6" strokeWidth={4} name="Actual Sales" dot={<CustomDot />} activeDot={{ r: 8, strokeWidth: 0, fill: '#fff', filter: 'url(#glow)' }} filter="url(#glow)" animationDuration={1500} />
                  <Line type="monotone" dataKey="predicted" stroke="#475569" strokeWidth={2} strokeDasharray="4 4" name="Prediction" dot={{ r: 3, fill: '#22c55e', strokeWidth: 0 }} activeDot={{ r: 6, fill: '#22c55e', filter: 'url(#glow)' }} opacity={0.8} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[400px] flex items-center justify-center text-gray-500">
                No hay datos suficientes para este producto.
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
});

SalesPredictionChart.displayName = 'SalesPredictionChart';

export default SalesPredictionChart;
