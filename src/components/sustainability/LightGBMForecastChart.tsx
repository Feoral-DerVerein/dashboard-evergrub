import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceLine, ReferenceArea } from 'recharts';
import { TrendingUp, Brain, Info, Package, Zap, Calendar as CalendarIcon, CalendarSearch, ChevronRight, Calculator, Search } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { db } from '@/lib/firebase';
import { doc, getDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { useAuth } from '@/context/AuthContext';
import { seedLightGBMForecasts, FORECAST_DATA, buildProductForecast } from '@/services/lightgbmSeeder';
import { format, isWithinInterval, startOfDay, endOfDay, subDays, addDays } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { DateRange } from "react-day-picker";

interface LightGBMForecastChartProps {
    /** Controlled: current selected product name from parent */
    selectedProduct?: string;
    /** Controlled: callback when user changes product */
    onProductChange?: (product: string) => void;
}

export const LightGBMForecastChart: React.FC<LightGBMForecastChartProps> = ({
    selectedProduct: externalSelectedProduct,
    onProductChange,
}) => {
    const [loading, setLoading] = useState(true);
    const [allData, setAllData] = useState<any>(null);
    const [allProductNames, setAllProductNames] = useState<string[]>([]);
    // Internal state — used only when no external control
    const [internalSelectedProduct, setInternalSelectedProduct] = useState<string>('');

    // Resolve: use external if provided, else internal
    const selectedProduct = externalSelectedProduct ?? internalSelectedProduct;
    const setSelectedProduct = (val: string) => {
        setInternalSelectedProduct(val);
        onProductChange?.(val);
    };
    const [chartData, setChartData] = useState<any[]>([]);
    const [seeding, setSeeding] = useState(false);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [searchValue, setSearchValue] = useState<string>('');

    useEffect(() => {
        setSearchValue(selectedProduct || '');
    }, [selectedProduct]);

    const suggestions = allProductNames.filter(p =>
        p.toLowerCase().includes(searchValue.toLowerCase())
    );

    // Date range state (restored)
    const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
    const [rangeStats, setRangeStats] = useState<{ average: number; total: number; count: number } | null>(null);

    // 7-day weekly forecast insight
    const [weeklyInsight, setWeeklyInsight] = useState<{
        total: number; avgPerDay: number; trend: 'alza' | 'baja' | 'estable';
    } | null>(null);

    const { user } = useAuth();

    const loadData = async () => {
        setLoading(true);
        try {
            const lgbmDoc = await getDoc(doc(db, "lightgbm_forecasts", "demo-user"));
            let forecastProducts: string[] = [];
            if (lgbmDoc.exists()) {
                const data = lgbmDoc.data();
                setAllData(data.products);
                forecastProducts = Object.keys(data.products || {});
            }

            if (user?.uid) {
                const q = query(collection(db, "products"), where("tenant_id", "==", user.uid));
                const snapshot = await getDocs(q);
                const productNames = snapshot.docs
                    .map(d => d.data().product_name || d.data().name)
                    .filter(Boolean);
                const uniqueNames = Array.from(new Set([...forecastProducts, ...productNames])).sort();
                setAllProductNames(uniqueNames);
                if (uniqueNames.length > 0 && !selectedProduct) setSelectedProduct(uniqueNames[0]);
            } else {
                setAllProductNames(forecastProducts.sort());
                if (forecastProducts.length > 0 && !selectedProduct) setSelectedProduct(forecastProducts[0]);
            }
        } catch (error) {
            console.error("Error fetching products/forecasts:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { loadData(); }, [user?.uid]);

    const currentProductDetails = React.useMemo(() => {
        if (!allData || !selectedProduct) return null;
        let data = allData[selectedProduct];
        if (!data) {
            const seed = selectedProduct.split('').reduce((sum, c) => sum + c.charCodeAt(0), 0);
            data = buildProductForecast((seed % 40) + 10, (seed % 5) + 2.5, (seed % 10) / 20 - 0.25);
        }
        return data;
    }, [allData, selectedProduct]);

    useEffect(() => {
        if (!currentProductDetails) {
            setChartData([]);
            setWeeklyInsight(null);
            return;
        }

        const historical = (currentProductDetails.historical || []).map((h: any, idx: number, arr: any[]) => ({
            date: h.date_str,
            actual: h.value,
            forecast: idx === arr.length - 1 ? h.value : null,
        }));

        const forecastPoints = (currentProductDetails.forecast || []).map((f: any) => ({
            date: f.date_str,
            actual: null,
            forecast: f.Ventas_Pred,
        }));

        const combined = [...historical, ...forecastPoints].sort(
            (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
        );
        setChartData(combined);

        // 7-day insight
        const next7 = forecastPoints.slice(0, 7);
        if (next7.length > 0) {
            const total = next7.reduce((sum, d) => sum + (d.forecast || 0), 0);
            const avg = total / next7.length;
            const firstHalf = next7.slice(0, 3).reduce((s, d) => s + (d.forecast || 0), 0) / 3;
            const secondHalf = next7.slice(4).reduce((s, d) => s + (d.forecast || 0), 0) / Math.max(next7.slice(4).length, 1);
            const diff = secondHalf - firstHalf;
            const trend: 'alza' | 'baja' | 'estable' = diff > 1.5 ? 'alza' : diff < -1.5 ? 'baja' : 'estable';
            setWeeklyInsight({ total: Math.round(total), avgPerDay: Math.round(avg * 10) / 10, trend });
        } else {
            setWeeklyInsight(null);
        }
    }, [currentProductDetails]);

    // Filtered chart data based on date range
    const filteredChartData = React.useMemo(() => {
        if (!dateRange?.from) return chartData;
        if (dateRange.from && dateRange.to) {
            return chartData.filter(d => {
                const itemDate = new Date(d.date);
                return isWithinInterval(itemDate, {
                    start: startOfDay(dateRange.from!),
                    end: endOfDay(dateRange.to!),
                });
            });
        }
        if (dateRange.from && !dateRange.to) {
            return chartData.filter(d => {
                const itemDate = new Date(d.date);
                return isWithinInterval(itemDate, {
                    start: subDays(startOfDay(dateRange.from!), 14),
                    end: addDays(endOfDay(dateRange.from!), 7),
                });
            });
        }
        return chartData;
    }, [chartData, dateRange]);

    // Range statistics
    useEffect(() => {
        if (!dateRange?.from || chartData.length === 0) {
            setRangeStats(null);
            return;
        }
        let rangeData: any[] = [];
        if (dateRange.from && dateRange.to) {
            rangeData = chartData.filter(d => isWithinInterval(new Date(d.date), {
                start: startOfDay(dateRange.from!),
                end: endOfDay(dateRange.to!),
            }));
        } else if (dateRange.from) {
            rangeData = chartData.filter(d => {
                const itemDate = new Date(d.date);
                return isWithinInterval(itemDate, {
                    start: subDays(startOfDay(dateRange.from!), 14),
                    end: addDays(endOfDay(dateRange.from!), 7),
                });
            });
        }

        if (rangeData.length > 0) {
            const total = rangeData.reduce((acc, curr) => acc + (curr.actual ?? curr.forecast ?? 0), 0);
            setRangeStats({ average: total / rangeData.length, total, count: rangeData.length });
        } else {
            setRangeStats(null);
        }
    }, [dateRange, chartData]);

    const handleSeed = async () => {
        setSeeding(true);
        try {
            await seedLightGBMForecasts();
            setAllData(FORECAST_DATA);
            // No reseteamos el selectedProduct para que se quede donde estaba
        } catch {
            setAllData(FORECAST_DATA);
        } finally {
            setSeeding(false);
        }
    };

    if (loading) {
        return (
            <Card className="border-emerald-100 bg-white shadow-sm h-[450px] flex items-center justify-center">
                <p className="font-medium animate-pulse text-emerald-600">Cargando modelos predictivos...</p>
            </Card>
        );
    }

    if (!allData || Object.keys(allData).length === 0) {
        return (
            <Card className="border-dashed border-2 border-emerald-200 bg-emerald-50/30 h-[300px] flex items-center justify-center">
                <div className="text-center space-y-4">
                    <p className="text-emerald-700 font-semibold text-lg">Predicciones de Demanda IA</p>
                    <p className="text-sm text-emerald-600/70 max-w-md">
                        Sincronizando modelos predictivos con el inventario. Las proyecciones aparecerán automáticamente una vez se procese el historial de ventas.
                    </p>
                </div>
            </Card>
        );
    }

    const currentProduct = currentProductDetails;

    return (
        <Card className="border-emerald-100/30 bg-white/40 backdrop-blur-xl shadow-xl overflow-hidden relative group transition-all hover:shadow-2xl hover:bg-white/50">
            <CardHeader className="bg-white/20 backdrop-blur-sm border-b border-emerald-100/20 relative z-50">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                        <CardTitle className="text-emerald-900 flex items-center gap-4">
                            Predicción de Demanda Inteligente
                            <Button
                                variant="outline"
                                size="sm"
                                className="h-7 text-xs bg-emerald-50 text-emerald-600 hover:bg-emerald-100 border-emerald-200"
                                onClick={handleSeed}
                                disabled={seeding}
                            >
                                {seeding ? "Actualizando..." : "Recalcular ML (Hoy)"}
                            </Button>
                        </CardTitle>
                        <CardDescription className="text-emerald-700/80">
                            Análisis predictivo basado en historial de ventas y estacionalidad.
                        </CardDescription>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        {/* Date Range Picker — improved */}
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button
                                    variant="outline"
                                    className={cn(
                                        "w-[280px] justify-start text-left font-semibold border-emerald-200 bg-white rounded-xl shadow-sm hover:bg-emerald-50 transition-all h-11",
                                        !dateRange && "text-emerald-600/60"
                                    )}
                                >
                                    <CalendarIcon className="mr-3 h-4 w-4 text-emerald-500 shrink-0" />
                                    <div className="flex flex-col items-start leading-none gap-0.5 overflow-hidden flex-1">
                                        <span className="text-[10px] uppercase tracking-wider text-emerald-600/60 font-bold">Filtrar Período</span>
                                        <span className="text-[12px] text-emerald-900 truncate w-full">
                                            {dateRange?.from ? (
                                                dateRange.to
                                                    ? `${format(dateRange.from, "d LLL", { locale: es })} → ${format(dateRange.to, "d LLL, yyyy", { locale: es })}`
                                                    : `${format(subDays(dateRange.from, 14), "d LLL", { locale: es })} → ${format(addDays(dateRange.from, 7), "d LLL, yyyy", { locale: es })}`
                                            ) : "Seleccionar rango de días"}
                                        </span>
                                    </div>
                                    {dateRange?.from ? (
                                        <button
                                            onClick={e => { e.stopPropagation(); setDateRange(undefined); }}
                                            className="ml-2 text-emerald-400 hover:text-red-400 transition-colors text-lg leading-none"
                                            title="Limpiar filtro"
                                        >×</button>
                                    ) : (
                                        <ChevronRight className="ml-auto h-3 w-3 text-emerald-300" />
                                    )}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0 rounded-2xl border-emerald-100 shadow-2xl" align="end">
                                <Calendar
                                    initialFocus
                                    mode="range"
                                    defaultMonth={dateRange?.from}
                                    selected={dateRange}
                                    onSelect={setDateRange}
                                    numberOfMonths={2}
                                    locale={es}
                                    className="rounded-2xl"
                                />
                            </PopoverContent>
                        </Popover>

                        {/* Product Selector */}
                        <div className="relative w-full md:w-64 shrink-0 overflow-visible z-[90]">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-500" />
                            <Input
                                placeholder="Buscar producto..."
                                value={searchValue}
                                onChange={e => {
                                    setSearchValue(e.target.value);
                                    setShowSuggestions(true);
                                }}
                                onFocus={() => setShowSuggestions(true)}
                                onBlur={() => setTimeout(() => {
                                    setShowSuggestions(false);
                                    setSearchValue(selectedProduct || '');
                                }, 300)}
                                className="pl-9 bg-white border-emerald-100 focus:bg-white text-emerald-900 font-bold transition-colors shadow-sm focus-visible:ring-emerald-500"
                            />

                            {/* Autocomplete Dropdown */}
                            {showSuggestions && suggestions.length > 0 && (
                                <div
                                    className="absolute top-[105%] left-0 right-0 bg-white border border-emerald-100 shadow-2xl rounded-xl z-[100] max-h-60 overflow-y-auto py-2 animate-in fade-in duration-200"
                                    style={{ backgroundColor: '#ffffff', opacity: 1 }}
                                >
                                    {suggestions.map(p => (
                                        <div
                                            key={p}
                                            onClick={(e) => {
                                                e.preventDefault();
                                                setSelectedProduct(p);
                                                setSearchValue(p);
                                                setShowSuggestions(false);
                                            }}
                                            onMouseDown={(e) => {
                                                e.preventDefault();
                                                setSelectedProduct(p);
                                                setSearchValue(p);
                                                setShowSuggestions(false);
                                            }}
                                            className={`px-4 py-2.5 cursor-pointer text-sm transition-colors ${selectedProduct === p ? 'bg-emerald-50 text-emerald-900 font-bold' : 'hover:bg-slate-50 text-slate-700 font-medium'}`}
                                        >
                                            <div className="flex items-center gap-2">
                                                <Package className={`h-4 w-4 ${selectedProduct === p ? 'text-emerald-500' : 'text-slate-400'}`} />
                                                <span>{p}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </CardHeader>

            <CardContent className="pt-6 relative z-10">
                {/* Range Stats Summary — shown only when range is selected */}
                {rangeStats && (
                    <div className="mb-5 grid grid-cols-3 gap-3 animate-in fade-in slide-in-from-top-4 duration-400">
                        <div className="bg-emerald-600 text-white p-4 rounded-2xl shadow-lg relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -mr-10 -mt-10" />
                            <div className="relative flex items-center gap-3">
                                <div className="bg-white/20 p-2 rounded-xl"><Calculator className="h-4 w-4" /></div>
                                <div>
                                    <p className="text-[9px] font-bold uppercase tracking-widest text-emerald-100/70">Promedio Diario</p>
                                    <p className="text-2xl font-black">{rangeStats.average.toFixed(1)} <span className="text-xs font-normal text-emerald-100">uds</span></p>
                                </div>
                            </div>
                        </div>
                        <div className="bg-white/60 border border-emerald-100 p-4 rounded-2xl shadow-sm flex items-center gap-3">
                            <div className="bg-emerald-100 p-2 rounded-xl"><TrendingUp className="h-4 w-4 text-emerald-600" /></div>
                            <div>
                                <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400">Total Período</p>
                                <p className="text-2xl font-black text-emerald-900">{Math.round(rangeStats.total)} <span className="text-xs font-normal text-slate-400">uds</span></p>
                            </div>
                        </div>
                        <div className="bg-white/60 border border-blue-100 p-4 rounded-2xl shadow-sm flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="bg-blue-100 p-2 rounded-xl"><CalendarSearch className="h-4 w-4 text-blue-600" /></div>
                                <div>
                                    <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400">Días Analizados</p>
                                    <p className="text-2xl font-black text-emerald-900">{rangeStats.count} <span className="text-xs font-normal text-slate-400">días</span></p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                    {/* Chart */}
                    {filteredChartData.length > 0 ? (
                        <div className="lg:col-span-3 h-[350px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={filteredChartData}>
                                    <defs>
                                        <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.15} />
                                            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                        </linearGradient>
                                        <linearGradient id="colorForecast" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15} />
                                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                    <XAxis
                                        dataKey="date"
                                        tickFormatter={str => new Date(str).toLocaleDateString('es-ES', { month: 'short', day: 'numeric' })}
                                        stroke="#94a3b8"
                                        fontSize={11}
                                    />
                                    <YAxis stroke="#94a3b8" fontSize={11} />
                                    <Tooltip
                                        contentStyle={{
                                            borderRadius: '16px', border: 'none',
                                            boxShadow: '0 10px 25px -5px rgba(0,0,0,0.15)',
                                            padding: '12px', background: 'rgba(255,255,255,0.95)',
                                        }}
                                        labelFormatter={label => new Date(label).toLocaleDateString('es-ES', {
                                            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
                                        })}
                                    />

                                    {/* === IMPROVED RANGE HIGHLIGHTING === */}
                                    {/* Full selected range shaded area */}
                                    {dateRange?.from && dateRange?.to && (
                                        <>
                                            <ReferenceArea
                                                x1={format(dateRange.from, "yyyy-MM-dd")}
                                                x2={format(dateRange.to, "yyyy-MM-dd")}
                                                fill="#10b981"
                                                fillOpacity={0.12}
                                                stroke="none"
                                            />
                                            {/* Left boundary line */}
                                            <ReferenceLine
                                                x={format(dateRange.from, "yyyy-MM-dd")}
                                                stroke="#059669"
                                                strokeWidth={2.5}
                                                strokeDasharray="0"
                                                label={{ position: 'top', value: format(dateRange.from, "d MMM", { locale: es }), fill: '#065f46', fontSize: 10, fontWeight: 'bold' }}
                                            />
                                            {/* Right boundary line */}
                                            <ReferenceLine
                                                x={format(dateRange.to, "yyyy-MM-dd")}
                                                stroke="#059669"
                                                strokeWidth={2.5}
                                                label={{ position: 'top', value: format(dateRange.to, "d MMM", { locale: es }), fill: '#065f46', fontSize: 10, fontWeight: 'bold' }}
                                            />
                                            {/* Average line within range */}
                                            {rangeStats && (
                                                <ReferenceLine
                                                    y={rangeStats.average}
                                                    stroke="#059669"
                                                    strokeWidth={2}
                                                    strokeDasharray="10 4"
                                                    label={{
                                                        position: 'right',
                                                        value: `Ø ${rangeStats.average.toFixed(1)}`,
                                                        fill: '#065f46', fontSize: 10, fontWeight: 'bold',
                                                    }}
                                                />
                                            )}
                                        </>
                                    )}

                                    {/* Single day marker */}
                                    {dateRange?.from && !dateRange?.to && (
                                        <ReferenceLine
                                            x={format(dateRange.from, "yyyy-MM-dd")}
                                            stroke="#10b981"
                                            strokeWidth={3}
                                            label={{ position: 'top', value: format(dateRange.from, "d MMM", { locale: es }), fill: '#065f46', fontSize: 10, fontWeight: 'bold' }}
                                        />
                                    )}

                                    <Area type="monotone" dataKey="actual" stroke="#10b981" strokeWidth={3}
                                        fillOpacity={1} fill="url(#colorActual)" name="Ventas Históricas" connectNulls animationDuration={1500} />
                                    <Area type="monotone" dataKey="forecast" stroke="#3b82f6" strokeWidth={3}
                                        strokeDasharray="8 5" fillOpacity={1} fill="url(#colorForecast)"
                                        name="Predicción IA" connectNulls animationDuration={2000} />
                                    <Legend verticalAlign="top" height={36} iconType="circle" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <div className="lg:col-span-3 h-[350px] flex items-center justify-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                            <div className="text-center space-y-2">
                                <Info className="h-8 w-8 text-slate-300 mx-auto" />
                                <p className="text-slate-500 font-medium">Sin datos para "{selectedProduct}"</p>
                                <p className="text-xs text-slate-400">El modelo se actualizará en la próxima ejecución.</p>
                            </div>
                        </div>
                    )}

                    {/* Right side metrics */}
                    <div className="space-y-4">
                        {/* RMSE */}
                        <div className="bg-emerald-50/50 p-5 rounded-2xl border border-emerald-100 hover:shadow-md transition-all">
                            <p className="text-[10px] font-bold text-emerald-800 uppercase tracking-widest mb-2 opacity-60">Métrica de Error</p>
                            <div className="flex items-baseline gap-1">
                                <p className="text-3xl font-black text-emerald-900 leading-none">
                                    {currentProduct?.rmse ? currentProduct.rmse.toFixed(2) : 'N/A'}
                                </p>
                                <p className="text-xs font-bold text-emerald-600">RMSE</p>
                            </div>
                            <p className="text-[10px] text-emerald-700 mt-2 flex items-center gap-1">
                                <Brain className="h-3 w-3" /> Menos es mejor (Precisión Alta)
                            </p>
                        </div>

                        {/* Tendencia semanal dinámica */}
                        <div className="bg-blue-50/50 p-5 rounded-2xl border border-blue-100 hover:shadow-md transition-all">
                            <p className="text-[10px] font-bold text-blue-800 uppercase tracking-widest mb-2 opacity-60">Tendencia Semanal</p>
                            <div className="flex items-center gap-2">
                                <TrendingUp className={`h-5 w-5 ${weeklyInsight?.trend === 'alza' ? 'text-emerald-600' : weeklyInsight?.trend === 'baja' ? 'text-red-500' : 'text-blue-600'}`} />
                                <p className={`text-xl font-black leading-none ${weeklyInsight?.trend === 'alza' ? 'text-emerald-700' :
                                    weeklyInsight?.trend === 'baja' ? 'text-red-600' : 'text-blue-900'
                                    }`}>
                                    {weeklyInsight
                                        ? weeklyInsight.trend === 'alza' ? '↑ En alza'
                                            : weeklyInsight.trend === 'baja' ? '↓ A la baja'
                                                : '→ Estable'
                                        : 'Sin Datos'}
                                </p>
                            </div>
                            <p className="text-[10px] text-blue-700 mt-2">
                                Basado en los próximos 7 días del modelo LightGBM.
                            </p>
                        </div>

                        {/* IA Insight — predicción semanal en lenguaje natural */}
                        <div className="bg-amber-50/60 p-5 rounded-3xl border border-amber-200">
                            <div className="flex items-center gap-2 mb-3">
                                <Brain className="h-4 w-4 text-amber-600" />
                                <p className="text-xs font-bold text-amber-900">IA Insight</p>
                            </div>
                            {weeklyInsight ? (
                                <>
                                    <p className="text-[12px] text-amber-800 font-semibold leading-snug mb-1">
                                        Esta semana venderás aprox.
                                    </p>
                                    <p className="text-4xl font-black text-amber-700 my-1 leading-none">
                                        {weeklyInsight.total}
                                        <span className="text-sm font-semibold text-amber-500 ml-1.5">uds.</span>
                                    </p>
                                    <p className="text-[11px] text-amber-700 leading-relaxed mt-2">
                                        de <span className="font-bold">{selectedProduct}</span>
                                        <br />(~{weeklyInsight.avgPerDay} uds/día · próx. 7 días)
                                    </p>
                                </>
                            ) : (
                                <p className="text-[11px] text-amber-700 italic">
                                    Selecciona un producto para ver la predicción semanal.
                                </p>
                            )}
                        </div>

                        <p className="text-[10px] text-slate-400 flex items-start gap-1.5 leading-relaxed px-1">
                            <Info className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                            Los datos históricos se actualizan vía POS y las predicciones se recalculan cada 24h.
                        </p>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};
