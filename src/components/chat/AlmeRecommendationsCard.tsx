import React, { useState } from 'react';
import { TrendingDown, TrendingUp, Zap, Heart, RotateCw, Tag, ChevronDown, ChevronUp, DollarSign, Clock, Leaf, BarChart3, ShieldAlert, ArrowRight } from 'lucide-react';

// ── Types ──
export interface AlmeRecommendation {
    id: string;
    priority: 'high' | 'medium' | 'low';
    productName: string;
    action: 'flash_sale' | 'donate' | 'relocate' | 'adjust_price' | 'restock';
    reason: string;
    stock: number;
    sales30d?: number;
    forecastDemand7d: number;
    daysToExpiry: number;
    price: number;
    margin: number;
    impactScore: number; // €
    metrics: {
        wasteReduction: number;      // %
        flashRecovery: number;       // %
        operationalHours: number;    // %
        marginImprovement: number;   // %
    };
}

export interface AlmeRecommendationsData {
    recommendations: AlmeRecommendation[];
    summary: {
        totalImpactScore: number;
        totalProducts: number;
        highPriority: number;
        estimatedWasteSaved: number; // kg
        estimatedRevenue: number;    // €
    };
    generatedAt: string;
}

// ── Helpers ──
const priorityConfig = {
    high: {
        label: 'PRIORIDAD ALTA',
        emoji: '🔴',
        bg: 'bg-white',
        border: 'border-red-100',
        text: 'text-red-700',
        badgeBg: 'bg-red-50',
        badgeText: 'text-red-700',
        glow: 'shadow-sm',
    },
    medium: {
        label: 'PRIORIDAD MEDIA',
        emoji: '🟡',
        bg: 'bg-white',
        border: 'border-amber-100',
        text: 'text-amber-700',
        badgeBg: 'bg-amber-50',
        badgeText: 'text-amber-700',
        glow: 'shadow-sm',
    },
    low: {
        label: 'PRIORIDAD BAJA',
        emoji: '🟢',
        bg: 'bg-white',
        border: 'border-emerald-100',
        text: 'text-emerald-700',
        badgeBg: 'bg-emerald-50',
        badgeText: 'text-emerald-700',
        glow: 'shadow-sm',
    },
};

const actionConfig: Record<string, { icon: React.ElementType; label: string; color: string }> = {
    flash_sale: { icon: Zap, label: 'Activar Venta Flash', color: 'text-amber-600' },
    donate: { icon: Heart, label: 'Donar', color: 'text-pink-600' },
    relocate: { icon: RotateCw, label: 'Reubicar', color: 'text-blue-600' },
    adjust_price: { icon: Tag, label: 'Ajustar Precio', color: 'text-purple-600' },
    restock: { icon: TrendingUp, label: 'Reponer Stock', color: 'text-emerald-600' },
};

function MetricPill({ label, value, icon: Icon, color }: { label: string; value: string; icon: React.ElementType; color: string }) {
    return (
        <div className="flex items-center gap-1.5 bg-white/80 rounded-lg px-2.5 py-1.5 border border-slate-100 shadow-sm">
            <Icon className={`w-3.5 h-3.5 ${color}`} />
            <div className="flex flex-col">
                <span className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold leading-none">{label}</span>
                <span className={`text-xs font-bold ${color} leading-tight`}>{value}</span>
            </div>
        </div>
    );
}



