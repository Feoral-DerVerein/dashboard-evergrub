import React, { useState, useEffect, useMemo } from "react";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { Search, ChevronLeft, ChevronRight, Loader2, Info, Leaf, Wifi, WifiOff, Cpu, Filter } from "lucide-react";
import { Input } from "@/components/ui/input";
import { resolveProductTraceability, type ProductTraceabilityRoute } from "@/services/epcisService";
import { apiKeysService } from "@/services/apiKeysService";

// ── Types ────────────────────────────────────────────────────────────────────

type EstadoTraza = "ok" | "atencion" | "critico";

interface ProductoTraza {
    id: string;
    nombre: string;
    categoria: string;
    origen: string;
    fechaAlmacen: string;
    fechaTienda: string;
    fechaCaducidad: string;
    diasEnTienda: number;
    diasLimite: number;
    stockActual: number;
    estado: EstadoTraza;
    porcentaje: number;
    // EPCIS
    gtin?: string;
    batchLot?: string;
    epcisRoute?: ProductTraceabilityRoute;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function diasLimitePorCategoria(categoria: string): number {
    const cat = categoria.toLowerCase();
    if (cat.includes("carne") || cat.includes("pesca") || cat.includes("ave")) return 3;
    if (cat.includes("frut") || cat.includes("verd") || cat.includes("hortaliza")) return 5;
    if (cat.includes("láct") || cat.includes("lact") || cat.includes("refri")) return 7;
    if (cat.includes("pan") || cat.includes("obra")) return 2;
    if (cat.includes("plat") || cat.includes("cuin")) return 4;
    return 14;
}

function origenPorCategoria(categoria: string, nombre: string): string {
    const cat = (categoria + " " + nombre).toLowerCase();
    if (cat.includes("tomate") || cat.includes("lechuga") || cat.includes("fresa") || cat.includes("frut") || cat.includes("verd")) return "Cooperativa Agrícola";
    if (cat.includes("carne") || cat.includes("pollo") || cat.includes("ternera")) return "Ganadería Cert.";
    if (cat.includes("láct") || cat.includes("lact") || cat.includes("leche") || cat.includes("yog")) return "Granja Local";
    if (cat.includes("pan") || cat.includes("obra") || cat.includes("reposter")) return "Obrador Propio";
    if (cat.includes("aceite") || cat.includes("vin") || cat.includes("oliva")) return "Bodega/Oleícola";
    if (cat.includes("plat") || cat.includes("cuin")) return "Cocina Central";
    return "Proveedor Cert.";
}

function calcularDiasEnTienda(fechaTienda: string): number {
    const hoy = new Date();
    const entrada = new Date(fechaTienda);
    return Math.max(0, Math.floor((hoy.getTime() - entrada.getTime()) / (1000 * 60 * 60 * 24)));
}

function determinarEstado(diasEnTienda: number, diasLimite: number): EstadoTraza {
    const pct = diasEnTienda / diasLimite;
    if (pct >= 0.85) return "critico";
    if (pct >= 0.55) return "atencion";
    return "ok";
}

function formatDate(iso: string): string {
    if (!iso) return "—";
    return new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
}

const ITEMS_PER_PAGE = 10;

// ── Badge (same style as TablaProductosPorExpirar's BadgeEstado) ─────────────

function BadgeEstado({ estado }: { estado: EstadoTraza }) {
    const cfg = {
        critico: { bg: "#fee2e2", color: "#b91c1c", label: "Crítico" },
        atencion: { bg: "#fef3c7", color: "#b45309", label: "Atención" },
        ok: { bg: "#dcfce7", color: "#166534", label: "OK" },
    }[estado];

    return (
        <span style={{
            display: "inline-flex", alignItems: "center", justifyContent: "center",
            padding: "2px 10px", borderRadius: "999px",
            fontSize: "11px", fontWeight: 600,
            backgroundColor: cfg.bg, color: cfg.color,
        }}>
            {cfg.label}
        </span>
    );
}

// ── Timeline mini — fixed-width grid for perfect column alignment ─────────────

const STEP_W = 52;   // px — icon+label block
const LINE_W = 24;   // px — connector line

type TimelineStep = {
    icon: React.ReactNode;
    label: string;
    date: string;
};

function TimelineMini({
    fechaAlmacen, fechaTienda, fechaCaducidad, estado, epcisRoute
}: { fechaAlmacen: string; fechaTienda: string; fechaCaducidad: string; estado: EstadoTraza, epcisRoute?: ProductTraceabilityRoute }) {

    const dotColor = {
        critico: "#ef4444",
        atencion: "#f59e0b",
        ok: "#10b981",
    }[estado];

    let steps: TimelineStep[] = [];

    if (epcisRoute && epcisRoute.steps?.length > 0) {
        steps = epcisRoute.steps.map(s => {
            let icon = <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /></svg>;
            if (s.bizStep === "commissioning") icon = <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a7 7 0 0 1 7 7c0 5-7 13-7 13S5 14 5 9a7 7 0 0 1 7-7z" /><circle cx="12" cy="9" r="2.5" /></svg>;
            else if (s.bizStep === "packing" || s.bizStep === "receiving") icon = <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" /><line x1="12" y1="12" x2="12" y2="17" /><line x1="9.5" y1="14.5" x2="14.5" y2="14.5" /></svg>;
            else if (s.bizStep === "shipping") icon = <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M12 8v4l3 3" /></svg>;
            else if (s.bizStep === "retail_selling" || s.bizStep === "storing") icon = <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" /><line x1="3" y1="6" x2="21" y2="6" /><path d="M16 10a4 4 0 0 1-8 0" /></svg>;

            return {
                icon,
                label: s.label.slice(0, 10),
                date: formatDate(s.date),
            }
        });
    } else {
        steps = [
            {
                icon: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a7 7 0 0 1 7 7c0 5-7 13-7 13S5 14 5 9a7 7 0 0 1 7-7z" /><circle cx="12" cy="9" r="2.5" /></svg>,
                label: "Origen",
                date: formatDate(fechaAlmacen),
            },
            {
                icon: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" /><line x1="12" y1="12" x2="12" y2="17" /><line x1="9.5" y1="14.5" x2="14.5" y2="14.5" /></svg>,
                label: "Almacén",
                date: formatDate(fechaAlmacen),
            },
            {
                icon: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" /><line x1="3" y1="6" x2="21" y2="6" /><path d="M16 10a4 4 0 0 1-8 0" /></svg>,
                label: "Tienda",
                date: formatDate(fechaTienda),
            },
        ];
    }

    // Total width = num_steps * STEP_W + (num_steps-1) * LINE_W + LINE_W + final_node
    const totalWidth = STEP_W * steps.length + LINE_W * (steps.length - 1) + LINE_W + 36;

    return (
        <div style={{ display: "flex", alignItems: "center", width: `${totalWidth}px`, minWidth: `${totalWidth}px` }}>
            {steps.map((step, i) => (
                <React.Fragment key={step.label}>
                    {/* Step cell — fixed width */}
                    <div style={{ width: `${STEP_W}px`, display: "flex", flexDirection: "column", alignItems: "center", gap: "2px" }}>
                        {/* Icon circle */}
                        <div style={{
                            width: "22px", height: "22px", borderRadius: "50%",
                            backgroundColor: i === 0 ? "#ecfdf5" : i === 1 ? "#eff6ff" : "#f5f3ff",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            flexShrink: 0,
                        }}>
                            {step.icon}
                        </div>
                        {/* Label */}
                        <span style={{ fontSize: "9px", fontWeight: 600, color: "#94a3b8", letterSpacing: "0.02em", lineHeight: 1 }}>
                            {step.label}
                        </span>
                        {/* Date */}
                        <span style={{ fontSize: "10px", color: "#475569", fontWeight: 500, lineHeight: 1 }}>
                            {step.date}
                        </span>
                    </div>

                    {/* Connector — fixed width */}
                    <div style={{
                        width: `${LINE_W}px`, height: "1px", flexShrink: 0,
                        background: "linear-gradient(to right, #cbd5e1, #94a3b8)",
                        position: "relative",
                    }}>
                        {/* Arrowhead only on last connector */}
                        {i === steps.length - 1 && (
                            <span style={{
                                position: "absolute", right: "-1px", top: "-4px",
                                fontSize: "9px", color: "#94a3b8", lineHeight: 1,
                            }}>▶</span>
                        )}
                    </div>
                </React.Fragment>
            ))}

            {/* Final node — caducidad */}
            <div style={{ width: "36px", display: "flex", flexDirection: "column", alignItems: "center", gap: "2px" }}>
                <div style={{
                    width: "22px", height: "22px", borderRadius: "50%",
                    backgroundColor: estado === "critico" ? "#fef2f2" : estado === "atencion" ? "#fffbeb" : "#f0fdf4",
                    display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                    border: `1.5px solid ${dotColor}`,
                }}>
                    <span style={{ width: "7px", height: "7px", borderRadius: "50%", backgroundColor: dotColor, display: "block" }} />
                </div>
                <span style={{ fontSize: "9px", fontWeight: 600, color: "#94a3b8", letterSpacing: "0.02em", lineHeight: 1 }}>
                    Cad.
                </span>
                <span style={{ fontSize: "10px", color: dotColor, fontWeight: 700, lineHeight: 1, whiteSpace: "nowrap" }}>
                    {formatDate(fechaCaducidad)}
                </span>
            </div>
        </div>
    );
}


// ── Main Component ───────────────────────────────────────────────────────────

interface TraceabilityCardProps {
    selectedProduct?: string;
}

export function TraceabilityCard({ selectedProduct }: TraceabilityCardProps) {
    const { user } = useAuth();
    const [loading, setLoading] = useState(true);
    const [allProducts, setAllProducts] = useState<ProductoTraza[]>([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [filtroEstado, setFiltroEstado] = useState<"todos" | EstadoTraza>("todos");
    const [currentPage, setCurrentPage] = useState(1);

    useEffect(() => {
        if (!user?.uid) return;
        setLoading(true);

        const fetchAll = async () => {
            try {
                // Get EPCIS Config if any
                const apiKey = await apiKeysService.getApiKey(user.uid);
                const epcisConfig = (apiKey?.epcisEndpoint && apiKey?.epcisToken) ? {
                    externalEndpoint: apiKey.epcisEndpoint,
                    externalToken: apiKey.epcisToken
                } : undefined;

                const q = query(collection(db, "products"), where("tenant_id", "==", user.uid));
                const snap = await getDocs(q);
                const now = new Date();
                const resultsBase: ProductoTraza[] = snap.docs
                    .map(d => {
                        const data = d.data();
                        const nombre = data.product_name || data.name || "Producto";
                        const categoria = data.category || "General";
                        const expStr = data.expiration_date || null;
                        if (!expStr) return null; // skip products without expiry

                        const diasLimite = diasLimitePorCategoria(categoria);
                        const origen = origenPorCategoria(categoria, nombre);
                        const fechaCaducidad = expStr;
                        const expDate = new Date(fechaCaducidad);

                        const fechaTiendaDate = new Date(expDate.getTime() - diasLimite * 24 * 60 * 60 * 1000);
                        const fechaTienda = fechaTiendaDate.toISOString().split("T")[0];
                        const fechaAlmacenDate = new Date(fechaTiendaDate.getTime() - 2 * 24 * 60 * 60 * 1000);
                        const fechaAlmacen = fechaAlmacenDate.toISOString().split("T")[0];

                        const diasEnTienda = calcularDiasEnTienda(fechaTienda);
                        const estado = determinarEstado(diasEnTienda, diasLimite);
                        const porcentaje = Math.min(diasEnTienda / diasLimite, 1);

                        return {
                            id: d.id, nombre, categoria, origen,
                            fechaAlmacen, fechaTienda, fechaCaducidad,
                            diasEnTienda, diasLimite,
                            stockActual: Number(data.stock_quantity) || 0,
                            estado, porcentaje,
                            gtin: data.gtin || data.ean || data.barcode || undefined,
                            batchLot: data.batch_lot || data.lote || undefined,
                        } as ProductoTraza;
                    })
                    .filter(Boolean) as ProductoTraza[];

                // Resolve EPCIS Routes for all mapped products
                const resultsWithRoute = await Promise.all(resultsBase.map(async p => {
                    try {
                        const epcisRoute = await resolveProductTraceability({
                            gtin: p.gtin,
                            nombre: p.nombre,
                            categoria: p.categoria,
                            batchLot: p.batchLot,
                            fechaProduccion: p.fechaAlmacen,
                            fechaRecepcion: p.fechaTienda,
                        }, user.uid, epcisConfig);
                        return { ...p, epcisRoute };
                    } catch (e) {
                        return p;
                    }
                }));

                // Sort: most urgent first, then by name
                resultsWithRoute.sort((a, b) => b.porcentaje - a.porcentaje || a.nombre.localeCompare(b.nombre));
                setAllProducts(resultsWithRoute);
            } catch (err) {
                console.error("Traceability fetch error:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchAll();
    }, [user?.uid]);

    const counts = useMemo(() => ({
        critico: allProducts.filter(p => p.estado === "critico").length,
        atencion: allProducts.filter(p => p.estado === "atencion").length,
        ok: allProducts.filter(p => p.estado === "ok").length,
    }), [allProducts]);

    // Apply search + state filter
    const filtered = useMemo(() => {
        let list = allProducts;
        if (filtroEstado !== "todos") list = list.filter(p => p.estado === filtroEstado);
        if (searchTerm) list = list.filter(p =>
            p.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
            p.categoria.toLowerCase().includes(searchTerm.toLowerCase()) ||
            p.origen.toLowerCase().includes(searchTerm.toLowerCase())
        );
        // Bubble selected product to top
        if (selectedProduct) {
            const matched = list.filter(p =>
                p.nombre.toLowerCase().includes(selectedProduct.toLowerCase()) ||
                selectedProduct.toLowerCase().includes(p.nombre.toLowerCase())
            );
            const rest = list.filter(p =>
                !p.nombre.toLowerCase().includes(selectedProduct.toLowerCase()) &&
                !selectedProduct.toLowerCase().includes(p.nombre.toLowerCase())
            );
            list = [...matched, ...rest];
        }
        return list;
    }, [allProducts, filtroEstado, searchTerm, selectedProduct]);

    // Pagination
    const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
    React.useEffect(() => setCurrentPage(1), [searchTerm, filtroEstado, selectedProduct]);
    const safePage = Math.min(currentPage, totalPages);
    const startIdx = (safePage - 1) * ITEMS_PER_PAGE;
    const paginated = filtered.slice(startIdx, startIdx + ITEMS_PER_PAGE);

    const goToPage = (p: number) => setCurrentPage(Math.max(1, Math.min(p, totalPages)));
    const getVisiblePages = (): number[] => {
        if (totalPages <= 5) return Array.from({ length: totalPages }, (_, i) => i + 1);
        const pages: number[] = [];
        let start = Math.max(1, safePage - 2);
        let end = Math.min(totalPages, start + 4);
        if (end - start < 4) start = Math.max(1, end - 4);
        for (let i = start; i <= end; i++) pages.push(i);
        return pages;
    };

    const hasSelectedMatch = selectedProduct
        ? allProducts.some(p =>
            p.nombre.toLowerCase().includes(selectedProduct.toLowerCase()) ||
            selectedProduct.toLowerCase().includes(p.nombre.toLowerCase())
        )
        : false;

    return (
        <div
            style={{
                borderRadius: "16px",
                border: "1px solid #e2e8f0",
                backgroundColor: "#ffffff",
                padding: "20px 24px",
            }}
            className="shadow-sm overflow-hidden"
        >
            {/* ── Header ── */}
            <div style={{ marginBottom: "16px" }} className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="flex-1">
                    <h2 style={{ fontSize: "18px", fontWeight: 600, color: "#0f172a", margin: 0 }}>
                        Trazabilidad
                    </h2>
                    <p style={{ marginTop: "4px", fontSize: "13px", color: "#64748b" }}>
                        Seguimiento en tiempo real de cada producto · semáforo por vida útil consumida.
                    </p>

                    {/* Filter chips — same row as subtitle on md */}
                    <div className="flex items-center gap-1.5 mt-3 flex-wrap">
                        {([
                            { key: "todos", label: "Todos", count: allProducts.length },
                            { key: "critico", label: "🔴 Crítico", count: counts.critico },
                            { key: "atencion", label: "🟡 Atención", count: counts.atencion },
                            { key: "ok", label: "🟢 OK", count: counts.ok },
                        ] as const).map(f => (
                            <button
                                key={f.key}
                                onClick={() => setFiltroEstado(f.key)}
                                style={{
                                    padding: "3px 12px",
                                    borderRadius: "999px",
                                    fontSize: "11px",
                                    fontWeight: 600,
                                    cursor: "pointer",
                                    border: filtroEstado === f.key ? "1.5px solid #10b981" : "1.5px solid #e2e8f0",
                                    backgroundColor: filtroEstado === f.key ? "#f0fdf4" : "#f8fafc",
                                    color: filtroEstado === f.key ? "#065f46" : "#64748b",
                                    transition: "all 150ms",
                                }}
                            >
                                {f.label}
                                {f.count > 0 && (
                                    <span style={{
                                        marginLeft: "5px", fontWeight: 700,
                                        backgroundColor: "rgba(0,0,0,0.06)",
                                        padding: "0 5px", borderRadius: "999px",
                                    }}>
                                        {f.count}
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Search */}
                <div className="relative w-full md:w-64 shrink-0">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                        placeholder="Buscar producto..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        className="pl-9 bg-slate-50 border-slate-200 focus:bg-white transition-colors"
                    />
                </div>
            </div>

            {/* Selected product info bar */}
            {selectedProduct && (
                <div style={{
                    marginBottom: "12px",
                    padding: "8px 14px",
                    borderRadius: "10px",
                    fontSize: "12px",
                    fontWeight: 500,
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    backgroundColor: hasSelectedMatch ? "#f0fdf4" : "#fffbeb",
                    border: hasSelectedMatch ? "1px solid #bbf7d0" : "1px solid #fde68a",
                    color: hasSelectedMatch ? "#065f46" : "#92400e",
                }}>
                    <Filter style={{ width: "13px", height: "13px", flexShrink: 0 }} />
                    {hasSelectedMatch
                        ? <>Mostrando primero: <strong style={{ marginLeft: "3px" }}>{selectedProduct}</strong></>
                        : <>Sin trazabilidad registrada para <strong style={{ marginLeft: "3px" }}>{selectedProduct}</strong></>
                    }
                </div>
            )}

            {/* ── Table ── */}
            {loading ? (
                <div className="flex flex-col items-center justify-center py-12 gap-3 text-emerald-600">
                    <Loader2 className="h-7 w-7 animate-spin" />
                    <p className="text-sm font-medium animate-pulse">Cargando trazabilidad...</p>
                </div>
            ) : (
                <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                        <thead>
                            <tr style={{ borderBottom: "1px solid #e2e8f0", color: "#64748b", textAlign: "left" }}>
                                <th style={{ padding: "8px 4px", fontWeight: 600, fontSize: "12px" }}>Estado</th>
                                <th style={{ padding: "8px 4px", fontWeight: 600, fontSize: "12px" }}>Producto</th>
                                <th style={{ padding: "8px 4px", fontWeight: 600, fontSize: "12px" }}>Categoría</th>
                                <th style={{ padding: "8px 4px", fontWeight: 600, fontSize: "12px" }}>Fuente EPCIS</th>
                                <th style={{ padding: "8px 4px", fontWeight: 600, fontSize: "12px" }}>Ruta y Trazabilidad</th>
                                <th style={{ padding: "8px 4px", fontWeight: 600, fontSize: "12px" }}>Días en tienda</th>
                                <th style={{ padding: "8px 4px", fontWeight: 600, fontSize: "12px" }}>Caducidad</th>
                                <th style={{ padding: "8px 4px", fontWeight: 600, fontSize: "12px" }}>Stock</th>
                            </tr>
                        </thead>
                        <tbody>
                            {paginated.length > 0 ? paginated.map((p, idx) => {
                                const isHighlighted = !!selectedProduct && (
                                    p.nombre.toLowerCase().includes(selectedProduct.toLowerCase()) ||
                                    selectedProduct.toLowerCase().includes(p.nombre.toLowerCase())
                                );
                                return (
                                    <tr
                                        key={p.id}
                                        style={{
                                            borderBottom: idx === paginated.length - 1 ? "none" : "1px solid #f1f5f9",
                                            backgroundColor: isHighlighted ? "#f0fdf4" : "transparent",
                                        }}
                                        className="hover:bg-slate-50/60 transition-colors"
                                    >
                                        {/* Estado */}
                                        <td style={{ padding: "10px 4px" }}>
                                            <BadgeEstado estado={p.estado} />
                                        </td>

                                        {/* Nombre */}
                                        <td style={{ padding: "10px 4px", color: "#0f172a", fontWeight: isHighlighted ? 700 : 500 }}>
                                            {p.nombre}
                                            {isHighlighted && (
                                                <span style={{
                                                    marginLeft: "6px", fontSize: "10px", fontWeight: 600,
                                                    backgroundColor: "#bbf7d0", color: "#065f46",
                                                    padding: "1px 6px", borderRadius: "999px",
                                                }}>
                                                    ↑ Seleccionado
                                                </span>
                                            )}
                                        </td>

                                        {/* Categoría */}
                                        <td style={{ padding: "10px 4px", color: "#64748b" }}>{p.categoria}</td>

                                        {/* Fuente EPCIS (Data Quality) */}
                                        <td style={{ padding: "10px 4px" }}>
                                            {p.epcisRoute?.dataQuality === "real" && <div className="inline-flex items-center gap-1 text-[10px] bg-blue-50 border border-blue-100 text-blue-600 px-1.5 py-0.5 rounded-md font-medium"><Wifi className="w-2.5 h-2.5" /> EPCIS</div>}
                                            {p.epcisRoute?.dataQuality === "partial" && <div className="inline-flex items-center gap-1 text-[10px] bg-amber-50 border border-amber-100 text-amber-600 px-1.5 py-0.5 rounded-md font-medium"><Wifi className="w-2.5 h-2.5" /> GS1</div>}
                                            {p.epcisRoute?.dataQuality === "simulated" && <div className="inline-flex items-center gap-1 text-[10px] bg-slate-50 border border-slate-200 text-slate-500 px-1.5 py-0.5 rounded-md font-medium"><Cpu className="w-2.5 h-2.5" /> Sim</div>}
                                            {!p.epcisRoute && <div className="inline-flex items-center gap-1 text-[10px] bg-slate-50 border border-slate-200 text-slate-500 px-1.5 py-0.5 rounded-md font-medium"><Cpu className="w-2.5 h-2.5" /> Sim</div>}
                                        </td>

                                        {/* Ruta / Timeline mini */}
                                        <td style={{ padding: "10px 4px" }}>
                                            <div style={{ maxWidth: "300px", overflowX: "auto" }} className="no-scrollbar">
                                                <TimelineMini
                                                    fechaAlmacen={p.fechaAlmacen}
                                                    fechaTienda={p.fechaTienda}
                                                    fechaCaducidad={p.fechaCaducidad}
                                                    estado={p.estado}
                                                    epcisRoute={p.epcisRoute}
                                                />
                                            </div>
                                        </td>

                                        {/* Días en tienda */}
                                        <td style={{ padding: "10px 4px", fontWeight: 600, color: p.estado === "critico" ? "#b91c1c" : p.estado === "atencion" ? "#b45309" : "#166534" }}>
                                            {p.diasEnTienda}d / {p.diasLimite}d
                                        </td>

                                        {/* Caducidad */}
                                        <td style={{ padding: "10px 4px", color: "#64748b" }}>
                                            {formatDate(p.fechaCaducidad)}
                                        </td>

                                        {/* Stock */}
                                        <td style={{ padding: "10px 4px", color: "#64748b" }}>
                                            {p.stockActual} uds.
                                        </td>
                                    </tr>
                                );
                            }) : (
                                <tr>
                                    <td colSpan={8} style={{ padding: "32px", textAlign: "center", color: "#94a3b8", fontSize: "13px" }}>
                                        {searchTerm
                                            ? `No se encontraron productos que coincidan con "${searchTerm}"`
                                            : "Sin productos en esta categoría de semáforo."
                                        }
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {/* ── Pagination ── */}
            {!loading && totalPages > 1 && (
                <div style={{
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                    marginTop: "16px", paddingTop: "14px", borderTop: "1px solid #f1f5f9",
                }}>
                    <span style={{ fontSize: "12px", color: "#94a3b8" }}>
                        {startIdx + 1}–{Math.min(startIdx + ITEMS_PER_PAGE, filtered.length)} de {filtered.length} productos
                    </span>
                    <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                        <button
                            onClick={() => goToPage(safePage - 1)} disabled={safePage === 1}
                            style={{
                                display: "inline-flex", alignItems: "center", justifyContent: "center",
                                width: "32px", height: "32px", borderRadius: "8px",
                                border: "1px solid #e2e8f0",
                                backgroundColor: safePage === 1 ? "#f8fafc" : "#ffffff",
                                color: safePage === 1 ? "#cbd5e1" : "#475569",
                                cursor: safePage === 1 ? "not-allowed" : "pointer",
                            }}
                        >
                            <ChevronLeft style={{ width: "16px", height: "16px" }} />
                        </button>
                        {getVisiblePages().map(page => (
                            <button
                                key={page} onClick={() => goToPage(page)}
                                style={{
                                    display: "inline-flex", alignItems: "center", justifyContent: "center",
                                    minWidth: "32px", height: "32px", borderRadius: "8px",
                                    border: page === safePage ? "1px solid #10b981" : "1px solid transparent",
                                    backgroundColor: page === safePage ? "#f0fdf4" : "transparent",
                                    color: page === safePage ? "#065f46" : "#475569",
                                    fontWeight: page === safePage ? 600 : 400,
                                    fontSize: "13px", cursor: "pointer",
                                }}
                            >
                                {page}
                            </button>
                        ))}
                        <button
                            onClick={() => goToPage(safePage + 1)} disabled={safePage === totalPages}
                            style={{
                                display: "inline-flex", alignItems: "center", justifyContent: "center",
                                width: "32px", height: "32px", borderRadius: "8px",
                                border: "1px solid #e2e8f0",
                                backgroundColor: safePage === totalPages ? "#f8fafc" : "#ffffff",
                                color: safePage === totalPages ? "#cbd5e1" : "#475569",
                                cursor: safePage === totalPages ? "not-allowed" : "pointer",
                            }}
                        >
                            <ChevronRight style={{ width: "16px", height: "16px" }} />
                        </button>
                    </div>
                </div>
            )}

            {/* Footer note */}
            {!loading && (
                <p style={{ marginTop: "12px", fontSize: "10px", color: "#94a3b8", display: "flex", alignItems: "flex-start", gap: "5px" }}>
                    <Info style={{ width: "12px", height: "12px", flexShrink: 0, marginTop: "1px", color: "#10b981" }} />
                    Fechas de almacén y tienda derivadas de la caducidad registrada en el POS. Ruta: 🌱 Origen → 🏭 Almacén → 🛍 Tienda → caducidad.
                </p>
            )}
        </div>
    );
}
