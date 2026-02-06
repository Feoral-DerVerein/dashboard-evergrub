import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";
import { predictiveAnalyticsService } from "@/services/predictiveAnalyticsService";
import { Loader2, TrendingUp, TrendingDown, Minus, Package } from "lucide-react";
import {
    Area,
    AreaChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
    CartesianGrid
} from "recharts";

interface ProductPlan {
    product: string;
    forecastNext3Days: number[];
    unit: string;
    trend: 'up' | 'down' | 'stable';
    confidence: number;
    history: number[];
}

const DailyProductionPlan = () => {
    const { user } = useAuth();
    const [plans, setPlans] = useState<ProductPlan[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchPlan = async () => {
            if (user?.uid) {
                try {
                    const data = await predictiveAnalyticsService.getDailyProductionPlan(user.uid);
                    setPlans(data);
                } catch (error) {
                    console.error("Error fetching daily production plan:", error);
                } finally {
                    setLoading(false);
                }
            }
        };

        fetchPlan();
    }, [user?.uid]);

    if (loading) {
        return (
            <Card className="col-span-1">
                <CardHeader>
                    <CardTitle>Plan de Producción Diario</CardTitle>
                    <CardDescription>Cargando previsiones...</CardDescription>
                </CardHeader>
                <CardContent className="flex justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
                </CardContent>
            </Card>
        );
    }

    if (plans.length === 0) {
        return (
            <Card className="col-span-1">
                <CardHeader>
                    <CardTitle>Plan de Producción Diario</CardTitle>
                    <CardDescription>No hay datos suficientes para generar previsiones.</CardDescription>
                </CardHeader>
            </Card>
        )
    }

    return (
        <Card className="col-span-1">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Package className="h-5 w-5 text-blue-600" />
                    Plan de Producción Diario
                </CardTitle>
                <CardDescription>Previsión de demanda para los próximos 3 días (IA)</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                {plans.map((plan, index) => {
                    const chartData = [
                        ...plan.history.map((val, i) => ({ day: `H-${plan.history.length - i}`, value: val, type: 'history' })),
                        ...plan.forecastNext3Days.map((val, i) => ({ day: i === 0 ? 'Mañana' : `+${i + 1}d`, value: val, type: 'forecast' }))
                    ];

                    return (
                        <div key={index} className="border rounded-lg p-4 bg-gray-50/50">
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <h4 className="font-semibold text-gray-800">{plan.product}</h4>
                                    <div className="flex items-center gap-2 mt-1">
                                        <span className="text-2xl font-bold text-blue-600">
                                            {Math.round(plan.forecastNext3Days[0])}
                                        </span>
                                        <span className="text-sm text-gray-500">{plan.unit} para mañana</span>
                                    </div>
                                </div>
                                <div className={`flex items-center px-2 py-1 rounded-full text-xs font-medium ${plan.trend === 'up' ? 'bg-green-100 text-green-700' :
                                    plan.trend === 'down' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'
                                    }`}>
                                    {plan.trend === 'up' && <TrendingUp className="h-3 w-3 mr-1" />}
                                    {plan.trend === 'down' && <TrendingDown className="h-3 w-3 mr-1" />}
                                    {plan.trend === 'stable' && <Minus className="h-3 w-3 mr-1" />}
                                    {plan.trend === 'up' ? 'Creciente' : plan.trend === 'down' ? 'Decreciente' : 'Estable'}
                                </div>
                            </div>

                            <div className="h-[120px] w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={chartData}>
                                        <defs>
                                            <linearGradient id={`colorGradient-${index}`} x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1} />
                                                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                                        <XAxis
                                            dataKey="day"
                                            tick={{ fontSize: 10 }}
                                            axisLine={false}
                                            tickLine={false}
                                            interval="preserveStartEnd"
                                        />
                                        <Tooltip
                                            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                            formatter={(value: any) => [`${Math.round(value)} unidades`, 'Demanda']}
                                        />
                                        <Area
                                            type="monotone"
                                            dataKey="value"
                                            stroke="#3b82f6"
                                            strokeWidth={2}
                                            fillOpacity={1}
                                            fill={`url(#colorGradient-${index})`}
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>

                            <div className="grid grid-cols-3 gap-2 mt-3 text-center text-xs text-gray-500">
                                <div className="bg-white p-2 rounded border">
                                    <div className="font-semibold text-gray-900">{Math.round(plan.forecastNext3Days[0])}</div>
                                    <div>Mañana</div>
                                </div>
                                <div className="bg-white p-2 rounded border">
                                    <div className="font-semibold text-gray-900">{Math.round(plan.forecastNext3Days[1])}</div>
                                    <div>Pasado</div>
                                </div>
                                <div className="bg-white p-2 rounded border">
                                    <div className="font-semibold text-gray-900">{Math.round(plan.forecastNext3Days[2])}</div>
                                    <div>+3 Días</div>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </CardContent>
        </Card>
    );
};

export default DailyProductionPlan;
