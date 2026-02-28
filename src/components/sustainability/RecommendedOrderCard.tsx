import React, { useState } from "react";
import { TrendingUp, TrendingDown, Brain, Info, Zap, Loader2, Database, BarChart2, Search } from "lucide-react";
import { Input } from "@/components/ui/input";

export type Tendencia = "up" | "down";

export interface RecomendacionPedido {
    id: string | number;
    producto: string;
    cantidadActual: number;
    cantidadRecomendada: number;
    confianza: number; // 0–100
    tendencia: Tendencia;
    source?: 'lightgbm' | 'historical' | 'stock_only';
}

interface RecommendedOrderCardProps {
    titulo?: string;
    subtitulo?: string;
    recomendaciones: RecomendacionPedido[];
    /** Product name selected in the LightGBM forecast chart */
    selectedProduct?: string;
    /** On-demand recommendation fetched from Firebase for products not in the pre-calculated list */
    onDemandRecommendation?: RecomendacionPedido | null;
    /** True while fetching the on-demand recommendation */
    loadingOnDemand?: boolean;
}

function TrendIcon({ tendencia }: { tendencia: Tendencia }) {
    const isUp = tendencia === "up";
    const Icon = isUp ? TrendingUp : TrendingDown;
    const color = isUp ? "#16a34a" : "#dc2626";
    const bgColor = isUp ? "#f0fdf4" : "#fef2f2";
    return (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 32, height: 32, borderRadius: 8, backgroundColor: bgColor, color }}>
            <Icon size={18} strokeWidth={2.5} />
        </div>
    );
}

function ConfidencePill({ value, highlight }: { value: number; highlight?: boolean }) {
    return (
        <span style={{
            padding: "6px 12px",
            borderRadius: "999px",
            backgroundColor: highlight ? "#bbf7d0" : "#dcfce7",
            color: "#166534",
            fontSize: "12px",
            fontWeight: 600,
            whiteSpace: "nowrap",
            border: highlight ? "1px solid #4ade80" : "1px solid #bbf7d0",
        }}>
            {value}% confianza
        </span>
    );
}

