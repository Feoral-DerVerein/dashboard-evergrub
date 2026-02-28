/**
 * AI Supply Chain Insights — Panel de Inteligencia para la Cadena de Valor
 *
 * Visualiza las recomendaciones del motor de IA:
 *  - Scoring de riesgo de cada lote activo
 *  - Acciones prioritarias con base legal
 *  - Análisis narrativo Gemini
 *  - Score de proveedores
 *  - Impacto ambiental del ahorro (CO2, comidas)
 */

import { useState, useEffect, useCallback } from 'react';
import {
    Brain, AlertTriangle, Heart, Zap, TrendingDown, Leaf,
    RefreshCw, ChevronDown, ChevronUp, Loader2, Sparkles,
    ThumbsUp, Building2, BarChart3, Package
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';
import {
    supplyChainAIService, WastePreventionSummary, LotRiskScore,
    SupplierScore, RISK_CONFIG, ACTION_CONFIG, RecommendationAction
} from '@/services/supplyChainAIService';
import { supplyChainService, Supplier } from '@/services/supplyChainService';
import { useAuth } from '@/context/AuthContext';

// ─── Sub-components ───────────────────────────────────────────────────────────

function RiskBar({ value, max = 100 }: { value: number; max?: number }) {
    const pct = Math.min(100, (value / max) * 100);
    const color = pct >= 80 ? 'bg-red-500' : pct >= 60 ? 'bg-orange-500' : pct >= 35 ? 'bg-amber-400' : 'bg-emerald-500';
    return (
        <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
            <div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: `${pct}%` }} />
        </div>
    );
}

