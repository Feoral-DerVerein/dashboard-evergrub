import React, { useState, useMemo } from "react";
import { Heart, Trash2, Zap, Search, ChevronLeft, ChevronRight, Truck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useTranslation } from "react-i18next";

/**
 * Traffic-light status for expiring products.
 * Crítico: 0-1 days
 * Advertencia: 2-5 days
 * OK: 6+ days
 */
export type Estado = "Crítico" | "Advertencia" | "OK";

export interface ProductoExpirando {
    id: string | number;
    estado: Estado;
    nombre: string;
    categoria: string;
    cantidad: number;
    diasRestantes: number;
    precio: string;          // ej: "$3.49"
    sku?: string;
    seccion?: {
        codigo: string;
        nombre: string;
        descripcion: string;
    };
}

const ITEMS_PER_PAGE = 10;

function BadgeEstado({ estado }: { estado: Estado }) {
    let background = "";
    let color = "";

    if (estado === "Crítico") {
        background = "#fee2e2";
        color = "#b91c1c";
    } else if (estado === "Advertencia") {
        background = "#fef3c7";
        color = "#b45309";
    } else {
        background = "#dcfce7";
        color = "#166534";
    }

    return (
        <span
            style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "2px 10px",
                borderRadius: "999px",
                fontSize: "11px",
                fontWeight: 600,
                backgroundColor: background,
                color,
            }}
        >
            {estado}
        </span>
    );
}

interface TablaProductosPorExpirarProps {
    productos: ProductoExpirando[];
    onDonar?: (producto: ProductoExpirando) => void;
    onMerma?: (producto: ProductoExpirando) => void;
    onVentaFlash?: (producto: ProductoExpirando) => void;
    onReubicar?: (producto: ProductoExpirando) => void;
    /** Product name from the LightGBM forecast chart — highlighted and sorted to top */
    selectedProduct?: string;
}

