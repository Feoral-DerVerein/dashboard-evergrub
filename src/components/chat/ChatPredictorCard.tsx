import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CloudRain, TrendingDown, TrendingUp, Sparkles, CloudSun, Sun, CloudLightning } from "lucide-react";

interface Adjustment {
    category: string;
    adjustment: string; // e.g. "-30%"
    trend: 'up' | 'down';
    icon?: string; // e.g. "🥐"
}

interface PredictorData {
    dateLabel: string; // "Mañana (Martes 14)"
    weatherCondition: string; // "Lluvia intensa"
    weatherIcon: 'rain' | 'sun' | 'cloud' | 'storm';
    trafficForecast: string; // "Baja afluencia prevista"
    adjustments: Adjustment[];
    estimatedSavings: number;
}

export const ChatPredictorCard = ({ data }: { data: PredictorData }) => {
    const renderWeatherIcon = () => {
        switch (data.weatherIcon) {
            case 'rain': return <CloudRain className="h-6 w-6 text-blue-500" />;
            case 'sun': return <Sun className="h-6 w-6 text-orange-500" />;
            case 'storm': return <CloudLightning className="h-6 w-6 text-purple-500" />;
            default: return <CloudSun className="h-6 w-6 text-gray-500" />;
        }
    };

    return (
        <Card className="w-full max-w-sm shadow-lg bg-white overflow-hidden">
            <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="bg-indigo-50 p-1.5 rounded-lg">
                            <Sparkles className="h-4 w-4 text-indigo-600" />
                        </div>
                        <CardTitle className="text-base text-gray-800">Previsión de Demanda</CardTitle>
                    </div>
                    <Badge variant="secondary" className="bg-gray-100 text-gray-600 font-normal">
                        {data.dateLabel}
                    </Badge>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                {/* Weather Context */}
                <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                    {renderWeatherIcon()}
                    <div>
                        <div className="text-sm font-semibold text-gray-800">{data.weatherCondition}</div>
                        <div className="text-xs text-gray-500">{data.trafficForecast}</div>
                    </div>
                </div>

                {/* Adjustments */}
                <div>
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Ajuste de Producción sugerido</h4>
                    <div className="space-y-2">
                        {data.adjustments.map((adj, idx) => (
                            <div key={idx} className="flex items-center justify-between p-2 hover:bg-gray-50 rounded-lg transition-colors border-b border-gray-50 last:border-0">
                                <span className="text-sm text-gray-700 flex items-center gap-2">
                                    <span className="text-lg">{adj.icon}</span> {adj.category}
                                </span>
                                <Badge
                                    className={`${adj.trend === 'down'
                                        ? 'bg-red-50 text-red-700 hover:bg-red-100 border-red-100'
                                        : 'bg-green-50 text-green-700 hover:bg-green-100 border-green-100'
                                        } border`}
                                >
                                    {adj.trend === 'down' ? <TrendingDown className="h-3 w-3 mr-1" /> : <TrendingUp className="h-3 w-3 mr-1" />}
                                    {adj.adjustment}
                                </Badge>
                            </div>
                        ))}
                    </div>
                </div>
            </CardContent>
            <CardFooter className="bg-indigo-50/50 border-t border-indigo-50 pt-3 pb-3">
                <div className="w-full flex justify-between items-center">
                    <span className="text-xs text-indigo-700">Evita cocinar de más.</span>
                    <div className="text-sm font-bold text-indigo-700">
                        Ahorro est: <span className="text-lg">{data.estimatedSavings}€</span>
                    </div>
                </div>
            </CardFooter>
        </Card>
    );
};
