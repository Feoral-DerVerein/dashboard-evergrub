import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, AlertTriangle, Briefcase, CheckCircle2, ChevronDown, ChevronUp } from "lucide-react";

interface OperationalInsightsProps {
    data: {
        staffing: {
            morning: { count: number; role: string };
            afternoon: { count: number; role: string };
            recommendation: string;
        } | null;
        stockAlerts: Array<{ product: string; status: string; daysLeft: number }>;
    }
}

export const OperationalInsightsCard = ({ data }: OperationalInsightsProps) => {
    const [isExpanded, setIsExpanded] = useState(false);

    if (!data.staffing) return null;

    const visibleAlerts = isExpanded ? data.stockAlerts : data.stockAlerts.slice(0, 3);
    const hiddenCount = data.stockAlerts.length - 3;

    return (
        <Card className="h-full border-l-4 border-l-amber-500 shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base font-medium text-gray-700">
                    <Briefcase className="h-4 w-4 text-amber-500" />
                    Insights Operativos
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">

                {/* Staffing Plan */}
                <div>
                    <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1">
                        <Users className="h-3 w-3" /> Planificación Staff (Mañana)
                    </h4>
                    <div className="grid grid-cols-2 gap-2">
                        <div className="p-2 bg-amber-50 rounded-lg border border-amber-100 flex flex-col items-center">
                            <span className="text-xs text-amber-600 font-medium">Turno Mañana</span>
                            <span className="text-xl font-bold text-amber-800">{data.staffing.morning.count}</span>
                            <span className="text-[10px] text-amber-600/80 text-center">{data.staffing.morning.role}</span>
                        </div>
                        <div className="p-2 bg-blue-50 rounded-lg border border-blue-100 flex flex-col items-center">
                            <span className="text-xs text-blue-600 font-medium">Turno Tarde</span>
                            <span className="text-xl font-bold text-blue-800">{data.staffing.afternoon.count}</span>
                            <span className="text-[10px] text-blue-600/80 text-center">{data.staffing.afternoon.role}</span>
                        </div>
                    </div>
                    <div className="mt-2 text-xs text-gray-600 bg-gray-50 p-2 rounded border border-gray-100 italic">
                        "💡 {data.staffing.recommendation}"
                    </div>
                </div>

                {/* Stockout Risk */}
                <div>
                    <div className="flex items-center justify-between mb-2">
                        <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1">
                            <AlertTriangle className="h-3 w-3" /> Alertas Inventario
                        </h4>
                        {data.stockAlerts.length > 3 && (
                            <button
                                onClick={() => setIsExpanded(!isExpanded)}
                                className="text-[10px] text-blue-600 hover:text-blue-800 flex items-center gap-1 font-medium transition-colors"
                            >
                                {isExpanded ? 'Ver menos' : `Ver todo (${data.stockAlerts.length})`}
                                {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                            </button>
                        )}
                    </div>

                    <div className={`space-y-2 transition-all duration-300 ${isExpanded ? 'max-h-[300px] overflow-y-auto pr-1' : ''}`}>
                        {data.stockAlerts.length > 0 ? (
                            visibleAlerts.map((alert, idx) => (
                                <div key={idx} className="flex items-center justify-between text-sm py-1 border-b border-gray-50 last:border-0 last:pb-0">
                                    <span className="text-gray-700 font-medium truncate max-w-[120px]">{alert.product}</span>
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs text-gray-400">{alert.daysLeft} días rest.</span>
                                        <Badge variant="outline" className={`h-5 px-1.5 text-[10px] ${alert.status === 'critical' ? 'bg-red-50 text-red-600 border-red-200' : 'bg-orange-50 text-orange-600 border-orange-200'
                                            }`}>
                                            {alert.status === 'critical' ? 'Crítico' : 'Bajo'}
                                        </Badge>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="flex items-center gap-2 text-gray-500 text-sm">
                                <CheckCircle2 className="h-4 w-4 text-green-500" />
                                <span>Inventario saludable</span>
                            </div>
                        )}
                    </div>

                    {!isExpanded && hiddenCount > 0 && (
                        <p className="text-[10px] text-gray-400 text-center mt-1 pt-1 border-t border-dashed border-gray-100">
                            + {hiddenCount} productos más
                        </p>
                    )}
                </div>

            </CardContent>
        </Card>
    );
};
