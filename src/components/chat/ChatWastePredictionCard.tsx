import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, TrendingDown, Lightbulb, Heart, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import { WasteRegistrationDialog } from "@/components/compliance/WasteRegistrationDialog";
import { PlanBDonationDialog } from "@/components/chat/PlanBDonationDialog";

interface WasteItem {
    product: string;
    quantity: number;
    value: number;
    cause: string;
}

interface WastePredictionData {
    totalValue: number;
    items: WasteItem[];
    trend: Array<{ week: string; value: number }>;
}

export const ChatWastePredictionCard = ({ data }: { data: WastePredictionData }) => {
    const [isWasteModalOpen, setIsWasteModalOpen] = useState(false);
    const [isDonationModalOpen, setIsDonationModalOpen] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState<{ id: string; name: string } | null>(null);

    const getCauseColor = (cause: string) => {
        if (cause.includes('Caducado')) return 'bg-red-100 text-red-800 border-red-200';
        if (cause.includes('Inminente')) return 'bg-orange-100 text-orange-800 border-orange-200';
        if (cause.includes('Exceso')) return 'bg-yellow-100 text-yellow-800 border-yellow-200';
        return 'bg-gray-100 text-gray-800 border-gray-200';
    };

    // Generate AI suggestions based on the data
    const generateSuggestions = () => {
        const suggestions = [];

        // SAFEGUARD: Handle legacy/malformed data from history
        // If data is array (legacy bug), treat it as items. If data.items is undefined, use empty array.
        const items = Array.isArray(data) ? data : (data.items || []);
        const totalValue = typeof data.totalValue === 'number' ? data.totalValue : 0;

        // Safety check to prevent crash if items is still not an array
        const safeItems = Array.isArray(items) ? items : [];

        const hasExpiring = safeItems.some(item => (item.cause || '').includes('Caducado') || (item.cause || '').includes('Inminente'));
        const hasOverstock = safeItems.some(item => (item.cause || '').includes('Exceso'));

        // Also update the rendering to use safeItems
        data = { ...data, items: safeItems, totalValue }; // Mutate local reference for rendering below (or use safeItems variable)

        if (hasExpiring) {
            suggestions.push("Aplica descuentos del 20-30% en el POS para productos con caducidad inminente en las próximas 48h.");
        }

        if (hasOverstock) {
            suggestions.push("Considera crear ofertas 2x1 o packs promocionales para rotar el exceso de stock detectado por IA.");
        }

        if (data.totalValue > 500) {
            suggestions.push("Prioriza donación a organizaciones autorizadas para productos que no roten en 72h - maximiza deducción fiscal y evita pérdida total.");
        } else {
            suggestions.push("Si los descuentos no funcionan en 2-3 días, contacta ONGs locales para donación y obtén certificado de deducción fiscal.");
        }

        return suggestions;
    };

    const aiSuggestions = generateSuggestions();

    return (
        <>
            <Card className="w-full max-w-sm shadow-md bg-gradient-to-br from-white to-red-50/30">
                <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <div className="bg-red-50 p-1.5 rounded-lg">
                                <AlertTriangle className="h-4 w-4 text-red-600" />
                            </div>
                            <CardTitle className="text-base text-gray-800">Predicción de Mermas (IA)</CardTitle>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    {/* Total Risk Value */}
                    <div className="text-center py-2 bg-red-50/50 rounded-xl border border-red-100">
                        <p className="text-sm text-red-600 font-medium uppercase tracking-wide">Riesgo Total</p>
                        <div className="flex items-center justify-center gap-2 text-3xl font-bold text-red-600 mt-1">
                            <TrendingDown className="h-6 w-6 text-red-500" />
                            ${data.totalValue.toLocaleString('es-ES')}
                        </div>
                        <p className="text-xs text-red-600/80 mt-1">{data.items.length} productos en riesgo</p>
                    </div>

                    {/* Products at Risk */}
                    <div>
                        <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">
                            Productos en Riesgo
                        </h4>
                        <div className="space-y-2 max-h-48 overflow-y-auto">
                            {data.items.slice(0, 5).map((item, idx) => (
                                <div key={idx} className="flex items-start justify-between p-2 bg-white/60 rounded-lg border border-gray-100">
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-gray-800 truncate">
                                            {item.product || "Producto sin nombre"}
                                        </p>
                                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                                            <Badge variant="outline" className={`text-xs ${getCauseColor(item.cause)}`}>
                                                {item.cause}
                                            </Badge>
                                            <span className="text-xs text-gray-500">{item.quantity} uds</span>
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-end gap-2 ml-2">
                                        <span className="text-sm font-semibold text-red-600">
                                            ${(typeof item.value === 'number' ? item.value : 0).toFixed(2)}
                                        </span>
                                        <div className="flex gap-1">
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                className="h-6 w-6 text-green-600 border-green-200 hover:bg-green-50 hover:text-green-700"
                                                title="Donar"
                                                onClick={() => {
                                                    setSelectedProduct({ id: 'unknown', name: item.product || 'Sin nombre' });
                                                    setIsDonationModalOpen(true);
                                                }}
                                            >
                                                <Heart className="h-3 w-3" />
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                className="h-6 w-6 text-gray-500 border-gray-200 hover:bg-red-50 hover:text-red-600 hover:border-red-200"
                                                title="Registrar Merma"
                                                onClick={() => {
                                                    setSelectedProduct({ id: 'unknown', name: item.product || 'Sin nombre' });
                                                    setIsWasteModalOpen(true);
                                                }}
                                            >
                                                <Trash2 className="h-3 w-3" />
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                        {data.items.length > 5 && (
                            <p className="text-xs text-gray-500 mt-2 text-center">
                                +{data.items.length - 5} productos más
                            </p>
                        )}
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

            <WasteRegistrationDialog
                open={isWasteModalOpen}
                onOpenChange={setIsWasteModalOpen}
                initialProduct={selectedProduct}
            />
            <PlanBDonationDialog
                open={isDonationModalOpen}
                onOpenChange={setIsDonationModalOpen}
                productName={selectedProduct?.name}
            />
        </>
    );
};