export function RecommendedOrderCard({
    titulo = "Cantidades de Pedido Recomendadas",
    subtitulo = "Sugerencias de stock optimizadas por IA",
    recomendaciones = [],
    selectedProduct,
    onDemandRecommendation,
    loadingOnDemand = false,
}: RecommendedOrderCardProps) {
    const [searchTerm, setSearchTerm] = useState("");

    const hasSelection = Boolean(selectedProduct);

    // Find matching recommendation (fuzzy: producto name contains selectedProduct or vice versa)
    const matchedItem = hasSelection
        ? recomendaciones.find(r =>
            r.producto.toLowerCase().includes(selectedProduct!.toLowerCase()) ||
            selectedProduct!.toLowerCase().includes(r.producto.toLowerCase())
        )
        : null;

    // Sort: matched item first, rest after
    const sortedRecomendaciones = hasSelection && matchedItem
        ? [matchedItem, ...recomendaciones.filter(r => r.id !== matchedItem.id)]
        : recomendaciones;

    const filteredRecomendaciones = searchTerm
        ? sortedRecomendaciones.filter(r => r.producto.toLowerCase().includes(searchTerm.toLowerCase()))
        : sortedRecomendaciones;

    return (
        <div style={{ borderRadius: "16px", border: "1px solid #e2e8f0", backgroundColor: "#ffffff", padding: "24px" }} className="shadow-sm">
            {/* Header */}
            <div style={{ marginBottom: "20px" }} className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div>
                    <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 600, color: "#0f172a", display: "flex", alignItems: "center", gap: "8px" }}>
                        {titulo}
                    </h2>
                    <p style={{ marginTop: "4px", fontSize: "13px", color: "#64748b" }}>
                        {subtitulo}
                    </p>
                </div>

                <div className="flex flex-col md:items-end gap-3 shrink-0">
                    <div className="text-[10px] text-slate-400 italic flex items-center gap-1 bg-slate-50 px-2 py-1 rounded-md border border-slate-100 w-fit">
                        <Info className="h-3 w-3" />
                        Proyección 7 días
                    </div>

                    <div className="relative w-full md:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <Input
                            placeholder="Buscar producto..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            className="pl-9 bg-slate-50 border-slate-200 focus:bg-white transition-colors h-9 text-sm"
                        />
                    </div>
                </div>
            </div>

            {/* Banner for matched item from the pre-calculated list */}
            {hasSelection && matchedItem && (
                <div className="mb-4 p-4 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 border-2 border-emerald-300 animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className="flex items-center gap-2 mb-2">
                        <Zap className="h-4 w-4 text-emerald-600" />
                        <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
                            Recomendación IA · {selectedProduct}
                        </span>
                        <span className="ml-auto text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-semibold">LightGBM</span>
                    </div>
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-slate-500">Stock actual: <span className="font-semibold text-slate-700">{matchedItem.cantidadActual} uds.</span></p>
                            <div className="flex items-baseline gap-2 mt-0.5">
                                <p className="text-3xl font-black text-emerald-700">{matchedItem.cantidadRecomendada}</p>
                                <p className="text-sm font-semibold text-emerald-600">uds. sugeridas</p>
                            </div>
                            <p className="text-[11px] text-slate-400 mt-1">Basado en predicción LightGBM · próximos 7 días</p>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                            <TrendIcon tendencia={matchedItem.tendencia} />
                            <ConfidencePill value={matchedItem.confianza} highlight />
                        </div>
                    </div>
                </div>
            )}

            {/* Loading skeleton while fetching on-demand recommendation */}
            {hasSelection && !matchedItem && loadingOnDemand && (
                <div className="mb-4 p-4 rounded-2xl bg-gradient-to-r from-slate-50 to-slate-100 border border-slate-200 animate-pulse">
                    <div className="flex items-center gap-2 mb-3">
                        <Loader2 className="h-4 w-4 text-emerald-500 animate-spin" />
                        <span className="text-xs font-bold text-slate-500">Calculando recomendación para {selectedProduct}...</span>
                    </div>
                    <div className="h-8 w-32 bg-slate-200 rounded-lg" />
                </div>
            )}

            {/* On-demand recommendation fetched from Firebase */}
            {hasSelection && !matchedItem && !loadingOnDemand && onDemandRecommendation && (
                <div className="mb-4 p-4 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 border-2 border-emerald-300 animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className="flex items-center gap-2 mb-2">
                        <Zap className="h-4 w-4 text-emerald-600" />
                        <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
                            Recomendación IA · {selectedProduct}
                        </span>
                        <span className="ml-auto text-[10px] px-2 py-0.5 rounded-full font-semibold bg-blue-100 text-blue-700">
                            {onDemandRecommendation.source === 'lightgbm' ? 'LightGBM' :
                                onDemandRecommendation.source === 'historical' ? 'Historial Ventas' : 'Stock Base'}
                        </span>
                    </div>
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-slate-500">Stock actual: <span className="font-semibold text-slate-700">{onDemandRecommendation.cantidadActual} uds.</span></p>
                            <div className="flex items-baseline gap-2 mt-0.5">
                                <p className="text-3xl font-black text-emerald-700">{onDemandRecommendation.cantidadRecomendada}</p>
                                <p className="text-sm font-semibold text-emerald-600">uds. sugeridas</p>
                            </div>
                            <p className="text-[11px] text-slate-400 mt-1">
                                {onDemandRecommendation.source === 'lightgbm' ? 'Basado en predicción LightGBM · próximos 7 días' :
                                    onDemandRecommendation.source === 'historical' ? 'Basado en historial de ventas · últimos 30 días' :
                                        'Estimado conservador basado en stock actual'}
                            </p>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                            <TrendIcon tendencia={onDemandRecommendation.tendencia} />
                            <ConfidencePill value={onDemandRecommendation.confianza} highlight />
                        </div>
                    </div>
                </div>
            )}

            {/* No match and no on-demand result (Heuristic Fallback) */}
            {hasSelection && !matchedItem && !loadingOnDemand && !onDemandRecommendation && (
                <div className="mb-4 p-4 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-200 animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className="flex items-center gap-2 mb-2">
                        <Brain className="h-4 w-4 text-amber-600" />
                        <span className="text-xs font-bold text-amber-700 uppercase tracking-wider">
                            Recomendación Heurística IA · {selectedProduct}
                        </span>
                        <span className="ml-auto text-[10px] px-2 py-0.5 rounded-full font-semibold bg-amber-100 text-amber-700">
                            Pocos Datos
                        </span>
                    </div>
                    <div>
                        <p className="text-sm text-amber-900/80">
                            <strong>Análisis limitado:</strong> No hay historial transaccional suficiente en la base de datos para ejecutar con precisión el modelo predictivo sobre "{selectedProduct}".
                        </p>
                        <div className="bg-white/60 rounded-xl p-3 mt-3 border border-amber-100">
                            <p className="text-xs text-amber-800 font-medium leading-relaxed">
                                💡 <strong>Recomendación Estándar de Alme:</strong><br />
                                Hasta que el producto genere tracción, mantén un <strong>stock mínimo de seguridad</strong> basado en la rotación media de su categoría padre. No realices grandes reabastecimientos predictivos.
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Lista de recomendaciones */}
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {filteredRecomendaciones.length > 0 ? (
                    filteredRecomendaciones.map((item) => {
                        const isHighlighted = hasSelection && matchedItem && item.id === matchedItem.id;
                        const isDimmed = hasSelection && matchedItem && item.id !== matchedItem.id;

                        return (
                            <div
                                key={item.id}
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                    borderRadius: "12px",
                                    backgroundColor: isHighlighted ? "#f0fdf4" : "#f8fafc",
                                    padding: "12px 16px",
                                    border: isHighlighted ? "2px solid #86efac" : "1px solid #f1f5f9",
                                    opacity: isDimmed ? 0.45 : 1,
                                    transition: "all 0.25s ease",
                                }}
                                className="hover:border-emerald-100 transition-all"
                            >
                                {/* Izquierda */}
                                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                                    <TrendIcon tendencia={item.tendencia} />
                                    <div>
                                        <div style={{ fontSize: "14px", fontWeight: isHighlighted ? 700 : 600, color: "#0f172a" }}>
                                            {item.producto}
                                        </div>
                                        <div style={{ marginTop: "1px", fontSize: "12px", color: "#64748b" }}>
                                            Stock: <span className="font-medium">{item.cantidadActual}</span> → Sugerido:{" "}
                                            <span className="font-bold text-slate-900">{item.cantidadRecomendada}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Derecha */}
                                <ConfidencePill value={item.confianza} highlight={!!isHighlighted} />
                            </div>
                        );
                    })
                ) : (
                    <div className="py-8 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                        <p className="text-sm text-slate-400 italic">No hay recomendaciones disponibles hoy.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
