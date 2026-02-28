import React, { useMemo } from "react";
import {
    Brain, Zap, AlertTriangle, CheckCircle2,
    Truck, Heart, ShoppingBag, ArrowRight, Sparkles, Info, Search
} from "lucide-react";
import { ProductoExpirando } from "./TablaProductosPorExpirar";
import { RecomendacionPedido } from "./RecommendedOrderCard";

// ── Types ──────────────────────────────────────────────────────────────────────

type SaludProducto = "controlado" | "atencion" | "urgente";

interface AccionPriorizada {
    tipo: "donar" | "reubicar" | "pedir" | "vigilar" | "ok";
    motivo: string;
    impacto: string;
}

interface AIInsightsSummaryCardProps {
    productos: ProductoExpirando[];
    recomendaciones: RecomendacionPedido[];
    selectedProduct?: string;   // Only analyze THIS product
    loading?: boolean;
}

// ── Fuzzy match ────────────────────────────────────────────────────────────────

function matches(a: string, b: string): boolean {
    return a.toLowerCase().includes(b.toLowerCase()) ||
        b.toLowerCase().includes(a.toLowerCase());
}

// ── Analysis — only for the selected product ───────────────────────────────────

function analizarProducto(
    nombre: string,
    productos: ProductoExpirando[],
    recomendaciones: RecomendacionPedido[],
) {
    const productExp = productos.find(p => matches(p.nombre, nombre));
    const rec = recomendaciones.find(r => matches(r.producto, nombre));

    // Determine health
    let salud: SaludProducto = "controlado";
    if (productExp?.estado === "Crítico") salud = "urgente";
    else if (productExp?.estado === "Advertencia") salud = "atencion";
    else if (rec && rec.cantidadRecomendada > rec.cantidadActual * 1.3) salud = "atencion";

    // Build actions
    const acciones: AccionPriorizada[] = [];

    if (productExp?.estado === "Crítico") {
        acciones.push({
            tipo: "donar",
            motivo: `Caduca en ${productExp.diasRestantes}d · ${productExp.cantidad} uds disponibles.`,
            impacto: `Donación inmediata a El Palet para cumplir Art. 6 Ley 1/2025 y evitar merma de ${productExp.precio}/ud.`,
        });
        if (productExp.cantidad > 5) {
            acciones.push({
                tipo: "reubicar",
                motivo: `Stock elevado (${productExp.cantidad} uds) · considera distribuir entre sucursales.`,
                impacto: "Reduce merma y equilibra la red de tiendas.",
            });
        }
    } else if (productExp?.estado === "Advertencia") {
        acciones.push({
            tipo: "reubicar",
            motivo: `${productExp.diasRestantes}d para caducar · actúa antes de que pase a Crítico.`,
            impacto: "Reubicación preventiva o venta flash reducen el riesgo de merma.",
        });
        if (rec && rec.cantidadRecomendada > rec.cantidadActual) {
            acciones.push({
                tipo: "pedir",
                motivo: `Stock actual ${rec.cantidadActual} uds · modelo LightGBM recomienda ${rec.cantidadRecomendada} uds.`,
                impacto: `Confianza IA: ${rec.confianza}% · evita rotura de stock con la nueva entrada.`,
            });
        }
    } else if (rec) {
        if (rec.cantidadRecomendada > rec.cantidadActual * 1.3) {
            acciones.push({
                tipo: "pedir",
                motivo: `Stock actual ${rec.cantidadActual} uds · previsión ${rec.cantidadRecomendada} uds (↑${Math.round((rec.cantidadRecomendada / Math.max(rec.cantidadActual, 1) - 1) * 100)}%).`,
                impacto: `Tendencia ${rec.tendencia === "up" ? "al alza 📈" : "a la baja 📉"} · confianza ${rec.confianza}%.`,
            });
        } else {
            acciones.push({
                tipo: "ok",
                motivo: `Stock en niveles óptimos (${rec.cantidadActual} uds) · sin alerta de caducidad.`,
                impacto: "No se requiere acción inmediata.",
            });
        }
    } else if (!productExp && !rec) {
        acciones.push({
            tipo: "vigilar",
            motivo: "No hay datos de caducidad ni previsión de demanda para este producto.",
            impacto: "Asegura que el producto esté correctamente registrado en el sistema POS.",
        });
    } else {
        acciones.push({
            tipo: "ok",
            motivo: "Producto sin alertas activas.",
            impacto: "Mantén la monitorización habitual.",
        });
    }

    // Natural-language conclusion
    let conclusion = "";
    if (salud === "urgente" && productExp) {
        conclusion = `"${nombre}" caduca en ${productExp.diasRestantes} día${productExp.diasRestantes !== 1 ? "s" : ""} y tiene ${productExp.cantidad} unidades disponibles. La acción prioritaria es proceder con la donación a El Palet hoy para cumplir con la Ley 1/2025 y evitar una merma directa de ${(productExp.cantidad * (parseFloat(productExp.precio.replace(/[^0-9.]/g, "")) || 2)).toFixed(2)} €. Si el volumen es grande, considera distribuir parte de las unidades a sucursales cercanas con stock bajo.`;
    } else if (salud === "atencion" && productExp) {
        conclusion = `"${nombre}" tiene ${productExp.diasRestantes} días restantes antes de caducar. No es urgente hoy, pero conviene planificar una reubicación o venta flash en las próximas 24–48 h para evitar que pase a estado Crítico. ${rec ? `El modelo de demanda recomienda mantener ${rec.cantidadRecomendada} uds (confianza ${rec.confianza}%).` : ""}`;
    } else if (rec && rec.cantidadRecomendada > rec.cantidadActual * 1.3) {
        conclusion = `"${nombre}" no presenta riesgo de caducidad, pero el modelo LightGBM detecta una demanda superior al stock actual. Con ${rec.cantidadActual} uds disponibles y una previsión de ${rec.cantidadRecomendada} uds, se recomienda lanzar un pedido preventivo para evitar rotura de stock (confianza ${rec.confianza}%).`;
    } else if (rec) {
        conclusion = `"${nombre}" está en buen estado: stock estable (${rec.cantidadActual} uds) y sin alertas de caducidad. El modelo de demanda estima que el nivel actual es suficiente (confianza ${rec.confianza}%). Mantén la cadencia habitual de pedidos.`;
    } else {
        conclusion = `"${nombre}" no tiene datos suficientes registrados en el sistema. Verifica que el producto esté correctamente catalogado en el POS con fecha de caducidad y categoría para habilitar el análisis completo.`;
    }

    return { salud, acciones, conclusion, productExp, rec };
}

