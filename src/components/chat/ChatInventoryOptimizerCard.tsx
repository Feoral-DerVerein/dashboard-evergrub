import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, AlertCircle, CheckCircle, Package } from "lucide-react";

interface InventoryItem {
    sku: string;
    productName: string;
    currentStock: number;
    recommendedStock: number;
    riskLevel: 'high' | 'medium' | 'low';
    suggestedAction?: 'donate' | 'discount' | 'maintain' | 'reorder';
    suggestedOrderQuantity?: number;
    discountPercentage?: number;
}

interface ChatInventoryOptimizerCardProps {
    data: InventoryItem[];
}

export const ChatInventoryOptimizerCard = ({ data }: ChatInventoryOptimizerCardProps) => {

    const getRiskIcon = (risk: string) => {
        if (risk === "high") return <AlertTriangle className="h-3 w-3 text-red-500" />;
        if (risk === "medium") return <AlertCircle className="h-3 w-3 text-orange-500" />;
        return <CheckCircle className="h-3 w-3 text-green-600" />;
    };

    return (
        <Card className="w-full max-w-sm shadow-md bg-white overflow-hidden border-l-4 border-l-blue-500">
            <CardHeader className="pb-3 pt-4 px-4">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                    <Package className="h-4 w-4 text-blue-500" />
                    Optimización de Inventario
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 px-4 pb-4">
                <div className="space-y-2">
                    {data && data.length > 0 ? data.slice(0, 4).map((item, idx) => (
                        <div key={idx} className="flex flex-col gap-1 p-2 bg-gray-50 rounded-lg border border-gray-100">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-gray-700 truncate max-w-[150px]">{item.productName}</span>
                                {getRiskIcon(item.riskLevel)}
                            </div>

                            <div className="flex justify-between items-end">
                                <div className="text-[10px] text-gray-500">
                                    Stock: <b className="text-gray-800">{item.currentStock}</b> / Rec: {item.recommendedStock}
                                </div>

                                {item.suggestedAction === 'donate' && (
                                    <Badge variant="destructive" className="h-4 text-[9px] px-1.5">Donar (Plan B)</Badge>
                                )}
                                {item.suggestedAction === 'discount' && (
                                    <Badge variant="secondary" className="h-4 text-[9px] px-1.5 bg-orange-100 text-orange-700">-{item.discountPercentage}% Dto</Badge>
                                )}
                                {(item.suggestedOrderQuantity || 0) > 0 && (
                                    <Badge variant="outline" className="h-4 text-[9px] px-1.5 border-blue-200 text-blue-700">Pedir {item.suggestedOrderQuantity}</Badge>
                                )}
                            </div>
                        </div>
                    )) : (
                        <p className="text-xs text-gray-400 italic">No hay recomendaciones urgentes.</p>
                    )}
                </div>
            </CardContent>
        </Card>
    );
};
