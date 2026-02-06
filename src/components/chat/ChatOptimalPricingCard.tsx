import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingDown, DollarSign, Timer, AlertTriangle } from "lucide-react";

interface PricingRecommendation {
    productId: string | number;
    productName: string;
    currentPrice: number;
    recommendedPrice: number;
    discountPercentage: number;
    reason: string;
    daysUntilExpiry?: number;
    urgency: 'high' | 'medium' | 'low';
    image?: string;
}

interface ChatOptimalPricingCardProps {
    recommendations: PricingRecommendation[];
    totalProducts: number;
    avgDiscount: number;
    potentialRevenue?: number;
}

export const ChatOptimalPricingCard = ({
    recommendations,
    totalProducts,
    avgDiscount,
    potentialRevenue
}: ChatOptimalPricingCardProps) => {
    const getUrgencyColor = (urgency: string) => {
        switch (urgency) {
            case 'high':
                return 'bg-red-50 text-red-700 border-red-200';
            case 'medium':
                return 'bg-yellow-50 text-yellow-700 border-yellow-200';
            default:
                return 'bg-blue-50 text-blue-700 border-blue-200';
        }
    };

    const getDiscountColor = (discount: number) => {
        if (discount >= 30) return 'text-red-600 font-bold';
        if (discount >= 15) return 'text-orange-600 font-semibold';
        return 'text-green-600 font-medium';
    };

    return (
        <Card className="w-full max-w-md shadow-lg bg-white overflow-hidden">
            <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                        <div className="bg-emerald-50 p-2 rounded-lg">
                            <DollarSign className="h-4 w-4 text-emerald-600" />
                        </div>
                        <div>
                            <CardTitle className="text-sm font-semibold text-gray-800">
                                Precios Óptimos
                            </CardTitle>
                            <p className="text-xs text-gray-500 mt-0.5">Recomendaciones IA</p>
                        </div>
                    </div>
                    <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 border">
                        {totalProducts} productos
                    </Badge>
                </div>
            </CardHeader>

            <CardContent className="space-y-4">
                {/* Summary Metrics */}
                <div className="grid grid-cols-2 gap-2">
                    <div className="bg-gradient-to-br from-emerald-50 to-green-50 p-3 rounded-lg border border-emerald-100">
                        <p className="text-xs text-emerald-600 font-medium">Descuento Promedio</p>
                        <p className="text-2xl font-bold text-emerald-900 mt-1">
                            {Math.round(avgDiscount)}%
                        </p>
                    </div>
                    {potentialRevenue && (
                        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-3 rounded-lg border border-blue-100">
                            <p className="text-xs text-blue-600 font-medium">Potencial</p>
                            <p className="text-2xl font-bold text-blue-900 mt-1">
                                ${Math.round(potentialRevenue)}
                            </p>
                        </div>
                    )}
                </div>

                {/* Product Recommendations List */}
                <div className="space-y-2">
                    {recommendations.map((rec, idx) => (
                        <div
                            key={idx}
                            className="bg-gray-50 rounded-lg p-3 border border-gray-200 hover:border-emerald-300 transition-colors"
                        >
                            <div className="flex items-start justify-between gap-2">
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-1">
                                        <h4 className="text-sm font-semibold text-gray-800 truncate">
                                            {rec.productName}
                                        </h4>
                                        <Badge
                                            variant="outline"
                                            className={`${getUrgencyColor(rec.urgency)} border text-[10px] px-1.5 py-0`}
                                        >
                                            {rec.urgency === 'high' ? 'Urgente' : rec.urgency === 'medium' ? 'Medio' : 'Bajo'}
                                        </Badge>
                                    </div>

                                    <div className="flex items-baseline gap-2 mb-1">
                                        <span className="text-xs text-gray-400 line-through">
                                            ${rec.currentPrice.toFixed(2)}
                                        </span>
                                        <span className="text-lg font-bold text-emerald-600">
                                            ${rec.recommendedPrice.toFixed(2)}
                                        </span>
                                        <span className={`text-sm ${getDiscountColor(rec.discountPercentage)}`}>
                                            -{rec.discountPercentage}%
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-1.5 text-xs text-gray-600">
                                        {rec.daysUntilExpiry !== undefined && (
                                            <>
                                                <Timer className="h-3 w-3" />
                                                <span>{rec.daysUntilExpiry} días</span>
                                                <span className="text-gray-400">•</span>
                                            </>
                                        )}
                                        <span className="italic">{rec.reason}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Footer Note */}
                <div className="flex items-center justify-center gap-1.5 text-xs text-gray-500 pt-2 border-t border-gray-100">
                    <AlertTriangle className="h-3 w-3" />
                    <span>Basado en demanda, stock y expiración</span>
                </div>
            </CardContent>
        </Card>
    );
};
