import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, TrendingUp, Activity, Cloud, Lightbulb } from "lucide-react";

interface CriticalProduct {
    name: string;
    reason: string;
    severity: 'high' | 'medium' | 'low';
}

interface RiskEngineData {
    stockoutRisk: number;
    overstockRisk: number;
    volatilityIndex: string | number;
    weatherSensitivity: string | number;
    criticalProducts: CriticalProduct[];
}

export const ChatRiskEngineCard = ({ data }: { data: RiskEngineData }) => {
    if (!data) {
        return (
            <Card className="w-full p-4 border-red-200 bg-red-50 text-red-700">
                <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4" />
                    <span className="text-sm font-medium">Error visualizando datos de riesgo</span>
                </div>
            </Card>
        );
    }

    const { stockoutRisk = 0, overstockRisk = 0, volatilityIndex = 'Low', weatherSensitivity = 'Low', criticalProducts = [] } = data;

    const getRiskColor = (risk: number) => {
        if (risk >= 60) return 'text-red-600';
        if (risk >= 40) return 'text-orange-600';
        return 'text-green-600';
    };

    const getRiskBg = (risk: number) => {
        if (risk >= 60) return 'bg-red-50 border-red-200';
        if (risk >= 40) return 'bg-orange-50 border-orange-200';
        return 'bg-green-50 border-green-200';
    };

    const getSeverityColor = (severity: string) => {
        const sev = severity ? severity.toUpperCase() : 'LOW';
        switch (sev) {
            case 'HIGH': return 'bg-red-100 text-red-800 border-red-200';
            case 'MEDIUM': return 'bg-orange-100 text-orange-800 border-orange-200';
            default: return 'bg-yellow-100 text-yellow-800 border-yellow-200';
        }
    };

    // Generate AI suggestions based on risk levels
    const generateSuggestions = () => {
        const suggestions = [];

        if (stockoutRisk > 60) {
            suggestions.push(`Riesgo ALTO de stockout (${stockoutRisk}%). Programa pedidos urgentes para los ${criticalProducts.length} productos críticos identificados.`);
        } else if (stockoutRisk > 40) {
            suggestions.push(`Riesgo moderado de stockout. Monitorea demanda diaria y prepara órdenes de compra preventivas.`);
        }

        if (overstockRisk > 60) {
            suggestions.push(`Alerta de overstock (${overstockRisk}%). Activa promociones flash o considera redistribución entre locales si aplica.`);
        }

        // Logic adjusted for string inputs (High/Medium/Low or number)
        const isVolatile = typeof volatilityIndex === 'string'
            ? ['High', 'Medium'].includes(volatilityIndex)
            : volatilityIndex > 0.5;

        if (isVolatile) {
            suggestions.push(`Volatilidad altadetectada. Ajusta forecast con datos recientes y reduce cantidades de pedido para mayor agilidad.`);
        } else {
            suggestions.push(`Demanda estable. Mantén niveles de stock actuales y optimiza puntos de reorden basados en lead time.`);
        }

        return suggestions;
    };

    const aiSuggestions = generateSuggestions();

    return (
        <Card className="w-full max-w-sm border-2 border-amber-100 shadow-md bg-gradient-to-br from-white to-amber-50/30 overflow-hidden">
            <div className="h-1.5 w-full bg-gradient-to-r from-amber-500 via-orange-500 to-red-500" />
            <CardHeader className="pb-2 p-3">
                <div className="flex items-center gap-2">
                    <div className="bg-amber-50 p-1.5 rounded-lg">
                        <Activity className="h-4 w-4 text-amber-600" />
                    </div>
                    <CardTitle className="text-base text-gray-800">Motor de Riesgo</CardTitle>
                </div>
            </CardHeader>
            <CardContent className="space-y-4 p-3">
                {/* Risk Gauges */}
                <div className="grid grid-cols-2 gap-3">
                    {/* Stockout Risk */}
                    <div className={`p-3 rounded-xl border ${getRiskBg(stockoutRisk)}`}>
                        <div className="flex items-center gap-2 mb-2">
                            <TrendingUp className="h-4 w-4 text-gray-600" />
                            <span className="text-xs text-gray-600 font-medium">Stockout</span>
                        </div>
                        <p className={`text-2xl font-bold ${getRiskColor(stockoutRisk)}`}>
                            {stockoutRisk}%
                        </p>
                    </div>

                    {/* Overstock Risk */}
                    <div className={`p-3 rounded-xl border ${getRiskBg(overstockRisk)}`}>
                        <div className="flex items-center gap-2 mb-2">
                            <AlertTriangle className="h-4 w-4 text-gray-600" />
                            <span className="text-xs text-gray-600 font-medium">Overstock</span>
                        </div>
                        <p className={`text-2xl font-bold ${getRiskColor(overstockRisk)}`}>
                            {overstockRisk}%
                        </p>
                    </div>
                </div>

                {/* Additional Metrics */}
                <div className="space-y-2 bg-white/60 p-3 rounded-xl border border-gray-100">
                    <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-600">Índice de Volatilidad</span>
                        <span className="font-semibold text-gray-800">
                            {typeof volatilityIndex === 'number' ? volatilityIndex.toFixed(2) : volatilityIndex}
                        </span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                        <div className="flex items-center gap-1.5">
                            <Cloud className="h-3.5 w-3.5 text-gray-500" />
                            <span className="text-gray-600">Sensibilidad Clima</span>
                        </div>
                        <span className="font-semibold text-gray-800">
                            {typeof weatherSensitivity === 'number' ? `${weatherSensitivity.toFixed(1)}%` : weatherSensitivity}
                        </span>
                    </div>
                </div>

                {/* Critical Products */}
                {criticalProducts && criticalProducts.length > 0 && (
                    <div>
                        <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">
                            Productos Críticos
                        </h4>
                        <div className="space-y-2">
                            {criticalProducts.slice(0, 3).map((product, idx) => (
                                <div key={idx} className="flex items-start justify-between p-2 bg-white/60 rounded-lg border border-gray-100">
                                    <div className="flex-1">
                                        <p className="text-sm font-medium text-gray-800 line-clamp-1" title={product.name}>{product.name}</p>
                                        <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{product.reason}</p>
                                    </div>
                                    <Badge variant="outline" className={`text-[10px] px-1.5 ml-1 h-5 ${getSeverityColor(product.severity)}`}>
                                        {product.severity}
                                    </Badge>
                                </div>
                            ))}
                        </div>
                        {criticalProducts.length > 3 && (
                            <p className="text-xs text-gray-500 mt-2 text-center">
                                +{criticalProducts.length - 3} productos más
                            </p>
                        )}
                    </div>
                )}
            </CardContent>
            <CardFooter className="bg-amber-50/50 border-t border-amber-100 pt-3 pb-3 flex-col items-start p-3">
                <div className="w-full">
                    <div className="flex items-center gap-2 mb-2">
                        <Lightbulb className="h-4 w-4 text-amber-600" />
                        <h4 className="text-sm font-semibold text-amber-800">Recomendaciones IA</h4>
                    </div>
                    <div className="space-y-2">
                        {aiSuggestions.map((suggestion, idx) => (
                            <div key={idx} className="flex gap-2 text-xs text-gray-700 leading-relaxed">
                                <span className="text-amber-600 font-semibold shrink-0">{idx + 1}.</span>
                                <span>{suggestion}</span>
                            </div>
                        ))}
                        {aiSuggestions.length === 0 && (
                            <div className="text-xs text-gray-500 italic">Sin sugerencias críticas por el momento.</div>
                        )}
                    </div>
                </div>
            </CardFooter>
        </Card>
    );
};