// ── Config ────────────────────────────────────────────────────────────────────

const SALUD_CONFIG: Record<SaludProducto, {
    label: string; headerBg: string; headerBorder: string;
    badgeBg: string; badgeBorder: string; badgeColor: string;
    dot: string; iconColor: string;
}> = {
    controlado: {
        label: "Situación Controlada",
        headerBg: "#f8fafc",
        headerBorder: "#e2e8f0",
        badgeBg: "#f0fdf4",
        badgeBorder: "#bbf7d0",
        badgeColor: "#065f46",
        dot: "#10b981",
        iconColor: "#10b981",
    },
    atencion: {
        label: "Requiere Atención",
        headerBg: "#fffbeb",
        headerBorder: "#fde68a",
        badgeBg: "#fffbeb",
        badgeBorder: "#fde68a",
        badgeColor: "#92400e",
        dot: "#f59e0b",
        iconColor: "#d97706",
    },
    urgente: {
        label: "Acción Recomendada",
        headerBg: "#f8fafc",       // soft white instead of red
        headerBorder: "#e2e8f0",
        badgeBg: "#fff7ed",
        badgeBorder: "#fed7aa",
        badgeColor: "#9a3412",
        dot: "#f97316",            // orange instead of red
        iconColor: "#ea580c",
    },
};

const ACCION_CONFIG = {
    donar: { icon: <Heart className="w-3.5 h-3.5" />, bg: "#fdf2f8", border: "#f9a8d4", color: "#be185d", label: "Donar" },
    reubicar: { icon: <Truck className="w-3.5 h-3.5" />, bg: "#eff6ff", border: "#93c5fd", color: "#1d4ed8", label: "Reubicar" },
    pedir: { icon: <ShoppingBag className="w-3.5 h-3.5" />, bg: "#f0fdf4", border: "#86efac", color: "#15803d", label: "Pedir stock" },
    vigilar: { icon: <Info className="w-3.5 h-3.5" />, bg: "#f8fafc", border: "#cbd5e1", color: "#475569", label: "Vigilar" },
    ok: { icon: <CheckCircle2 className="w-3.5 h-3.5" />, bg: "#f0fdf4", border: "#bbf7d0", color: "#166534", label: "Sin acción" },
};

// ── Empty state ───────────────────────────────────────────────────────────────

