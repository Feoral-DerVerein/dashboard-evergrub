import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { TrendingUp, Brain, Zap } from 'lucide-react';
import { Badge } from "@/components/ui/badge";

interface SalesPredictionCardProps {
    productName: string;
    data: Array<{
        date: string;
        value: number;
        type: 'historical' | 'forecast';
        confidence?: [number, number];
    }>;
}

const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
        // Find main value
        const mainValue = payload.find((p: any) => p.dataKey === 'value')?.value;
        // Find confidence interval [min, max]
        const confidence = payload.find((p: any) => p.dataKey === 'confidence')?.value;

        return (
            <div className="bg-white/95 backdrop-blur-sm border border-slate-200 shadow-lg rounded-lg p-3 text-xs">
                <p className="text-slate-500 mb-2 font-medium border-b border-slate-100 pb-1">
                    {label}
                </p>
                <div className="space-y-1.5">
                    {confidence && Array.isArray(confidence) && (
                        <>
                            <div className="flex items-center justify-between gap-4">
                                <span className="text-emerald-600 font-semibold">Máximo:</span>
                                <span className="text-emerald-600 font-bold">{confidence[1]} uds</span>
                            </div>
                            <div className="flex items-center justify-between gap-4">
                                <span className="text-rose-600 font-semibold">Mínimo:</span>
                                <span className="text-rose-600 font-bold">{confidence[0]} uds</span>
                            </div>
                            <div className="h-px bg-slate-100 my-1"></div>
                        </>
                    )}
                    <div className="flex items-center justify-between gap-4">
                        <span className="text-slate-700 font-medium">Predicción:</span>
                        <span className="text-indigo-600 font-black text-sm">{mainValue} uds</span>
                    </div>
                </div>
            </div>
        );
    }
    return null;
};

export const SalesPredictionCard: React.FC<SalesPredictionCardProps> = ({ productName, data = [] }) => {
    // Safety check
    if (!data || !Array.isArray(data) || data.length === 0) {
        return (
            <Card className="w-full max-w-md border-border/50 bg-white shadow-sm overflow-hidden">
                <CardContent className="p-4 text-center text-sm text-gray-500">
                    No simulation data available.
                </CardContent>
            </Card>
        );
    }

    // Find the split point between historical and forecast for the reference line
    const forecastStartIndex = data.findIndex(d => d.type === 'forecast');
    const forecastStartDate = forecastStartIndex > -1 ? data[forecastStartIndex].date : null;

    // Calculate growth trend for the badge
    const historicalData = data.filter(d => d.type === 'historical');
    const forecastData = data.filter(d => d.type === 'forecast');

    const lastHistory = historicalData[historicalData.length - 1]?.value || 0;
    const lastForecast = forecastData[forecastData.length - 1]?.value || 0;
    const growth = lastHistory > 0 ? ((lastForecast - lastHistory) / lastHistory) * 100 : 0;

    return (
        <Card className="w-full max-w-md border-border/50 bg-white shadow-sm overflow-hidden">
            <CardHeader className="pb-2 bg-white border-b border-border/20">
                <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-indigo-950 text-base">
                        <Brain className="h-4 w-4 text-indigo-600" />
                        Predicción de Ventas: <span className="font-bold">{productName}</span>
                    </CardTitle>
                </div>
                <CardDescription className="flex items-center justify-between text-xs mt-1">
                    <span className="text-slate-500">Próximos 7 días</span>
                    <span className={`font-medium ${growth >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {growth >= 0 ? '+' : ''}{growth.toFixed(1)}% tendencia
                    </span>
                </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
                <div className="h-[220px] w-full mt-2 pr-2">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                            <defs>
                                <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis
                                dataKey="date"
                                tick={{ fontSize: 10, fill: '#94a3b8' }}
                                axisLine={false}
                                tickLine={false}
                                tickFormatter={(str) => str}
                                interval="preserveStartEnd"
                                minTickGap={20}
                            />
                            <YAxis
                                tick={{ fontSize: 10, fill: '#94a3b8' }}
                                axisLine={false}
                                tickLine={false}
                            />
                            <Tooltip content={<CustomTooltip />} />
                            {forecastStartDate && (
                                <ReferenceLine
                                    x={forecastStartDate}
                                    stroke="#94a3b8"
                                    strokeDasharray="3 3"
                                    label={({ viewBox }) => {
                                        const { x, y } = viewBox;
                                        return (
                                            <g>
                                                <rect x={x - 30} y={y} width="60" height="18" fill="white" />
                                                <text x={x} y={y} dy={12} textAnchor="middle" fill="#94a3b8" fontSize="10">
                                                    Predicción
                                                </text>
                                            </g>
                                        );
                                    }}
                                />
                            )}
                            <Area
                                type="monotone"
                                dataKey="confidence"
                                stroke="none"
                                fill="#e0e7ff"
                                fillOpacity={0.4}
                                name="Confidence Interval"
                            />
                            <Area
                                type="monotone"
                                dataKey="value"
                                stroke="#6366f1"
                                strokeWidth={2}
                                fillOpacity={1}
                                fill="url(#colorSales)"
                                connectNulls
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
                <div className="px-4 pb-3 pt-1">
                    <div className="flex gap-4 justify-center text-[10px] text-slate-500">
                        <div className="flex items-center gap-1.5">
                            <div className="w-2 h-2 rounded-full bg-indigo-500"></div>
                            <span>Histórico</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <div className="w-2 h-2 rounded-full bg-indigo-300"></div>
                            <span>Predicción (Confidence 92%)</span>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};
