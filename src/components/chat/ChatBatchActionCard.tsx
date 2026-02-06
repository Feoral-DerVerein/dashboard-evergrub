import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, ArrowRight, Package, Clock, Leaf } from "lucide-react";

interface BatchItem {
    name: string;
    quantity: string;
    reason: string;
}

interface BatchActionData {
    section: string;
    items: BatchItem[];
    recommendedAction: string;
    destination: string;
    distance?: string;
}

export const ChatBatchActionCard = ({ data, onConfirm }: { data: BatchActionData, onConfirm?: () => void }) => {
    return (
        <Card className="w-full max-w-sm border-l-4 border-l-amber-400 shadow-md">
            <CardHeader className="pb-3 bg-amber-50/50">
                <div className="flex items-start gap-3">
                    <div className="bg-amber-100 p-2 rounded-lg">
                        <AlertTriangle className="h-5 w-5 text-amber-600" />
                    </div>
                    <div>
                        <CardTitle className="text-base text-amber-900">Alerta de Excedentes</CardTitle>
                        <p className="text-sm text-amber-700 font-medium mt-0.5">SECCIÓN {data.section.toUpperCase()}</p>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
                <div className="space-y-3">
                    <p className="text-xs text-gray-500 font-medium uppercase">Detectado riesgo alto en {data.items.length} referencias:</p>
                    {data.items.map((item, idx) => (
                        <div key={idx} className="flex items-start gap-3 p-2 rounded-lg bg-gray-50 border border-gray-100">
                            {/* Icon based on content (simple heuristic or passed data, hardcoded here for layout) */}
                            <div className="mt-0.5 text-lg">
                                {item.name.toLowerCase().includes('manzana') ? '🍎' :
                                    item.name.toLowerCase().includes('plátano') ? '🍌' :
                                        item.name.toLowerCase().includes('lechuga') ? '🥬' : '📦'}
                            </div>
                            <div>
                                <div className="text-sm font-semibold text-gray-800">
                                    {item.name} <span className="text-gray-500 font-normal">({item.quantity})</span>
                                </div>
                                <div className="text-xs text-amber-600 flex items-center gap-1">
                                    <AlertTriangle className="h-3 w-3" />
                                    {item.reason}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                    <p className="text-xs text-blue-600 font-bold uppercase mb-1">Acción Recomendada</p>
                    <div className="flex justify-between items-center">
                        <span className="text-sm font-medium text-blue-900">{data.recommendedAction}</span>
                        <Badge variant="secondary" className="bg-white text-blue-700 hover:bg-white text-[10px] border border-blue-200 shadow-sm">
                            Inmediata
                        </Badge>
                    </div>
                    <div className="mt-2 text-xs text-blue-700 flex items-center gap-1">
                        <ArrowRight className="h-3 w-3" />
                        Destino: <span className="font-semibold">{data.destination}</span>
                        {data.distance && <span className="opacity-75">({data.distance})</span>}
                    </div>
                </div>
            </CardContent>
            <CardFooter>
                <Button
                    className="w-full bg-amber-500 hover:bg-amber-600 text-white font-medium shadow-amber-200 shadow-md"
                    onClick={onConfirm}
                >
                    Confirmar Lote Completo
                    <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
            </CardFooter>
        </Card>
    );
};