function EmptyState() {
    return (
        <div className="flex flex-col items-center justify-center py-12 gap-3 text-center">
            <div style={{
                width: "52px", height: "52px", borderRadius: "16px",
                backgroundColor: "#f1f5f9",
                display: "flex", alignItems: "center", justifyContent: "center",
            }}>
                <Search style={{ width: "24px", height: "24px", color: "#94a3b8" }} />
            </div>
            <div>
                <p style={{ fontSize: "14px", fontWeight: 700, color: "#475569", margin: 0 }}>
                    Busca un producto para ver el análisis
                </p>
                <p style={{ fontSize: "12px", color: "#94a3b8", marginTop: "4px" }}>
                    Selecciona un producto en "Predicción de Demanda Inteligente" y la IA resumirá su estado y acciones recomendadas.
                </p>
            </div>
        </div>
    );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export function AIInsightsSummaryCard({
    productos, recomendaciones, selectedProduct, loading = false,
}: AIInsightsSummaryCardProps) {

    const analysis = useMemo(() => {
        if (!selectedProduct) return null;
        return analizarProducto(selectedProduct, productos, recomendaciones);
    }, [selectedProduct, productos, recomendaciones]);

    const cfg = analysis ? SALUD_CONFIG[analysis.salud] : SALUD_CONFIG.controlado;

    return (
        <div style={{
            borderRadius: "16px",
            border: `1px solid ${analysis ? cfg.headerBorder : "#e2e8f0"}`,
            backgroundColor: "#ffffff",
            overflow: "hidden",
            boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
        }}>
            {/* ── Header ── */}
            <div style={{
                backgroundColor: analysis ? cfg.headerBg : "#f8fafc",
                borderBottom: `1px solid ${analysis ? cfg.headerBorder : "#e2e8f0"}`,
                padding: "18px 24px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "12px",
            }}>
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <div style={{
                        width: "36px", height: "36px", borderRadius: "10px",
                        backgroundColor: analysis ? `${cfg.iconColor}18` : "#f1f5f9",
                        display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                    }}>
                        <Brain style={{ width: "18px", height: "18px", color: analysis ? cfg.iconColor : "#94a3b8" }} />
                    </div>
                    <div>
                        <h2 style={{ fontSize: "16px", fontWeight: 700, color: "#0f172a", margin: 0, display: "flex", alignItems: "center", gap: "6px" }}>
                            Resumen IA
                            <Sparkles style={{ width: "13px", height: "13px", color: analysis ? cfg.iconColor : "#cbd5e1" }} />
                        </h2>
                        <p style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>
                            {selectedProduct
                                ? `Análisis de "${selectedProduct}"`
                                : "Selecciona un producto en el buscador"}
                        </p>
                    </div>
                </div>

                {/* Status badge — only when a product is selected */}
                {analysis && (
                    <div style={{
                        display: "flex", alignItems: "center", gap: "6px",
                        backgroundColor: cfg.badgeBg,
                        border: `1px solid ${cfg.badgeBorder}`,
                        color: cfg.badgeColor,
                        padding: "4px 12px", borderRadius: "999px", flexShrink: 0,
                    }}>
                        <span style={{ width: "7px", height: "7px", borderRadius: "50%", backgroundColor: cfg.dot, display: "inline-block" }} />
                        <span style={{ fontSize: "11px", fontWeight: 700 }}>{cfg.label}</span>
                    </div>
                )}
            </div>

            {/* ── Body ── */}
            <div style={{ padding: "20px 24px" }}>
                {loading ? (
                    /* Loading skeleton */
                    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                        {[1, 2, 3].map(i => (
                            <div key={i} className="animate-pulse" style={{ height: "14px", backgroundColor: "#f1f5f9", borderRadius: "8px", width: i === 2 ? "70%" : "100%" }} />
                        ))}
                    </div>
                ) : !analysis ? (
                    <EmptyState />
                ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>

                        {/* Product quick-facts */}
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                            {analysis.productExp && (
                                <>
                                    <span style={{
                                        fontSize: "11px", fontWeight: 600, padding: "3px 10px",
                                        borderRadius: "999px", backgroundColor: "#f1f5f9", color: "#475569",
                                    }}>
                                        📦 {analysis.productExp.cantidad} uds en tienda
                                    </span>
                                    <span style={{
                                        fontSize: "11px", fontWeight: 600, padding: "3px 10px",
                                        borderRadius: "999px",
                                        backgroundColor: analysis.productExp.diasRestantes <= 1 ? "#fff7ed" : analysis.productExp.diasRestantes <= 5 ? "#fffbeb" : "#f0fdf4",
                                        color: analysis.productExp.diasRestantes <= 1 ? "#9a3412" : analysis.productExp.diasRestantes <= 5 ? "#92400e" : "#166534",
                                    }}>
                                        ⏳ Caduca en {analysis.productExp.diasRestantes}d
                                    </span>
                                    <span style={{
                                        fontSize: "11px", fontWeight: 600, padding: "3px 10px",
                                        borderRadius: "999px", backgroundColor: "#f8fafc", color: "#64748b",
                                    }}>
                                        🏷 {analysis.productExp.categoria}
                                    </span>
                                </>
                            )}
                            {analysis.rec && (
                                <span style={{
                                    fontSize: "11px", fontWeight: 600, padding: "3px 10px",
                                    borderRadius: "999px", backgroundColor: "#eff6ff", color: "#1d4ed8",
                                }}>
                                    🤖 LightGBM: {analysis.rec.cantidadRecomendada} uds · {analysis.rec.confianza}% confianza
                                </span>
                            )}
                        </div>

                        {/* Prioritized actions */}
                        <div>
                            <p style={{ fontSize: "11px", fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "10px" }}>
                                Acciones Recomendadas
                            </p>
                            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                                {analysis.acciones.map((accion, idx) => {
                                    const ac = ACCION_CONFIG[accion.tipo];
                                    return (
                                        <div key={idx} style={{
                                            backgroundColor: ac.bg,
                                            border: `1px solid ${ac.border}`,
                                            borderRadius: "12px",
                                            padding: "11px 14px",
                                            display: "flex",
                                            alignItems: "flex-start",
                                            gap: "12px",
                                        }}>
                                            {/* Priority + type badge */}
                                            <div style={{ display: "flex", alignItems: "center", gap: "6px", flexShrink: 0, marginTop: "1px" }}>
                                                <div style={{
                                                    width: "20px", height: "20px", borderRadius: "50%",
                                                    backgroundColor: ac.border, color: ac.color,
                                                    display: "flex", alignItems: "center", justifyContent: "center",
                                                    fontSize: "10px", fontWeight: 800,
                                                }}>
                                                    {idx + 1}
                                                </div>
                                                <span style={{
                                                    display: "inline-flex", alignItems: "center", gap: "3px",
                                                    fontSize: "10px", fontWeight: 700,
                                                    padding: "2px 7px", borderRadius: "999px",
                                                    backgroundColor: ac.border, color: ac.color,
                                                }}>
                                                    {ac.icon}
                                                    {ac.label}
                                                </span>
                                            </div>
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <p style={{ fontSize: "12px", color: "#334155", fontWeight: 500, margin: 0, lineHeight: 1.5 }}>
                                                    {accion.motivo}
                                                </p>
                                                <p style={{
                                                    fontSize: "11px", color: ac.color, fontWeight: 600,
                                                    margin: "3px 0 0", display: "flex", alignItems: "center", gap: "4px",
                                                }}>
                                                    <ArrowRight style={{ width: "10px", height: "10px", flexShrink: 0 }} />
                                                    {accion.impacto}
                                                </p>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* IA conclusion */}
                        <div style={{ borderTop: "1px solid #f1f5f9", paddingTop: "16px", display: "flex", alignItems: "flex-start", gap: "12px" }}>
                            <div style={{
                                width: "30px", height: "30px", borderRadius: "8px",
                                backgroundColor: `${cfg.iconColor}18`,
                                display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                            }}>
                                <Brain style={{ width: "15px", height: "15px", color: cfg.iconColor }} />
                            </div>
                            <div>
                                <p style={{ fontSize: "11px", fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "6px" }}>
                                    Conclusión
                                </p>
                                <p style={{ fontSize: "13px", color: "#334155", lineHeight: 1.65, margin: 0 }}>
                                    {analysis.conclusion}
                                </p>
                            </div>
                        </div>

                        {/* Footer */}
                        <p style={{
                            fontSize: "10px", color: "#94a3b8", margin: 0,
                            display: "flex", alignItems: "center", gap: "5px",
                            borderTop: "1px solid #f8fafc", paddingTop: "10px",
                        }}>
                            <Sparkles style={{ width: "10px", height: "10px", flexShrink: 0, color: "#10b981" }} />
                            Basado en LightGBM · semáforo de caducidad · umbrales Ley 1/2025.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
