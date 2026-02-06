import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, BarChart3, Calendar } from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from "recharts";

interface ForecastDataPoint {
    timestamp: string;
    value: number;
}

interface PeakDay {
    date: string;
    value: number;
}

interface ChatDemandForecastCardProps {
    forecast: ForecastDataPoint[];
    totalDemand: number;
    avgDaily: number;
    peakDay: PeakDay;
}

export const ChatDemandForecastCard = ({
    forecast,
    totalDemand,
    avgDaily,
    peakDay
}: ChatDemandForecastCardProps) => {
    // Format forecast data for chart
    const chartData = forecast.map(point => ({
        date: new Date(point.timestamp).toLocaleDateString('es-ES', { month: 'short', day: 'numeric' }),
        value: Math.round(point.value)
    }));

    const peakDate = new Date(peakDay.date).toLocaleDateString('es-ES', {
        month: 'short',
        day: 'numeric',
        weekday: 'short'
    });

    return (
        <Card className="w-full max-w-sm shadow-lg bg-white overflow-hidden">
            <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                        <div className="bg-indigo-50 p-2 rounded-lg">
                            <BarChart3 className="h-4 w-4 text-indigo-600" />
                        </div>
                        <div>
                            <CardTitle className="text-sm font-semibold text-gray-800">
                                Previsión de Demanda
                            </CardTitle>
                            <p className="text-xs text-gray-500 mt-0.5">Próximos 7 días</p>
                        </div>
                    </div>
                    <Badge variant="outline" className="bg-indigo-50 text-indigo-700 border-indigo-200 border flex items-center gap-1">
                        <TrendingUp className="h-3 w-3" />
                        Agregado
                    </Badge>
                </div>
            </CardHeader>

            <CardContent className="space-y-4">
                {/* Stats Grid */}
                <div className="grid grid-cols-3 gap-2">
                    <div className="bg-blue-50 p-3 rounded-lg text-center">
                        <p className="text-xs text-blue-600 font-medium">Total</p>
                        <p className="text-xl font-bold text-blue-900 mt-1">
                            {Math.round(totalDemand)}
                        </p>
                        <p className="text-[10px] text-blue-600 mt-0.5">unidades</p>
                    </div>
                    <div className="bg-green-50 p-3 rounded-lg text-center">
                        <p className="text-xs text-green-600 font-medium">Promedio</p>
                        <p className="text-xl font-bold text-green-900 mt-1">
                            {Math.round(avgDaily)}
                        </p>
                        <p className="text-[10px] text-green-600 mt-0.5">uds/día</p>
                    </div>
                    <div className="bg-purple-50 p-3 rounded-lg text-center">
                        <p className="text-xs text-purple-600 font-medium">Pico</p>
                        <p className="text-xl font-bold text-purple-900 mt-1">
                            {Math.round(peakDay.value)}
                        </p>
                        <p className="text-[10px] text-purple-600 mt-0.5">{peakDate}</p>
                    </div>
                </div>

                {/* Chart */}
                <div className="h-[140px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData}>
                            <defs>
                                <linearGradient id="demandGradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <XAxis
                                dataKey="date"
                                fontSize={10}
                                tickLine={false}
                                axisLine={false}
                                interval="preserveStartEnd"
                            />
                            <YAxis
                                fontSize={10}
                                tickLine={false}
                                axisLine={false}
                                width={30}
                            />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: 'white',
                                    borderRadius: '8px',
                                    border: '1px solid #e5e7eb',
                                    fontSize: '12px'
                                }}
                                formatter={(value: any) => [`${Math.round(value)} unidades`, 'Demanda']}
                            />
                            <Area
                                type="monotone"
                                dataKey="value"
                                stroke="#6366f1"
                                strokeWidth={2}
                                fillOpacity={1}
                                fill="url(#demandGradient)"
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>

                {/* Footer note */}
                <div className="flex items-center justify-center gap-1.5 text-xs text-gray-500 pt-2 border-t border-gray-100">
                    <Calendar className="h-3 w-3" />
                    <span>Basado en patrones históricos de ventas</span>
                </div>
            </CardContent>
        </Card>
    );
};
