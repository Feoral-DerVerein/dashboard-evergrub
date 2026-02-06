import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, DollarSign, ShoppingCart, Package, AlertCircle, Lightbulb } from "lucide-react";

interface DashboardSummaryData {
    totalSales: number;
    totalTransactions: number;
    averageOrderValue: number;
    salesGrowth: number;
    topSellingProduct: string;
    lowStockAlerts: number;
    wasteReduction: number;
    co2Saved: number;
}

export const ChatDashboardSummaryCard = ({ data }: { data: DashboardSummaryData }) => {
    const isGrowthPositive = data.salesGrowth >= 0;

    // Generate AI suggestions based on metrics
    const generateSuggestions = () => {
        const suggestions = [];

        if (data.salesGrowth > 10) {
            suggestions.push(`Excelente momentum con +${data.salesGrowth.toFixed(1)}% de crecimiento. Considera ampliar stock de "${data.topSellingProduct}" para capitalizar la tendencia.`);
        } else if (data.salesGrowth < 0) {
            suggestions.push(`Ventas en descenso (${data.salesGrowth.toFixed(1)}%). Revisa estrategia de precios y promociones para revertir la tendencia.`);
        }

        if (data.lowStockAlerts > 5) {
            suggestions.push(`Tienes ${data.lowStockAlerts} alertas de stock bajo. Prioriza reposición de productos de alta rotación para evitar pérdida de ventas.`);
        }

        if (data.averageOrderValue < 50) {
            suggestions.push(`AOV de $${data.averageOrderValue.toFixed(2)} es mejorable. Implementa cross-selling o packs promocionales para aumentar ticket promedio.`);
        } else {
            suggestions.push(`Buen AOV de $${data.averageOrderValue.toFixed(2)}. Mantén estrategia de value bundles y sugiere productos complementarios en POS.`);
        }

        return suggestions;
    };

    const aiSuggestions = generateSuggestions();

    return (
        <Card className="w-full max-w-sm border-2 border-blue-100 shadow-md bg-gradient-to-br from-white to-blue-50/30">
            <div className="h-1.5 w-full bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500" />
            <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-base text-gray-800">Resumen del Negocio</CardTitle>
                    <Badge variant="outline" className={`${isGrowthPositive ? 'bg-green-100 text-green-800 border-green-200' : 'bg-red-100 text-red-800 border-red-200'}`}>
                        {isGrowthPositive ? <TrendingUp className="h-3 w-3 mr-1 inline" /> : <TrendingDown className="h-3 w-3 mr-1 inline" />}
                        {Math.abs(data.salesGrowth).toFixed(1)}%
                    </Badge>
                </div>
            </CardHeader>
            <CardContent className="space-y-3">
                {/* Main KPIs Grid */}
                <div className="grid grid-cols-2 gap-3">
                    {/* Total Sales */}
                    <div className="bg-blue-50/50 p-3 rounded-xl border border-blue-100">
                        <div className="flex items-center gap-2 mb-1">
                            <DollarSign className="h-4 w-4 text-blue-600" />
                            <span className="text-xs text-gray-600 font-medium">Ventas Totales</span>
                        </div>
                        <p className="text-xl font-bold text-blue-600">${data.totalSales.toLocaleString('es-ES')}</p>
                    </div>

                    {/* Transactions */}
                    <div className="bg-indigo-50/50 p-3 rounded-xl border border-indigo-100">
                        <div className="flex items-center gap-2 mb-1">
                            <ShoppingCart className="h-4 w-4 text-indigo-600" />
                            <span className="text-xs text-gray-600 font-medium">Transacciones</span>
                        </div>
                        <p className="text-xl font-bold text-indigo-600">{data.totalTransactions}</p>
                    </div>

                    {/* AOV */}
                    <div className="bg-purple-50/50 p-3 rounded-xl border border-purple-100">
                        <div className="flex items-center gap-2 mb-1">
                            <Package className="h-4 w-4 text-purple-600" />
                            <span className="text-xs text-gray-600 font-medium">AOV</span>
                        </div>
                        <p className="text-xl font-bold text-purple-600">${data.averageOrderValue.toFixed(2)}</p>
                    </div>

                    {/* Low Stock Alerts */}
                    <div className="bg-orange-50/50 p-3 rounded-xl border border-orange-100">
                        <div className="flex items-center gap-2 mb-1">
                            <AlertCircle className="h-4 w-4 text-orange-600" />
                            <span className="text-xs text-gray-600 font-medium">Alertas</span>
                        </div>
                        <p className="text-xl font-bold text-orange-600">{data.lowStockAlerts}</p>
                    </div>
                </div>

                {/* Additional Info */}
                <div className="space-y-2 bg-white/60 p-3 rounded-xl border border-gray-100">
                    <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-600">Producto Top</span>
                        <span className="font-semibold text-gray-800">{data.topSellingProduct}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-600">Mermas Reducidas</span>
                        <span className="font-semibold text-green-600">{data.wasteReduction}kg</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-600">CO2 Ahorrado</span>
                        <span className="font-semibold text-emerald-600">{data.co2Saved}kg</span>
                    </div>
                </div>
            </CardContent>
            <CardFooter className="bg-blue-50/50 border-t border-blue-100 pt-3 pb-3 flex-col items-start">
                <div className="w-full">
                    <div className="flex items-center gap-2 mb-2">
                        <Lightbulb className="h-4 w-4 text-blue-600" />
                        <h4 className="text-sm font-semibold text-blue-800">Recomendaciones IA</h4>
                    </div>
                    <div className="space-y-2">
                        {aiSuggestions.map((suggestion, idx) => (
                            <div key={idx} className="flex gap-2 text-xs text-gray-700 leading-relaxed">
                                <span className="text-blue-600 font-semibold shrink-0">{idx + 1}.</span>
                                <span>{suggestion}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </CardFooter>
        </Card>
    );
};