function RecommendationCard({ rec, index }: { rec: AlmeRecommendation; index: number }) {
    const [expanded, setExpanded] = useState(index === 0); // First one expanded by default
    const pConfig = priorityConfig[rec.priority];
    const aConfig = actionConfig[rec.action] || actionConfig.flash_sale;
    const ActionIcon = aConfig.icon;

    const surplus = rec.stock - rec.forecastDemand7d;
    const surplusPercent = rec.forecastDemand7d > 0 ? Math.round((surplus / rec.stock) * 100) : 100;

    return (
        <div
            className={`rounded-xl border ${pConfig.border} ${pConfig.bg} overflow-hidden transition-all duration-300 shadow-sm hover:shadow-md ${pConfig.glow}`}
            style={{ animationDelay: `${index * 100}ms` }}
        >
            {/* Header - Always visible */}
            <button
                onClick={() => setExpanded(!expanded)}
                className="w-full px-4 py-3 flex items-center justify-between cursor-pointer hover:bg-slate-50 transition-colors"
            >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${pConfig.badgeBg} ${pConfig.badgeText} whitespace-nowrap`}>
                        {pConfig.emoji} {pConfig.label}
                    </span>
                    <span className="font-semibold text-sm text-slate-800 truncate">{rec.productName}</span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                    <div className="flex items-center gap-1 bg-white/60 rounded-lg px-2 py-1 border border-slate-100">
                        <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-xs font-bold text-emerald-700">€{rec.impactScore.toLocaleString()}</span>
                    </div>
                    {expanded
                        ? <ChevronUp className="w-4 h-4 text-slate-400" />
                        : <ChevronDown className="w-4 h-4 text-slate-400" />
                    }
                </div>
            </button>

            {/* Expanded content */}
            {expanded && (
                <div className="px-4 pb-4 space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
                    {/* Action + Reason */}
                    <div className="flex items-start gap-2 bg-white/60 rounded-lg p-3 border border-white/80">
                        <div className={`p-1.5 rounded-lg ${pConfig.badgeBg}`}>
                            <ActionIcon className={`w-4 h-4 ${aConfig.color}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-0.5">
                                <span className={`text-xs font-bold ${aConfig.color}`}>{aConfig.label}</span>
                                <ArrowRight className="w-3 h-3 text-slate-300" />
                                <span className="text-xs text-slate-600 font-medium">
                                    {rec.action === 'flash_sale' ? `Descuento ${Math.round((1 - rec.margin) * 100)}%` :
                                        rec.action === 'adjust_price' ? `Nuevo precio sugerido` : 'Acción inmediata'}
                                </span>
                            </div>
                            <p className="text-[11px] text-slate-600 leading-relaxed">{rec.reason}</p>
                        </div>
                    </div>

                    {/* Key Metrics Row */}
                    <div className="grid grid-cols-3 gap-1.5">
                        <MetricPill label="Stock" value={`${rec.stock}u`} icon={BarChart3} color="text-slate-600" />
                        <MetricPill label="Ventas 30d" value={`${rec.sales30d || 0}u`} icon={TrendingUp} color="text-blue-600" />
                        <MetricPill label="Caduca" value={rec.daysToExpiry <= 1 ? 'HOY' : `${rec.daysToExpiry}d`} icon={ShieldAlert} color={rec.daysToExpiry <= 2 ? 'text-red-600' : 'text-amber-600'} />
                    </div>



                    {/* Impact Score */}
                    <div className="flex items-center justify-between bg-gradient-to-r from-emerald-50 to-blue-50 rounded-lg px-3 py-2 border border-emerald-100">
                        <div className="flex items-center gap-2">
                            <Zap className="w-4 h-4 text-emerald-600 fill-emerald-600" />
                            <span className="text-xs font-bold text-slate-700">Impact Score</span>
                        </div>
                        <span className="text-base font-extrabold text-emerald-700">€{rec.impactScore.toLocaleString()}</span>
                    </div>
                </div>
            )}
        </div>
    );
}

// ── Main Component ──
export function AlmeRecommendationsCard({ data }: { data: AlmeRecommendationsData }) {
    const { recommendations, summary, generatedAt } = data;

    if (!recommendations || recommendations.length === 0) {
        return (
            <div className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white p-6 text-center">
                <p className="text-slate-500">No hay recomendaciones activas. ¡Todo bajo control! ✅</p>
            </div>
        );
    }

    return (
        <div className="w-full max-w-2xl animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Header */}
            <div className="rounded-t-2xl bg-white border-b border-slate-100 px-5 py-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className="p-1.5 rounded-lg bg-amber-50">
                            <Zap className="w-5 h-5 text-amber-500 fill-amber-500" />
                        </div>
                        <div>
                            <h3 className="text-sm font-bold tracking-tight text-slate-800">Recomendaciones de Alme</h3>
                            <p className="text-[10px] text-slate-400 mt-0.5">Motor de decisión ejecutiva · Versión Simplificada · {generatedAt || new Date().toLocaleDateString('es-ES')}</p>
                        </div>
                    </div>
                    {summary.highPriority > 0 && (
                        <span className="bg-red-50 text-red-600 text-[10px] font-bold px-2.5 py-1 rounded-full border border-red-100 animate-pulse">
                            ⚠️ {summary.highPriority} ALTA PRIORIDAD
                        </span>
                    )}
                </div>
            </div>

            {/* Recommendations List */}
            <div className="rounded-b-2xl border-x border-b border-slate-200 bg-white p-3 space-y-2.5">
                {recommendations.map((rec, idx) => (
                    <RecommendationCard key={rec.id} rec={rec} index={idx} />
                ))}

                {/* Footer */}
                <div className="flex items-center justify-between px-2 pt-2 border-t border-slate-200">
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                        <Leaf className="w-3 h-3" />
                        <span>Análisis basado en datos reales de Firebase</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                        <Clock className="w-3 h-3" />
                        <span>Actualizado: {new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default AlmeRecommendationsCard;
