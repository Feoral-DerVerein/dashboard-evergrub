import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, Clock, Users, DollarSign, Minus } from "lucide-react";

interface ForecastMetricsProps {
    data: {
        ticketAverage: { value: number; trend: 'up' | 'down' | 'stable'; percent: number };
        visitFrequency: { value: number; unit: string; trend: 'up' | 'down' | 'stable' };
        peakHours: Array<{ hour: string; intensity: number }>;
    }
}

export const ForecastMetricsCard = ({ data }: ForecastMetricsProps) => {

    const getTrendIcon = (trend: string) => {
        if (trend === 'up') return <TrendingUp className="h-4 w-4 text-green-600" />;
        if (trend === 'down') return <TrendingDown className="h-4 w-4 text-red-600" />;
        return <Minus className="h-4 w-4 text-gray-400" />;
    };

    const getTrendColor = (trend: string) => {
        if (trend === 'up') return 'text-green-600 bg-green-50 border-green-200';
        if (trend === 'down') return 'text-red-600 bg-red-50 border-red-200';
        return 'text-gray-600 bg-gray-50 border-gray-200';
    };

    return (
        <Card className="h-full border-l-4 border-l-indigo-500 shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base font-medium text-gray-700">
                    <Users className="h-4 w-4 text-indigo-500" />
                    Comportamiento Cliente
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">

                {/* Metrics Row */}
                <div className="grid grid-cols-2 gap-4">
                    {/* Ticket Average */}
                    <div className="space-y-1">
                        <p className="text-xs text-gray-500 font-medium">Ticket Promedio</p>
                        <div className="flex items-baseline gap-2">
                            <span className="text-2xl font-bold text-gray-800">
                                {new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(data.ticketAverage.value)}
                            </span>
                        </div>
                        <Badge variant="outline" className={`gap-1 ${getTrendColor(data.ticketAverage.trend)}`}>
                            {getTrendIcon(data.ticketAverage.trend)}
                            {data.ticketAverage.percent}% vs mes ant.
                        </Badge>
                    </div>

                    {/* Visit Frequency */}
                    <div className="space-y-1">
                        <p className="text-xs text-gray-500 font-medium">Frecuencia Visita</p>
                        <div className="flex items-baseline gap-1">
                            <span className="text-2xl font-bold text-gray-800">{data.visitFrequency.value}</span>
                            <span className="text-sm text-gray-500">{data.visitFrequency.unit}</span>
                        </div>
                        <div className="flex items-center gap-1 text-xs text-gray-500">
                            <Clock className="h-3 w-3" />
                            <span>Retorno estimado</span>
                        </div>
                    </div>
                </div>

                {/* Peak Hours Heatmap (Mini) */}
                <div>
                    <div className="flex items-center justify-between mb-2">
                        <p className="text-xs text-gray-500 font-medium flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            Horas Pico (Previstas)
                        </p>
                    </div>
                    <div className="flex gap-1 h-12 items-end">
                        {data.peakHours.map((ph, idx) => (
                            <div key={idx} className="flex-1 flex flex-col items-center gap-1 group relative">
                                <div
                                    className="w-full bg-indigo-500 rounded-t-sm transition-all hover:bg-indigo-600"
                                    style={{ height: `${ph.intensity * 100}%`, opacity: Math.max(0.3, ph.intensity) }}
                                />
                                <span className="text-[10px] text-gray-400 font-medium -rotate-45 origin-left translate-y-2">{ph.hour}</span>

                                {/* Tooltip */}
                                <div className="absolute bottom-full mb-1 hidden group-hover:block bg-gray-800 text-white text-xs px-1.5 py-0.5 rounded whitespace-nowrap z-10">
                                    {Math.round(ph.intensity * 100)}% Tráfico
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

            </CardContent>
        </Card>
    );
};