export function TablaProductosPorExpirar({
    productos,
    onDonar,
    onMerma,
    onVentaFlash,
    onReubicar,
    selectedProduct,
}: TablaProductosPorExpirarProps) {
    const { t } = useTranslation();
    const [searchTerm, setSearchTerm] = useState("");
    const [currentPage, setCurrentPage] = useState(1);

    // Fuzzy match helper
    const matchesSelected = (nombre: string) =>
        !!selectedProduct && (
            nombre.toLowerCase().includes(selectedProduct.toLowerCase()) ||
            selectedProduct.toLowerCase().includes(nombre.toLowerCase())
        );

    const filteredProducts = useMemo(() => {
        let list = productos.filter(p =>
            p.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
            p.categoria.toLowerCase().includes(searchTerm.toLowerCase())
        );
        // Bubble selected product to top
        if (selectedProduct) {
            const matched = list.filter(p => matchesSelected(p.nombre));
            const rest = list.filter(p => !matchesSelected(p.nombre));
            list = [...matched, ...rest];
        }
        return list;
    }, [productos, searchTerm, selectedProduct]);

    const totalPages = Math.max(1, Math.ceil(filteredProducts.length / ITEMS_PER_PAGE));

    // Reset to page 1 when search or selectedProduct changes
    React.useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, selectedProduct]);

    // Clamp page if data shrinks
    const safePage = Math.min(currentPage, totalPages);
    if (safePage !== currentPage) setCurrentPage(safePage);

    const startIdx = (safePage - 1) * ITEMS_PER_PAGE;
    const pageProducts = filteredProducts.slice(startIdx, startIdx + ITEMS_PER_PAGE);

    const goToPage = (page: number) => {
        setCurrentPage(Math.max(1, Math.min(page, totalPages)));
    };

    // Generate page numbers to show (max 5 visible)
    const getVisiblePages = (): number[] => {
        if (totalPages <= 5) return Array.from({ length: totalPages }, (_, i) => i + 1);
        const pages: number[] = [];
        let start = Math.max(1, safePage - 2);
        let end = Math.min(totalPages, start + 4);
        if (end - start < 4) start = Math.max(1, end - 4);
        for (let i = start; i <= end; i++) pages.push(i);
        return pages;
    };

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
            <div style={{ marginBottom: "16px" }} className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2
                        style={{
                            fontSize: "18px",
                            fontWeight: 600,
                            color: "#0f172a",
                            margin: 0,
                        }}
                    >
                        {t('dashboard.expiring_products.title', 'Productos por expirar')}
                    </h2>
                    <p
                        style={{
                            marginTop: "4px",
                            fontSize: "13px",
                            color: "#64748b",
                        }}
                    >
                        {t('dashboard.expiring_products.subtitle', 'Semáforo según días restantes hasta la fecha de caducidad.')}
                    </p>
                </div>

                <div className="relative w-full md:w-64">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                        placeholder={t('dashboard.expiring_products.search', 'Buscar producto...')}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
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
                    backgroundColor: filteredProducts.some(p => matchesSelected(p.nombre)) ? "#f0fdf4" : "#fffbeb",
                    border: filteredProducts.some(p => matchesSelected(p.nombre)) ? "1px solid #bbf7d0" : "1px solid #fde68a",
                    color: filteredProducts.some(p => matchesSelected(p.nombre)) ? "#065f46" : "#92400e",
                }}>
                    <span style={{ fontSize: "11px" }}>🔍</span>
                    {filteredProducts.some(p => matchesSelected(p.nombre))
                        ? <span>Mostrando primero: <strong>{selectedProduct}</strong></span>
                        : <span>Sin stock registrado para <strong>{selectedProduct}</strong></span>
                    }
                </div>
            )}

            <div style={{ overflowX: "auto" }}>
                <table
                    style={{
                        width: "100%",
                        borderCollapse: "collapse",
                        fontSize: "13px",
                    }}
                >
                    <thead>
                        <tr
                            style={{
                                borderBottom: "1px solid #e2e8f0",
                                color: "#64748b",
                                textAlign: "left",
                            }}
                        >
                            <th style={{ padding: "8px 4px" }}>{t('dashboard.expiring_products.columns.status', 'Estado')}</th>
                            <th style={{ padding: "8px 4px" }}>{t('dashboard.expiring_products.columns.product', 'Producto')}</th>
                            <th style={{ padding: "8px 4px" }}>{t('dashboard.expiring_products.columns.category', 'Categoría')}</th>
                            <th style={{ padding: "8px 4px" }}>{t('dashboard.expiring_products.columns.qty', 'Cant.')}</th>
                            <th style={{ padding: "8px 4px" }}>{t('dashboard.expiring_products.columns.days_left', 'Días restantes')}</th>
                            <th style={{ padding: "8px 4px" }}>{t('dashboard.expiring_products.columns.price', 'Precio')}</th>
                            <th style={{ padding: "8px 4px" }}>{t('dashboard.expiring_products.columns.section', 'Sección')}</th>
                            <th style={{ padding: "8px 4px", textAlign: "right" }}>{t('dashboard.expiring_products.columns.actions', 'Acciones')}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {pageProducts.length > 0 ? (
                            pageProducts.map((p, index) => {
                                const isHighlighted = matchesSelected(p.nombre);
                                const isDimmed = !!selectedProduct && !isHighlighted;
                                return (
                                    <tr
                                        key={p.id}
                                        style={{
                                            borderBottom:
                                                index === pageProducts.length - 1
                                                    ? "none"
                                                    : "1px solid #f1f5f9",
                                            backgroundColor: isHighlighted ? "#f0fdf4" : "transparent",
                                            opacity: isDimmed ? 0.45 : 1,
                                            transition: "all 0.2s ease",
                                        }}
                                        className="hover:bg-slate-50/50 transition-colors"
                                    >
                                        <td style={{ padding: "10px 4px" }}>
                                            <BadgeEstado estado={p.estado} />
                                        </td>
                                        <td
                                            style={{
                                                padding: "10px 4px",
                                                color: "#0f172a",
                                                fontWeight: isHighlighted ? 700 : 500,
                                            }}
                                        >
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
                                        <td
                                            style={{
                                                padding: "10px 4px",
                                                color: "#64748b",
                                            }}
                                        >
                                            {p.categoria}
                                        </td>
                                        <td style={{ padding: "10px 4px" }}>{p.cantidad}</td>
                                        <td style={{ padding: "10px 4px" }}>
                                            {p.diasRestantes}d
                                        </td>
                                        <td style={{ padding: "10px 4px" }}>{p.precio}</td>
                                        <td
                                            style={{
                                                padding: "10px 4px",
                                            }}
                                        >
                                            {p.seccion ? (
                                                <div className="flex flex-col gap-0.5">
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="bg-slate-100 text-slate-600 px-1 rounded text-[10px] font-bold">
                                                            {p.seccion.codigo}
                                                        </span>
                                                        <span className="font-semibold text-slate-800">
                                                            {p.seccion.nombre}
                                                        </span>
                                                    </div>
                                                    <span className="text-[10px] text-slate-500 italic">
                                                        {p.seccion.descripcion}
                                                    </span>
                                                </div>
                                            ) : (
                                                <span className="text-slate-400">—</span>
                                            )}
                                        </td>
                                        <td style={{ padding: "10px 4px", textAlign: "right" }}>
                                            <div className="flex items-center justify-end gap-1.5">
                                                <button
                                                    onClick={() => onReubicar?.(p)}
                                                    title="Reubicar a otra sucursal"
                                                    className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors border border-blue-100"
                                                >
                                                    <Truck className="h-4 w-4" />
                                                </button>
                                                <button
                                                    onClick={() => onDonar?.(p)}
                                                    title={t('dashboard.expiring_products.actions.donate', 'Donar')}
                                                    className="p-1.5 rounded-lg bg-pink-50 text-pink-600 hover:bg-pink-100 transition-colors border border-pink-100"
                                                >
                                                    <Heart className="h-4 w-4" />
                                                </button>
                                                <button
                                                    onClick={() => onMerma?.(p)}
                                                    title={t('dashboard.expiring_products.actions.waste', 'Merma')}
                                                    className="p-1.5 rounded-lg bg-slate-50 text-slate-600 hover:bg-slate-100 transition-colors border border-slate-200"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                                <button
                                                    onClick={() => onVentaFlash?.(p)}
                                                    title={t('dashboard.expiring_products.actions.flash_sale', 'Marketplace')}
                                                    className="p-1.5 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 transition-colors border border-amber-100"
                                                >
                                                    <Zap className="h-4 w-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })
                        ) : (
                            <tr>
                                <td colSpan={8} style={{ padding: "24px", textAlign: "center", color: "#64748b" }}>
                                    No se encontraron productos que coincidan con "{searchTerm}"
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* ── Pagination ── */}
            {totalPages > 1 && (
                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginTop: "16px",
                        paddingTop: "14px",
                        borderTop: "1px solid #f1f5f9",
                    }}
                >
                    <span style={{ fontSize: "12px", color: "#94a3b8" }}>
                        {startIdx + 1}–{Math.min(startIdx + ITEMS_PER_PAGE, filteredProducts.length)} de {filteredProducts.length} productos
                    </span>

                    <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                        {/* Prev */}
                        <button
                            onClick={() => goToPage(safePage - 1)}
                            disabled={safePage === 1}
                            style={{
                                display: "inline-flex",
                                alignItems: "center",
                                justifyContent: "center",
                                width: "32px",
                                height: "32px",
                                borderRadius: "8px",
                                border: "1px solid #e2e8f0",
                                backgroundColor: safePage === 1 ? "#f8fafc" : "#ffffff",
                                color: safePage === 1 ? "#cbd5e1" : "#475569",
                                cursor: safePage === 1 ? "not-allowed" : "pointer",
                                transition: "all 150ms",
                            }}
                            onMouseEnter={(e) => { if (safePage !== 1) e.currentTarget.style.backgroundColor = "#f1f5f9"; }}
                            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = safePage === 1 ? "#f8fafc" : "#ffffff"; }}
                        >
                            <ChevronLeft style={{ width: "16px", height: "16px" }} />
                        </button>

                        {/* Page numbers */}
                        {getVisiblePages().map((page) => (
                            <button
                                key={page}
                                onClick={() => goToPage(page)}
                                style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    minWidth: "32px",
                                    height: "32px",
                                    borderRadius: "8px",
                                    border: page === safePage ? "1px solid #3b82f6" : "1px solid transparent",
                                    backgroundColor: page === safePage ? "#eff6ff" : "transparent",
                                    color: page === safePage ? "#2563eb" : "#475569",
                                    fontWeight: page === safePage ? 600 : 400,
                                    fontSize: "13px",
                                    cursor: "pointer",
                                    transition: "all 150ms",
                                }}
                                onMouseEnter={(e) => { if (page !== safePage) e.currentTarget.style.backgroundColor = "#f1f5f9"; }}
                                onMouseLeave={(e) => { if (page !== safePage) e.currentTarget.style.backgroundColor = "transparent"; }}
                            >
                                {page}
                            </button>
                        ))}

                        {/* Next */}
                        <button
                            onClick={() => goToPage(safePage + 1)}
                            disabled={safePage === totalPages}
                            style={{
                                display: "inline-flex",
                                alignItems: "center",
                                justifyContent: "center",
                                width: "32px",
                                height: "32px",
                                borderRadius: "8px",
                                border: "1px solid #e2e8f0",
                                backgroundColor: safePage === totalPages ? "#f8fafc" : "#ffffff",
                                color: safePage === totalPages ? "#cbd5e1" : "#475569",
                                cursor: safePage === totalPages ? "not-allowed" : "pointer",
                                transition: "all 150ms",
                            }}
                            onMouseEnter={(e) => { if (safePage !== totalPages) e.currentTarget.style.backgroundColor = "#f1f5f9"; }}
                            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = safePage === totalPages ? "#f8fafc" : "#ffffff"; }}
                        >
                            <ChevronRight style={{ width: "16px", height: "16px" }} />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
