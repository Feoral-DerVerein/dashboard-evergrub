import { memo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from '@/components/ui/skeleton';
import { RefreshCw, ArrowUpRight, ArrowDownRight, Sparkles, AlertTriangle } from "lucide-react";

import { HelpTooltip } from '@/components/dashboard/HelpTooltip';

interface ProductLifecycleProps {
    data: {
        risingStars: Array<{ name: string; growth: string; category: string }>;
        decliningProducts: Array<{ name: string; decline: string; action: string }>;
    }
}

const ProductLifecycleCard = memo(({ data }: ProductLifecycleProps) => {
    if (!data) {
        return (
            <Card className="h-full border-primary/20 bg-background/50 backdrop-blur-sm">
                <CardHeader>
                    <Skeleton className="h-6 w-32 mb-2" />
                    <Skeleton className="h-4 w-48" />
                </CardHeader>
                <CardContent>
                    <Skeleton className="h-[200px] w-full" />
                </CardContent>
            </Card>
        );
    }

    // Safety check for arrays
    const stars = data.risingStars || [];
    const declining = data.decliningProducts || [];

    return (
        <Card className="h-full border-l-4 border-l-purple-500 shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base font-medium text-gray-700">
                    <RefreshCw className="h-4 w-4 text-purple-500" />
                    Ciclo de Vida Producto
                    <HelpTooltip kpiName="Análisis de Ciclo de Vida (IA)" />
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">

                {/* Rising Stars */}
                <div>
                    <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1">
                        <Sparkles className="h-3 w-3 text-yellow-500" /> Estrellas en Ascenso
                    </h4>
                    <div className="space-y-2">
                        {stars.length > 0 ? stars.map((prod, idx) => (
                            <div key={idx} className="flex items-center justify-between p-2 bg-gradient-to-r from-green-50 to-transparent rounded-lg border border-green-100/50">
                                <div>
                                    <p className="text-sm font-medium text-gray-800">{prod.name}</p>
                                    <p className="text-[10px] text-gray-400">{prod.category}</p>
                                </div>
                                <div className="flex items-center gap-1 text-green-600 font-bold text-sm">
                                    <ArrowUpRight className="h-3 w-3" />
                                    {prod.growth}
                                </div>
                            </div>
                        )) : (
                            <div className="text-xs text-gray-400 italic">No hay suficientes datos de tendencia positiva.</div>
                        )}
                    </div>
                </div>

                {/* Declining */}
                <div>
                    <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3 text-red-400" /> En Declive
                    </h4>
                    <div className="space-y-2">
                        {declining.length > 0 ? declining.map((prod, idx) => (
                            <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg border border-gray-100">
                                <div>
                                    <p className="text-sm font-medium text-gray-600 line-through decoration-gray-300">{prod.name}</p>
                                    <Badge variant="secondary" className="text-[10px] h-4 px-1 text-gray-500">
                                        {prod.action}
                                    </Badge>
                                </div>
                                <div className="flex items-center gap-1 text-red-500 font-medium text-sm">
                                    <ArrowDownRight className="h-3 w-3" />
                                    {prod.decline}
                                </div>
                            </div>
                        )) : (
                            <div className="text-xs text-gray-400 italic">No se detectaron productos en declive crítico.</div>
                        )}
                    </div>
                </div>

            </CardContent>
        </Card>
    );
});

ProductLifecycleCard.displayName = 'ProductLifecycleCard';

export default ProductLifecycleCard;
export { ProductLifecycleCard };