function LotRiskCard({ lot, expanded = false }: { lot: LotRiskScore; expanded?: boolean }) {
    const [open, setOpen] = useState(expanded);
    const cfg = RISK_CONFIG[lot.riskLevel];
    const actionCfg = ACTION_CONFIG[lot.recommendation.action];

    return (
        <div className={`rounded-xl border-2 ${cfg.border} ${cfg.bg} overflow-hidden transition-all`}>
            {/* Header row */}
            <button
                className="w-full text-left p-3 flex items-center gap-3"
                onClick={() => setOpen(o => !o)}
            >
                <div className="text-xl">{cfg.emoji}</div>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-slate-800 text-sm">{lot.shipment.product_name}</span>
                        <Badge variant="outline" className={`text-[9px] border-current ${cfg.color}`}>
                            {cfg.label} · {lot.overallRisk}/100
                        </Badge>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                        {lot.shipment.supplier_name} · {lot.shipment.quantity_kg} kg · Lote {lot.shipment.batch_number}
                        {lot.daysUntilExpiry !== undefined && (
                            <span className={`ml-2 font-semibold ${lot.daysUntilExpiry <= 2 ? 'text-red-600' : lot.daysUntilExpiry <= 7 ? 'text-amber-600' : 'text-slate-500'}`}>
                                · Cad. en {lot.daysUntilExpiry}d
                            </span>
                        )}
                    </div>
                </div>
                <div className="text-xs font-bold shrink-0" style={{ color: actionCfg.color.replace('text-', '') }}>
                    {actionCfg.emoji}
                </div>
                {open ? <ChevronUp className="h-3.5 w-3.5 text-slate-400 shrink-0" /> : <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />}
            </button>

            {/* Detail panel */}
            {open && (
                <div className="px-3 pb-3 space-y-3 border-t border-current/10">
                    {/* Risk breakdown */}
                    <div className="grid grid-cols-2 gap-2 pt-2">
                        {[
                            { label: 'Caducidad', val: lot.expiryRisk },
                            { label: 'Cadena frío', val: lot.coldChainRisk },
                            { label: 'Tránsito', val: lot.transitTimeRisk },
                            { label: 'Proveedor', val: lot.supplierRisk },
                        ].map(({ label, val }) => (
                            <div key={label} className="space-y-1">
                                <div className="flex justify-between text-[10px]">
                                    <span className="text-slate-500">{label}</span>
                                    <span className="font-semibold text-slate-700">{val.toFixed(0)}</span>
                                </div>
                                <RiskBar value={val} />
                            </div>
                        ))}
                    </div>

                    {/* Recommendation */}
                    <div className="bg-white/70 rounded-lg p-3 space-y-1">
                        <div className="text-xs font-bold flex items-center gap-1.5">
                            <Sparkles className="h-3 w-3 text-violet-500" />
                            <span className="text-violet-800">IA Recomienda: {lot.recommendation.title}</span>
                        </div>
                        <p className="text-[11px] text-slate-600">{lot.recommendation.reason}</p>
                        {lot.recommendation.legalRef && (
                            <p className="text-[10px] text-slate-400">{lot.recommendation.legalRef}</p>
                        )}
                        <div className="flex gap-2 pt-1 flex-wrap">
                            {lot.recommendation.estimatedWastePrevented && (
                                <span className="text-[10px] bg-emerald-100 text-emerald-700 rounded px-1.5 py-0.5">
                                    {lot.recommendation.estimatedWastePrevented} kg salvados
                                </span>
                            )}
                            {lot.recommendation.estimatedRevenue !== undefined && lot.recommendation.estimatedRevenue > 0 && (
                                <span className="text-[10px] bg-blue-100 text-blue-700 rounded px-1.5 py-0.5">
                                    {lot.recommendation.estimatedRevenue.toFixed(0)}€ recuperados
                                </span>
                            )}
                            <span className="text-[10px] bg-slate-100 text-slate-600 rounded px-1.5 py-0.5">
                                Confianza: {(lot.confidence * 100).toFixed(0)}%
                            </span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function SupplierScoreCard({ score }: { score: SupplierScore }) {
    const gradeColor: Record<string, string> = {
        A: 'text-emerald-700 bg-emerald-100', B: 'text-blue-700 bg-blue-100',
        C: 'text-amber-700 bg-amber-100', D: 'text-orange-700 bg-orange-100', F: 'text-red-700 bg-red-100',
    };
    return (
        <div className="bg-white/60 border border-slate-200 rounded-xl p-3 flex items-center gap-3">
            <div className={`h-10 w-10 rounded-xl flex items-center justify-center text-lg font-black shrink-0 ${gradeColor[score.grade]}`}>
                {score.grade}
            </div>
            <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm text-slate-800 truncate">{score.supplier.name}</div>
                <div className="text-[10px] text-slate-400">{score.supplier.location}</div>
                <div className="mt-1"><RiskBar value={score.score} /></div>
            </div>
            <div className="text-right shrink-0">
                <div className="text-sm font-bold text-slate-700">{score.score}</div>
                <div className="text-[9px] text-slate-400">/ 100</div>
            </div>
        </div>
    );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function AISupplyChainInsights() {
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);
    const [summary, setSummary] = useState<WastePreventionSummary | null>(null);
    const [narrative, setNarrative] = useState<string>('');
    const [loadingNarrative, setLoadingNarrative] = useState(false);
    const [supplierScores, setSupplierScores] = useState<SupplierScore[]>([]);
    const [activeTab, setActiveTab] = useState<'insights' | 'lots' | 'suppliers'>('insights');

    const runAnalysis = useCallback(async () => {
        if (!user?.uid) return;
        setLoading(true);
        setNarrative('');
        try {
            const result = await supplyChainAIService.analyzePortfolio(user.uid);
            setSummary(result);

            // Score suppliers
            const suppliers = await supplyChainService.getSuppliers(user.uid);
            const scores = await Promise.all(
                suppliers.slice(0, 6).map(s => supplyChainAIService.scoreSupplier(s, user.uid))
            );
            setSupplierScores(scores.sort((a, b) => b.score - a.score));

            toast.success(`Análisis completado — ${result.totalLotsAnalyzed} lotes analizados`);
        } catch (e: any) {
            toast.error('Error en el análisis: ' + e.message);
        } finally {
            setLoading(false);
        }
    }, [user?.uid]);

    const generateNarrative = useCallback(async () => {
        if (!summary) return;
        setLoadingNarrative(true);
        try {
            // Get API key from env
            const apiKey = import.meta.env.VITE_GEMINI_API_KEY || '';
            const text = await supplyChainAIService.generateNarrativeAnalysis(summary, apiKey);
            setNarrative(text);
        } finally {
            setLoadingNarrative(false);
        }
    }, [summary]);

    // Auto-run on mount
    useEffect(() => { if (user?.uid) runAnalysis(); }, [user?.uid]);

    // ─────────────────────────────────────────────────────────────────────────

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center py-16 gap-4">
                <div className="relative">
                    <Brain className="h-12 w-12 text-violet-600 animate-pulse" />
                    <div className="absolute -top-1 -right-1 h-4 w-4 bg-emerald-400 rounded-full animate-ping" />
                </div>
                <p className="text-slate-600 font-medium">Analizando cadena de valor…</p>
                <p className="text-xs text-slate-400">Scoring de riesgo por lote (EPCIS features)</p>
            </div>
        );
    }

    if (!summary) {
        return (
            <div className="text-center py-8 space-y-3">
                <Brain className="h-10 w-10 mx-auto text-slate-300" />
                <p className="text-sm text-slate-500">Ejecuta el análisis para ver las recomendaciones de IA</p>
                <Button onClick={runAnalysis} className="bg-violet-600 hover:bg-violet-500 text-white gap-2">
                    <Brain className="h-4 w-4" />Analizar cadena de valor
                </Button>
            </div>
        );
    }

    const allRiskyLots = [...summary.criticalLots, ...summary.highRiskLots, ...summary.mediumRiskLots];

    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                    <Brain className="h-5 w-5 text-violet-600" />
                    <span className="font-bold text-slate-800">Insights IA</span>
                    <Badge variant="outline" className="text-[10px] text-violet-600 border-violet-200 bg-violet-50">
                        {summary.totalLotsAnalyzed} lotes · {new Date(summary.analysisDate).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
                    </Badge>
                </div>
                <Button size="sm" variant="outline" onClick={runAnalysis} disabled={loading} className="h-7 text-xs gap-1.5">
                    <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />Actualizar
                </Button>
            </div>

            {/* Tabs */}
            <div className="flex gap-1 bg-slate-100 rounded-lg p-1">
                {([
                    { key: 'insights', label: '📊 Resumen' },
                    { key: 'lots', label: `⚠ Lotes (${allRiskyLots.length})` },
                    { key: 'suppliers', label: '🏭 Proveedores' },
                ] as const).map(({ key, label }) => (
                    <button
                        key={key}
                        onClick={() => setActiveTab(key)}
                        className={`flex-1 text-xs font-semibold py-1.5 rounded-md transition-all ${activeTab === key ? 'bg-white shadow text-violet-700' : 'text-slate-500 hover:text-slate-700'}`}>
                        {label}
                    </button>
                ))}
            </div>

            {/* ── TAB: Summary Insights ── */}
            {activeTab === 'insights' && (
                <div className="space-y-4">
                    {/* KPI cards */}
                    <div className="grid grid-cols-2 gap-3">
                        {[
                            {
                                icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50 border-red-200',
                                label: 'Kg en riesgo', value: `${summary.kgAtRisk.toFixed(0)} kg`,
                                sub: `${summary.criticalLots.length + summary.highRiskLots.length} lotes críticos/altos`,
                            },
                            {
                                icon: TrendingDown, color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-200',
                                label: 'Kg salvables', value: `${summary.kgSaveable.toFixed(0)} kg`,
                                sub: `${summary.estimatedSavings.toFixed(0)}€ recuperables`,
                            },
                            {
                                icon: Leaf, color: 'text-green-600', bg: 'bg-green-50 border-green-200',
                                label: 'CO₂ ahorrable', value: `${summary.co2SavedKg.toFixed(0)} kg`,
                                sub: 'CO₂ eq. (WRAP 2024)',
                            },
                            {
                                icon: Heart, color: 'text-rose-600', bg: 'bg-rose-50 border-rose-200',
                                label: 'Comidas equiv.', value: summary.mealsEquivalent.toLocaleString(),
                                sub: 'si se dona a El Palet',
                            },
                        ].map(({ icon: Icon, color, bg, label, value, sub }) => (
                            <div key={label} className={`rounded-xl border p-3 ${bg}`}>
                                <Icon className={`h-4 w-4 mb-2 ${color}`} />
                                <div className="text-lg font-black text-slate-800">{value}</div>
                                <div className="text-[10px] font-semibold text-slate-600">{label}</div>
                                <div className="text-[9px] text-slate-400 mt-0.5">{sub}</div>
                            </div>
                        ))}
                    </div>

                    {/* Risk distribution */}
                    <div className="bg-white/60 border border-slate-200 rounded-xl p-4">
                        <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
                            Distribución de riesgo
                        </div>
                        <div className="space-y-2">
                            {((['critical', 'high', 'medium', 'low', 'none'] as const)).map(level => {
                                const cfg = RISK_CONFIG[level];
                                const lots = level === 'critical' ? summary.criticalLots :
                                    level === 'high' ? summary.highRiskLots :
                                        level === 'medium' ? summary.mediumRiskLots : [];
                                const count = lots.length;
                                const pct = summary.totalLotsAnalyzed > 0 ? (count / summary.totalLotsAnalyzed) * 100 : 0;
                                return (
                                    <div key={level} className="flex items-center gap-2">
                                        <span className="text-sm w-4">{cfg.emoji}</span>
                                        <span className="text-xs text-slate-600 w-16">{cfg.label}</span>
                                        <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                                            <div
                                                className={`h-full rounded-full ${level === 'critical' ? 'bg-red-500' : level === 'high' ? 'bg-orange-400' : level === 'medium' ? 'bg-amber-400' : level === 'low' ? 'bg-blue-400' : 'bg-emerald-400'} transition-all`}
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                        <span className="text-xs font-semibold text-slate-700 w-6 text-right">{count}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Top actions */}
                    {summary.topActions.length > 0 && (
                        <div className="bg-white/60 border border-slate-200 rounded-xl p-4 space-y-2">
                            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                                Acciones prioritarias de IA
                            </div>
                            {summary.topActions.slice(0, 4).map((action, i) => {
                                const cfg = ACTION_CONFIG[action.action as RecommendationAction];
                                return (
                                    <div key={i} className="flex items-start gap-2 p-2 bg-slate-50 rounded-lg">
                                        <span className="text-base shrink-0">{cfg.emoji}</span>
                                        <div>
                                            <div className="text-xs font-semibold text-slate-800">{action.title}</div>
                                            <div className="text-[10px] text-slate-500">{action.reason}</div>
                                            {action.legalRef && (
                                                <div className="text-[9px] text-slate-400 mt-0.5">{action.legalRef}</div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* Gemini analysis */}
                    <div className="bg-gradient-to-br from-violet-50 to-slate-50 border border-violet-200 rounded-xl p-4 space-y-3">
                        <div className="flex items-center gap-2">
                            <Sparkles className="h-4 w-4 text-violet-600" />
                            <span className="text-xs font-bold text-violet-800">Análisis Gemini AI</span>
                        </div>
                        {narrative ? (
                            <p className="text-xs text-slate-600 leading-relaxed">{narrative}</p>
                        ) : (
                            <p className="text-[11px] text-slate-400 italic">
                                Genera un análisis narrativo de la cadena de valor en lenguaje natural…
                            </p>
                        )}
                        <Button size="sm" onClick={generateNarrative} disabled={loadingNarrative}
                            className="bg-violet-600 hover:bg-violet-500 text-white h-7 text-xs gap-1.5">
                            {loadingNarrative
                                ? <><Loader2 className="h-3 w-3 animate-spin" />Analizando…</>
                                : <><Sparkles className="h-3 w-3" />Generar análisis</>
                            }
                        </Button>
                    </div>
                </div>
            )}

            {/* ── TAB: Lots ── */}
            {activeTab === 'lots' && (
                <div className="space-y-2">
                    {allRiskyLots.length === 0 ? (
                        <div className="text-center py-8 text-slate-400">
                            <ThumbsUp className="h-10 w-10 mx-auto mb-2 text-emerald-400" />
                            <p className="text-sm font-medium text-emerald-700">¡Todos los lotes en orden!</p>
                            <p className="text-xs text-slate-400">No hay lotes con riesgo de desperdicio</p>
                        </div>
                    ) : (
                        <>
                            <p className="text-xs text-slate-500">
                                {allRiskyLots.length} lote{allRiskyLots.length !== 1 ? 's' : ''} requieren atención
                            </p>
                            {allRiskyLots.map(lot => (
                                <LotRiskCard
                                    key={lot.shipment.id}
                                    lot={lot}
                                    expanded={lot.riskLevel === 'critical'}
                                />
                            ))}
                        </>
                    )}
                </div>
            )}

            {/* ── TAB: Suppliers ── */}
            {activeTab === 'suppliers' && (
                <div className="space-y-3">
                    <p className="text-xs text-slate-500">
                        Score basado en historial EPCIS: puntualidad, temperatura, incidencias
                    </p>
                    <div className="space-y-2">
                        {supplierScores.map(score => (
                            <SupplierScoreCard key={score.supplier.id} score={score} />
                        ))}
                    </div>
                    {supplierScores.length === 0 && (
                        <div className="text-center py-6 text-slate-400 text-xs">
                            <Building2 className="h-8 w-8 mx-auto mb-2" />
                            Sin proveedores con historial suficiente
                        </div>
                    )}

                    {/* Legend */}
                    <div className="bg-slate-50 rounded-xl p-3 text-[10px] text-slate-500">
                        <span className="font-semibold text-slate-600 block mb-1">Cómo se calcula el score:</span>
                        <div className="grid grid-cols-3 gap-1">
                            <span>🎯 35% — Puntualidad</span>
                            <span>🌡 45% — Temperatura</span>
                            <span>⚠ 20% — Incidencias</span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
