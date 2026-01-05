import { useState, useEffect } from "react";
import { Users, TrendingUp, Clock, Loader2 } from "lucide-react";
import { visitorPredictionService, VisitorPredictionData } from "@/services/visitorPredictionService";
import { useAuth } from "@/context/AuthContext";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";

const VisitorHeaderWidget = () => {
    const { user } = useAuth();
    const [prediction, setPrediction] = useState<VisitorPredictionData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchPrediction = async () => {
            try {
                setLoading(true);
                const data = await visitorPredictionService.getPrediction(user?.uid);
                setPrediction(data);
            } catch (err) {
                console.error('Error fetching visitor prediction:', err);
                // Set fallback data
                setPrediction({
                    expectedVisitors: 45,
                    trend: 'stable',
                    peakHour: '13:00',
                    confidence: 50,
                    factors: ['Día normal']
                });
            } finally {
                setLoading(false);
            }
        };

        fetchPrediction();
        const interval = setInterval(fetchPrediction, 5 * 60 * 1000);
        return () => clearInterval(interval);
    }, [user?.uid]);

    const getTrendInfo = (trend: string) => {
        switch (trend) {
            case "up":
                return { color: "text-green-600", label: "↑", text: "Creciente" };
            case "down":
                return { color: "text-red-600", label: "↓", text: "Decreciente" };
            default:
                return { color: "text-gray-600", label: "→", text: "Estable" };
        }
    };

    if (loading && !prediction) {
        return (
            <div className="flex items-center gap-1 px-2 py-1 rounded-md bg-purple-50 animate-pulse">
                <Loader2 className="w-4 h-4 animate-spin text-purple-500" />
            </div>
        );
    }

    if (!prediction) return null;

    const trendInfo = getTrendInfo(prediction.trend);

    return (
        <Popover>
            <PopoverTrigger asChild>
                <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-50 to-fuchsia-50 border border-purple-100/50 hover:border-purple-200 transition-all group">
                    <Users className="w-4 h-4 text-purple-600" />
                    <span className="text-sm font-medium text-purple-900">{prediction.expectedVisitors}</span>
                    <span className={`text-xs ${trendInfo.color}`}>{trendInfo.label}</span>
                </button>
            </PopoverTrigger>
            <PopoverContent className="w-72 p-4" align="end">
                <div className="space-y-3">
                    {/* Header */}
                    <div className="flex items-center gap-2">
                        <Users className="w-5 h-5 text-purple-600" />
                        <span className="font-medium text-foreground">Predicción de Visitantes</span>
                    </div>

                    {/* Main Stat */}
                    <div className="flex items-center justify-between">
                        <div>
                            <span className="text-3xl font-bold text-foreground">{prediction.expectedVisitors}</span>
                            <p className="text-sm text-muted-foreground">Esperados hoy</p>
                        </div>
                        <div className={`flex items-center gap-1 ${trendInfo.color}`}>
                            <TrendingUp className={`w-4 h-4 ${prediction.trend === 'down' ? 'rotate-180' : ''}`} />
                            <span className="text-sm font-medium">{trendInfo.text}</span>
                        </div>
                    </div>

                    {/* Details */}
                    <div className="flex gap-4 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-purple-500" />
                            <span>Pico: {prediction.peakHour}</span>
                        </div>
                        <div className="flex items-center gap-1">
                            <TrendingUp className="w-3 h-3 text-green-500" />
                            <span>Confianza: {prediction.confidence}%</span>
                        </div>
                    </div>

                    {/* Factors */}
                    <div className="flex flex-wrap gap-1">
                        {prediction.factors.map((factor, index) => (
                            <Badge key={index} variant="outline" className="text-xs">
                                {factor}
                            </Badge>
                        ))}
                    </div>

                    {/* AI Tip */}
                    <div className="bg-purple-50 rounded-md p-2 border border-purple-100">
                        <p className="text-xs text-purple-800">
                            💡 {prediction.expectedVisitors > 50 ? "Preparar personal adicional" : "Personal normal suficiente"}
                        </p>
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    );
};

export default VisitorHeaderWidget;
