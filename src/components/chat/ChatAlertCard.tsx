import React from 'react';
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, TrendingDown, Gavel, Users, Brain, Leaf, ArrowRight, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type AlertType = 'expiry' | 'donation' | 'production' | 'legal' | 'staff' | 'learning';

export interface AlertData {
    type: AlertType;
    title: string;
    what: string;
    why: string; // The "Impact"
    impactValue?: string; // Optional quantified impact (e.g., "58 €")
    impactLabel?: string; // e.g., "Pérdida estimada"
    recommendation: {
        label: string;
        action: string;
    };
    alternatives?: {
        label: string;
        action: string;
    }[];
}

interface ChatAlertCardProps {
    data: AlertData;
    onAction?: (action: string) => void;
}

export function ChatAlertCard({ data, onAction }: ChatAlertCardProps) {
    const getTypeConfig = (type: AlertType) => {
        switch (type) {
            case 'expiry':
                return { icon: AlertTriangle, color: "text-red-600", bg: "bg-red-50", border: "border-red-200", badge: "Caducidad Crítica" };
            case 'donation':
                return { icon: Leaf, color: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-200", badge: "Opción Óptima" };
            case 'production':
                return { icon: TrendingDown, color: "text-blue-600", bg: "bg-blue-50", border: "border-blue-200", badge: "Ajuste Producción" };
            case 'legal':
                return { icon: Gavel, color: "text-purple-600", bg: "bg-purple-50", border: "border-purple-200", badge: "Riesgo Legal" };
            case 'staff':
                return { icon: Users, color: "text-orange-600", bg: "bg-orange-50", border: "border-orange-200", badge: "Operativa" };
            case 'learning':
                return { icon: Brain, color: "text-indigo-600", bg: "bg-indigo-50", border: "border-indigo-200", badge: "Patrón IA" };
            default:
                return { icon: AlertTriangle, color: "text-gray-600", bg: "bg-gray-50", border: "border-gray-200", badge: "Alerta" };
        }
    };

    const config = getTypeConfig(data.type);
    const Icon = config.icon;

    return (
        <Card className={cn("w-full shadow-sm hover:shadow-md transition-all duration-200 border overflow-hidden", config.border)}>
            <div className={cn("px-4 py-2 border-b flex justify-between items-center", config.bg, config.border)}>
                <div className="flex items-center gap-2">
                    <Icon className={cn("w-4 h-4", config.color)} />
                    <span className={cn("text-xs font-bold uppercase tracking-wider", config.color)}>Alerta IA</span>
                </div>
                <Badge variant="outline" className="bg-white/50 text-[10px] h-5 border-gray-200 text-gray-600 font-medium">
                    {config.badge}
                </Badge>
            </div>

            <CardContent className="p-4 space-y-3">
                <h3 className="font-semibold text-gray-900 leading-tight">
                    {data.title}
                </h3>

                <div className="space-y-2 text-sm">
                    <div className="bg-gray-50 rounded-lg p-2.5 border border-gray-100">
                        <p className="text-gray-700 font-medium mb-1 text-xs uppercase tracking-wide text-gray-500">Qué pasa</p>
                        <p className="text-gray-800 leading-snug whitespace-pre-wrap">{data.what}</p>
                    </div>

                    <div className="bg-white rounded-lg p-2.5 border border-gray-100 shadow-sm">
                        <p className="text-gray-700 font-medium mb-1 text-xs uppercase tracking-wide text-gray-500">Por qué importa</p>
                        <div className="flex justify-between items-start">
                            <p className="text-gray-600 leading-snug text-xs pr-2 whitespace-pre-wrap">{data.why}</p>
                            {data.impactValue && (
                                <div className="text-right shrink-0">
                                    <span className="block text-lg font-bold text-gray-900 leading-none">{data.impactValue}</span>
                                    {data.impactLabel && <span className="text-[9px] text-gray-400 uppercase">{data.impactLabel}</span>}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </CardContent>

            <CardFooter className="p-3 bg-gray-50/50 border-t border-gray-100 flex flex-col gap-2">
                <Button
                    className={cn("w-full shadow-sm text-sm font-medium", config.bg, config.color, "hover:opacity-90 border-transparent")}
                    variant="outline"
                    onClick={() => onAction?.(data.recommendation.action)}
                >
                    {data.recommendation.label} <ArrowRight className="w-4 h-4 ml-1.5" />
                </Button>

                {data.alternatives && data.alternatives.length > 0 && (
                    <div className="flex gap-2 w-full">
                        {data.alternatives.map((alt, idx) => (
                            <Button
                                key={idx}
                                variant="ghost"
                                size="sm"
                                className="flex-1 h-7 text-xs text-gray-500 hover:text-gray-900 hover:bg-gray-100"
                                onClick={() => onAction?.(alt.action)}
                            >
                                {alt.label}
                            </Button>
                        ))}
                    </div>
                )}
            </CardFooter>
        </Card>
    );
}
