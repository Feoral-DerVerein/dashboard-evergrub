import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { predictiveAnalyticsService } from '@/services/predictiveAnalyticsService';
import { performanceEngineService } from '@/services/performanceEngineService';
import { pricingEngineService } from '@/services/pricingEngineService';
import { productService } from '@/services/productService';
import { TrendingUp, DollarSign, Package, BarChart3, Search, ChevronsUpDown, Check } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/context/AuthContext';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { HelpTooltip } from '@/components/dashboard/HelpTooltip';

type MetricType = 'sales' | 'forecast' | 'pricing' | 'inventory';

export default function UnifiedAnalyticsChart() {
    const { t, i18n } = useTranslation();
    const { user } = useAuth();

    const [activeMetric, setActiveMetric] = useState<MetricType>('sales');
    const [timeRange, setTimeRange] = useState<'hour' | 'day' | 'week' | 'month'>('day');
    const [selectedProduct, setSelectedProduct] = useState<string | null>(null);
    const [selectedSku, setSelectedSku] = useState<string | null>(null);
    const [products, setProducts] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const [salesData, setSalesData] = useState<any[]>([]);
    const [forecastData, setForecastData] = useState<any[]>([]);
    const [pricingData, setPricingData] = useState<any[]>([]);
    const [inventoryData, setInventoryData] = useState<any[]>([]);

    const [openProductCombo, setOpenProductCombo] = useState(false);
    const [openSkuCombo, setOpenSkuCombo] = useState(false);

    useEffect(() => {
        const fetchProducts = async () => {
            if (user?.uid) {
                try {
                    const fetchedProducts = await productService.getProductsByUser(user.uid);
                    const productsWithSku = fetchedProducts.map((p, index) => ({
                        ...p,
                        sku: p.sku || `SKU-${1000 + index}`
                    }));
                    setProducts(productsWithSku);
                } catch (error) {
                    console.error('Error fetching products:', error);
                }
            }
        };
        fetchProducts();
    }, [user]);

    useEffect(() => {
        const fetchData = async () => {
            if (!user) return;
            setIsLoading(true);

            let effectiveProductFilter: string | undefined = undefined;
            if (selectedProduct) {
                effectiveProductFilter = selectedProduct;
            } else if (selectedSku) {
                const product = products.find(p => p.sku === selectedSku);
                if (product) effectiveProductFilter = product.name;
            }

            try {
                switch (activeMetric) {
                    case 'sales':
                        const predictions = await predictiveAnalyticsService.getSalesPrediction(user.uid, timeRange, effectiveProductFilter);
                        setSalesData(predictions);
                        break;
                    case 'forecast':
                        const { forecastData: forecast } = await performanceEngineService.getForecastData(user.uid);
                        setForecastData(forecast);
                        break;
                    case 'pricing':
                        const pricing = await pricingEngineService.getOptimalPricingRecommendations(user.uid);
                        setPricingData(pricing);
                        break;
                    case 'inventory':
                        const inventory = await performanceEngineService.getInventoryData(user.uid);
                        setInventoryData(inventory);
                        break;
                }
            } catch (error) {
                console.error(`Error fetching ${activeMetric} data:`, error);
            }
            setIsLoading(false);
        };
        fetchData();
    }, [activeMetric, timeRange, selectedProduct, selectedSku, user, products]);

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        const locale = i18n.language === 'en' ? 'en-GB' : i18n.language === 'es' ? 'es-MX' : i18n.language === 'ca' ? 'ca-ES' : 'de-DE';
        switch (timeRange) {
            case 'hour': return date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
            case 'day': return date.toLocaleDateString(locale, { weekday: 'short', day: 'numeric' });
            case 'week': return `W ${Math.ceil(date.getDate() / 7)}`;
            case 'month': return date.toLocaleDateString(locale, { month: 'short' });
            default: return '';
        }
    };

    const getMetricIcon = () => {
        switch (activeMetric) {
            case 'sales': return <TrendingUp className="h-5 w-5 text-primary" />;
            case 'forecast': return <BarChart3 className="h-5 w-5 text-blue-600" />;
            case 'pricing': return <DollarSign className="h-5 w-5 text-green-600" />;
            case 'inventory': return <Package className="h-5 w-5 text-orange-600" />;
        }
    };

    const getMetricTitle = () => {
        switch (activeMetric) {
            case 'sales': return 'Predicción de Ventas';
            case 'forecast': return 'Previsión de Demanda';
            case 'pricing': return 'Precios Óptimos';
            case 'inventory': return 'Niveles de Inventario Óptimos';
        }
    };

    const renderChart = () => {
        if (isLoading) return <Skeleton className="h-[400px] w-full" />;

        const chartProps = { margin: { top: 20, right: 30, left: 0, bottom: 10 } };

        if (activeMetric === 'sales') {
            const data = salesData.map(item => ({ date: formatDate(item.date), actual: item.actual, predicted: item.predicted }));
            return data.length > 0 ? (
                <ResponsiveContainer width="100%" height={400}>
                    <LineChart data={data} {...chartProps}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" opacity={0.4} />
                        <XAxis dataKey="date" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
                        <YAxis tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} tickFormatter={(v) => `€${v}`} />
                        <Tooltip />
                        <Legend />
                        <Line type="monotone" dataKey="actual" stroke="#3b82f6" strokeWidth={3} name="Ventas Reales" />
                        <Line type="monotone" dataKey="predicted" stroke="#22c55e" strokeWidth={2} strokeDasharray="4 4" name="Predicción" />
                    </LineChart>
                </ResponsiveContainer>
            ) : <div className="h-[400px] flex items-center justify-center text-muted-foreground">No hay datos</div>;
        }

        if (activeMetric === 'forecast') {
            const data = forecastData.slice(0, 10).map(item => ({ product: item.product_name || 'Unknown', demand: item.predicted_demand || 0 }));
            return data.length > 0 ? (
                <ResponsiveContainer width="100%" height={400}>
                    <BarChart data={data} {...chartProps}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" opacity={0.4} />
                        <XAxis dataKey="product" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} angle={-45} textAnchor="end" height={100} />
                        <YAxis tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="demand" fill="#3b82f6" radius={[8, 8, 0, 0]} name="Demanda Predicha" />
                    </BarChart>
                </ResponsiveContainer>
            ) : <div className="h-[400px] flex items-center justify-center text-muted-foreground">No hay datos</div>;
        }

        if (activeMetric === 'pricing') {
            const data = pricingData.slice(0, 10).map(item => ({ product: item.product_name || 'Unknown', current: item.current_price || 0, recommended: item.recommended_price || 0 }));
            return data.length > 0 ? (
                <ResponsiveContainer width="100%" height={400}>
                    <BarChart data={data} {...chartProps}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" opacity={0.4} />
                        <XAxis dataKey="product" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} angle={-45} textAnchor="end" height={100} />
                        <YAxis tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} tickFormatter={(v) => `€${v}`} />
                        <Tooltip formatter={(v: number) => `€${v.toFixed(2)}`} />
                        <Legend />
                        <Bar dataKey="current" fill="#94a3b8" radius={[8, 8, 0, 0]} name="Precio Actual" />
                        <Bar dataKey="recommended" fill="#22c55e" radius={[8, 8, 0, 0]} name="Precio Recomendado" />
                    </BarChart>
                </ResponsiveContainer>
            ) : <div className="h-[400px] flex items-center justify-center text-muted-foreground">No hay datos</div>;
        }

        if (activeMetric === 'inventory') {
            const data = inventoryData.slice(0, 10).map((item: any) => ({ product: item.product_name || 'Unknown', current: item.current_stock || 0, optimal: item.optimal_stock || 0 }));
            return data.length > 0 ? (
                <ResponsiveContainer width="100%" height={400}>
                    <BarChart data={data} {...chartProps}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" opacity={0.4} />
                        <XAxis dataKey="product" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} angle={-45} textAnchor="end" height={100} />
                        <YAxis tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="current" fill="#f59e0b" radius={[8, 8, 0, 0]} name="Stock Actual" />
                        <Bar dataKey="optimal" fill="#10b981" radius={[8, 8, 0, 0]} name="Stock Óptimo" />
                    </BarChart>
                </ResponsiveContainer>
            ) : <div className="h-[400px] flex items-center justify-center text-muted-foreground">No hay datos</div>;
        }

        return null;
    };

    return (
        <Card className="overflow-hidden border-primary/20 bg-background/50 backdrop-blur-sm">
            <CardHeader className="pb-2">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                        <div className="p-2 bg-primary/10 rounded-lg">{getMetricIcon()}</div>
                        <CardTitle className="flex items-center gap-2">
                            {getMetricTitle()}
                            <HelpTooltip kpiName="Análisis Unificado" />
                        </CardTitle>
                    </div>

                    <div className="flex flex-wrap gap-2 w-full md:w-auto">
                        {activeMetric === 'sales' && (
                            <Select value={timeRange} onValueChange={(value: any) => setTimeRange(value)}>
                                <SelectTrigger className="w-[110px]">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="hour">Por Hora</SelectItem>
                                    <SelectItem value="day">Por Día</SelectItem>
                                    <SelectItem value="week">Por Semana</SelectItem>
                                    <SelectItem value="month">Por Mes</SelectItem>
                                </SelectContent>
                            </Select>
                        )}

                        <Popover open={openProductCombo} onOpenChange={setOpenProductCombo}>
                            <PopoverTrigger asChild>
                                <Button variant="outline" className="min-w-[140px]">
                                    {selectedProduct || 'Productos'}
                                    <ChevronsUpDown className="ml-2 h-4 w-4" />
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[200px] p-0">
                                <Command>
                                    <CommandInput placeholder="Nombre..." />
                                    <CommandList>
                                        <CommandEmpty>No encontrado</CommandEmpty>
                                        <CommandGroup>
                                            <CommandItem onSelect={() => { setSelectedProduct(null); setOpenProductCombo(false); }}>
                                                <Check className={cn('mr-2 h-4 w-4', !selectedProduct ? 'opacity-100' : 'opacity-0')} />
                                                Todos
                                            </CommandItem>
                                            {Array.from(new Set(products.map(p => p.name).filter(Boolean))).sort().map((name) => (
                                                <CommandItem key={name} onSelect={() => { setSelectedProduct(name); setSelectedSku(null); setOpenProductCombo(false); }}>
                                                    <Check className={cn('mr-2 h-4 w-4', selectedProduct === name ? 'opacity-100' : 'opacity-0')} />
                                                    {name}
                                                </CommandItem>
                                            ))}
                                        </CommandGroup>
                                    </CommandList>
                                </Command>
                            </PopoverContent>
                        </Popover>

                        <Popover open={openSkuCombo} onOpenChange={setOpenSkuCombo}>
                            <PopoverTrigger asChild>
                                <Button variant="outline" className="w-[140px]">
                                    {selectedSku ? `SKU: ${selectedSku}` : 'SKU'}
                                    <Search className="ml-2 h-4 w-4" />
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[200px] p-0">
                                <Command>
                                    <CommandInput placeholder="Buscar SKU..." />
                                    <CommandList>
                                        <CommandEmpty>SKU no encontrado</CommandEmpty>
                                        <CommandGroup>
                                            <CommandItem onSelect={() => { setSelectedSku(null); setOpenSkuCombo(false); }}>
                                                <Check className={cn('mr-2 h-4 w-4', !selectedSku ? 'opacity-100' : 'opacity-0')} />
                                                Todos
                                            </CommandItem>
                                            {products.map((product) => (
                                                <CommandItem key={product.id} onSelect={() => { setSelectedSku(product.sku); setSelectedProduct(null); setOpenSkuCombo(false); }}>
                                                    <Check className={cn('mr-2 h-4 w-4', selectedSku === product.sku ? 'opacity-100' : 'opacity-0')} />
                                                    {product.sku} <span className="ml-2 text-xs text-muted-foreground">({product.name})</span>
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
                    {selectedProduct ? `Análisis para: ${selectedProduct}` : selectedSku ? `Análisis para SKU: ${selectedSku}` : 'Vista consolidada de métricas'}
                </CardDescription>
            </CardHeader>

            <CardContent className="pt-4">
                <Tabs value={activeMetric} onValueChange={(value) => setActiveMetric(value as MetricType)} className="w-full">
                    <TabsList className="grid w-full grid-cols-4 mb-4">
                        <TabsTrigger value="sales"><TrendingUp className="h-4 w-4 mr-2" /><span className="hidden sm:inline">Ventas</span></TabsTrigger>
                        <TabsTrigger value="forecast"><BarChart3 className="h-4 w-4 mr-2" /><span className="hidden sm:inline">Demanda</span></TabsTrigger>
                        <TabsTrigger value="pricing"><DollarSign className="h-4 w-4 mr-2" /><span className="hidden sm:inline">Precios</span></TabsTrigger>
                        <TabsTrigger value="inventory"><Package className="h-4 w-4 mr-2" /><span className="hidden sm:inline">Inventario</span></TabsTrigger>
                    </TabsList>

                    <div className="p-4 bg-gradient-to-b from-background/50 to-background border border-primary/10 rounded-xl shadow-inner">
                        {renderChart()}
                    </div>
                </Tabs>
            </CardContent>
        </Card>
    );
}
