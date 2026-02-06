import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, ArrowUpRight, ArrowDownRight, Sparkles, AlertTriangle } from "lucide-react";

interface ChatProductLifecycleCardProps {
    data: {
        risingStars: Array<{ name: string; growth: string; category: string }>;
        decliningProducts: Array<{ name: string; decline: string; action: string }>;
    }
}

export const ChatProductLifecycleCard = ({ data }: ChatProductLifecycleCardProps) => {
    // Safety check for arrays
    const stars = data?.risingStars || [];
    const declining = data?.decliningProducts || [];

    return (
        <Card className="w-full max-w-sm shadow-md bg-white overflow-hidden border-l-4 border-l-purple-500">
            <CardHeader className="pb-3 pt-4 px-4">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                    <RefreshCw className="h-4 w-4 text-purple-500" />
                    Ciclo de Vida Producto
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 px-4 pb-4">

                {/* Rising Stars */}
                <div>
                    <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1">
                        <Sparkles className="h-3 w-3 text-yellow-500" /> Estrellas en Ascenso
                    </h4>
                    <div className="space-y-2">
                        {stars.length > 0 ? stars.slice(0, 3).map((prod, idx) => (
                            <div key={idx} className="flex items-center justify-between p-2 bg-gradient-to-r from-green-50 to-transparent rounded-lg border border-green-100/50">
                                <div>
                                    <p className="text-xs font-medium text-gray-800 truncate max-w-[140px]">{prod.name}</p>
                                    <p className="text-[9px] text-gray-400">{prod.category}</p>
                                </div>
                                <div className="flex items-center gap-1 text-green-600 font-bold text-xs">
                                    <ArrowUpRight className="h-3 w-3" />
                                    {prod.growth}
                                </div>
                            </div>
                        )) : (
                            <div className="text-xs text-gray-400 italic">Sin datos suficientes.</div>
                        )}
                    </div>
                </div>

                {/* Declining */}
                <div>
                    <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3 text-red-400" /> En Declive
                    </h4>
                    <div className="space-y-2">
                        {declining.length > 0 ? declining.slice(0, 3).map((prod, idx) => (
                            <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg border border-gray-100">
                                <div>
                                    <p className="text-xs font-medium text-gray-600 line-through decoration-gray-300 truncate max-w-[140px]">{prod.name}</p>
                                    <Badge variant="secondary" className="text-[9px] h-4 px-1 text-gray-500">
                                        {prod.action}
                                    </Badge>
                                </div>
                                <div className="flex items-center gap-1 text-red-500 font-medium text-xs">
                                    <ArrowDownRight className="h-3 w-3" />
                                    {prod.decline}
                                </div>
                            </div>
                        )) : (
                            <div className="text-xs text-gray-400 italic">No se detectaron productos críticos.</div>
                        )}
                    </div>
                </div>

            </CardContent>
        </Card>
    );
};
