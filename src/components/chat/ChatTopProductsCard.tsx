import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, Package, AlertTriangle } from "lucide-react";

interface TopProduct {
    name: string;
    currentStock: number;
    forecastDemand: number;
    riskLevelCode: string;
    recommendationCode: string;
}

type TopProductsData = TopProduct[];

export const ChatTopProductsCard = ({ data }: { data: TopProductsData }) => {
    const getRiskColor = (riskCode: string) => {
        if (riskCode?.includes('HIGH')) return 'bg-red-100 text-red-800 border-red-200';
        if (riskCode?.includes('MEDIUM')) return 'bg-orange-100 text-orange-800 border-orange-200';
        return 'bg-green-100 text-green-800 border-green-200';
    };

    const getRecommendationIcon = (code: string) => {
        if (code?.includes('INCREASE')) return <TrendingUp className="h-3 w-3" />;
        if (code?.includes('REDUCE')) return <TrendingDown className="h-3 w-3" />;
        return <Package className="h-3 w-3" />;
    };

    const getRecommendationColor = (code: string) => {
        if (code?.includes('INCREASE')) return 'bg-blue-50 text-blue-700 border-blue-200';
        if (code?.includes('REDUCE')) return 'bg-purple-50 text-purple-700 border-purple-200';
        return 'bg-gray-50 text-gray-700 border-gray-200';
    };

    const getRiskLabel = (code: string) => {
        switch (code?.toLowerCase()) {
            case 'high': return 'Alto Riesgo';
            case 'medium': return 'Riesgo Medio';
            case 'low': return 'Bajo Riesgo';
            case 'overstock': return 'Exceso Stock';
            default: return code;
        }
    };

    const getRecommendationLabel = (code: string) => {
        switch (code?.toLowerCase()) {
            case 'restock_urgent': return 'Reabastecer Urgente';
            case 'promote': return 'Promocionar';
            case 'maintain': return 'Mantener';
            case 'increase': return 'Aumentar Stock';
            case 'reduce': return 'Reducir Stock';
            default: return code?.replace(/_/g, ' ');
        }
    };

    return (
        <Card className="w-full max-w-sm border-2 border-emerald-100 shadow-md bg-gradient-to-br from-white to-emerald-50/30">
            <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500" />
            <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                    <div className="bg-emerald-50 p-1.5 rounded-lg">
                        <TrendingUp className="h-4 w-4 text-emerald-600" />
                    </div>
                    <CardTitle className="text-base text-gray-800">Top Productos</CardTitle>
                </div>
            </CardHeader>
            <CardContent className="space-y-3">
                <div className="space-y-2">
                    {data.slice(0, 5).map((product, idx) => (
                        <div key={idx} className="p-3 bg-white/60 rounded-lg border border-gray-100 hover:border-emerald-200 transition-colors">
                            <div className="flex items-start justify-between mb-2">
                                <div className="flex items-center gap-2">
                                    <div className="bg-emerald-100 text-emerald-700 rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold">
                                        {idx + 1}
                                    </div>
                                    <p className="text-sm font-semibold text-gray-800">{product.name}</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2 mb-2">
                                <div className="bg-blue-50/50 p-2 rounded border border-blue-100">
                                    <p className="text-xs text-gray-600">Stock Actual</p>
                                    <p className="text-sm font-bold text-blue-600">{product.currentStock}</p>
                                </div>
                                <div className="bg-purple-50/50 p-2 rounded border border-purple-100">
                                    <p className="text-xs text-gray-600">Demanda Prev.</p>
                                    <p className="text-sm font-bold text-purple-600">{product.forecastDemand}</p>
                                </div>
                            </div>

                            <div className="flex gap-2 flex-wrap">
                                {product.riskLevelCode && (
                                    <Badge variant="outline" className={`text-xs ${getRiskColor(product.riskLevelCode)}`}>
                                        <AlertTriangle className="h-3 w-3 mr-1" />
                                        {getRiskLabel(product.riskLevelCode)}
                                    </Badge>
                                )}
                                {product.recommendationCode && (
                                    <Badge variant="outline" className={`text-xs ${getRecommendationColor(product.recommendationCode)}`}>
                                        {getRecommendationIcon(product.recommendationCode)}
                                        <span className="ml-1">{getRecommendationLabel(product.recommendationCode)}</span>
                                    </Badge>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
};
