import React, { useState } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapPin, ChevronRight, Clock, CheckCircle2 } from 'lucide-react';
import { cn } from "@/lib/utils";

interface ProductItem {
    name: string;
    stock: number;
    date: string;
    status: 'expired' | 'warning' | 'ok';
}

interface RouteStep {
    id: number;
    name: string;
    priority: 'high' | 'medium' | 'low';
    items: ProductItem[];
}

interface AuditRouteCardProps {
    data: {
        totalItems: number;
        totalStops: number;
        steps: RouteStep[];
    }
}

export const AuditRouteCard: React.FC<AuditRouteCardProps> = ({ data }) => {
    const [activeStepIndex, setActiveStepIndex] = useState(1); // Start at Carnicería (index 1 based on screenshot)

    const activeStep = data.steps[activeStepIndex];

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'expired': return 'text-rose-600';
            case 'warning': return 'text-amber-600';
            case 'ok': return 'text-emerald-600';
            default: return 'text-slate-600';
        }
    };

    return (
        <Card className="w-full max-w-md shadow-lg border-0 overflow-hidden bg-white rounded-3xl">
            {/* Header */}
            <div className="p-4 flex items-center justify-between border-b border-gray-100">
                <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center">
                        <MapPin className="w-4 h-4 text-emerald-600" />
                    </div>
                    <span className="font-bold text-slate-800">Ruta de Auditoría</span>
                </div>
                <Badge variant="outline" className="rounded-full border-gray-200 text-slate-600 font-normal px-3 py-1 bg-white">
                    {data.totalItems} ítems / {data.totalStops} paradas
                </Badge>
            </div>

            {/* Horizontal Navigation */}
            <div className="overflow-x-auto custom-scrollbar border-b border-gray-100">
                <div className="flex items-center px-4 py-3 gap-2 min-w-max">
                    {data.steps.map((step, index) => {
                        const isActive = index === activeStepIndex;
                        return (
                            <button
                                key={step.id}
                                onClick={() => setActiveStepIndex(index)}
                                className={cn(
                                    "px-4 py-1.5 rounded-full text-sm font-medium transition-all whitespace-nowrap",
                                    isActive
                                        ? "bg-emerald-500 text-white shadow-md shadow-emerald-200"
                                        : "text-slate-400 hover:bg-slate-50 hover:text-slate-600"
                                )}
                            >
                                {index + 1}. {step.name}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Content Area */}
            <CardContent className="p-5">
                {/* Zone Header */}
                <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xl font-black text-slate-900">{activeStep.name}</h3>
                    {activeStep.priority === 'high' && (
                        <div className="bg-rose-100 text-rose-600 text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wide">
                            Prioridad Alta
                        </div>
                    )}
                </div>

                {/* List Items */}
                <div className="space-y-3">
                    {activeStep.items.map((item, idx) => (
                        <div key={idx} className="flex items-start justify-between p-3 rounded-xl border border-slate-100 bg-white shadow-sm">
                            <div className="flex gap-3">
                                <div className="mt-1.5 w-2 h-2 rounded-full bg-slate-200 flex-shrink-0" />
                                <div>
                                    <div className="font-semibold text-slate-800 text-sm mb-1 line-clamp-2">
                                        {item.name}
                                    </div>
                                    <div className="bg-slate-100 text-slate-500 text-xs font-mono py-0.5 px-1.5 rounded inline-block">
                                        Stock: {item.stock}
                                    </div>
                                </div>
                            </div>
                            <div className={cn("flex items-center gap-1.5 text-xs font-bold whitespace-nowrap mt-1", getStatusColor(item.status))}>
                                <Clock className="w-3.5 h-3.5" />
                                {item.date}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Footer Actions */}
                <div className="flex items-center justify-between mt-8 pt-4 border-t border-slate-50">
                    <div className="text-sm text-slate-400 font-medium">
                        {activeStepIndex + 1} de {data.totalStops} zonas
                    </div>

                    <Button
                        onClick={() => {
                            if (activeStepIndex < data.steps.length - 1) {
                                setActiveStepIndex(prev => prev + 1);
                            } else {
                                // Cycle back or finish
                                setActiveStepIndex(0);
                            }
                        }}
                        className="bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg px-4 gap-2 font-semibold shadow-lg shadow-emerald-200 transition-all hover:translate-x-1"
                    >
                        {activeStepIndex === data.steps.length - 1 ? 'Finalizar' : 'Siguiente Zona'}
                        <ChevronRight className="w-4 h-4" />
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
};
