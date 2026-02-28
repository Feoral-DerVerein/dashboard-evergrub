
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Package, MapPin, Barcode, AlertCircle, ShoppingCart, Heart, TrendingDown, ChevronRight, AlertTriangle, CheckCircle2, Zap, Sparkles, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { ProductData } from "./ChatProductCard";

interface ChatProductListProps {
    products: ProductData[];
    onAction?: (action: string, product: ProductData) => void;
    title?: string;
    actions?: ('view' | 'donate' | 'marketplace' | 'register_waste' | 'flash_sale' | 'edit' | 'restock')[];
}

// Helper to map product to section
const getSectionInfo = (productName: string) => {
    const name = productName.toLowerCase();

    if (name.includes('tomate') || name.includes('lechuga') || name.includes('manzana') || name.includes('fruta') || name.includes('verdura') || name.includes('pimiento')) {
        return { code: 'FRU', name: 'Frutería Central', desc: 'Frutas, verduras y hortalizas del día.' };
    }
    if (name.includes('crema') || name.includes('ensalada') || name.includes('plato') || name.includes('pizza') || name.includes('preparado')) {
        return { code: 'CUI', name: 'Cuina (Platos)', desc: 'Cremas, ensaladas preparadas, platos listos.' };
    }
    if (name.includes('pan') || name.includes('harina') || name.includes('croissant') || name.includes('repostería') || name.includes('tarta') || name.includes('desayuno')) {
        return { code: 'OBR', name: 'Obrador', desc: 'Panes, repostería, harinas y desayunos.' };
    }
    if (name.includes('leche') || name.includes('yogur') || name.includes('embutido') || name.includes('queso') || name.includes('mantequilla') || name.includes('refrigerado')) {
        return { code: 'REF', name: 'Refrigerados', desc: 'Lácteos, yogures y embutido envasado.' };
    }
    if (name.includes('carne') || name.includes('pollo') || name.includes('ternera') || name.includes('ave') || name.includes('cerdo')) {
        return { code: 'CAR', name: 'Carnicería', desc: 'Cortes frescos y aves.' };
    }
    if (name.includes('vino') || name.includes('aceite') || name.includes('gourmet') || name.includes('licor') || name.includes('celler')) {
        return { code: 'CEL', name: 'Celler (Bodega)', desc: 'Vinos, aceites y selección gourmet.' };
    }

    // Default fallback
    return { code: 'GEN', name: 'Almacén General', desc: 'Sección general' };
};

export function ChatProductList({ products, onAction, title = "Productos Relacionados", actions = ['view'] }: ChatProductListProps) {

    // Helper to calculate days left
    const getDaysLeft = (dateInput: any) => {
        if (!dateInput) return 0;
        let date: Date;
        if (dateInput && typeof dateInput.toDate === 'function') {
            date = dateInput.toDate();
        } else if (dateInput instanceof Date) {
            date = dateInput;
        } else {
            date = new Date(dateInput);
        }
        if (isNaN(date.getTime())) return 0;
        const now = new Date();
        const diffTime = date.getTime() - now.getTime();
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    };

    if (!products || products.length === 0) return null;

    return (
        <Card className="w-full shadow-md bg-white border border-gray-200 overflow-hidden my-3">
            <CardHeader className="p-4 py-3 bg-gray-50 border-b border-gray-100 flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-bold text-gray-800 flex items-center gap-2">
                    {title}
                    <Badge variant="secondary" className="bg-blue-100 text-blue-700 hover:bg-blue-200">
                        {products.length}
                    </Badge>
                </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
                <ScrollArea className="">
                    <div className="divide-y divide-gray-100">
                        {products.map((product, idx) => {
                            const daysLeft = getDaysLeft(product.expiryDate);

                            // Mock Data if missing
                            const sku = product.sku || `SKU-${product.name.substring(0, 3).toUpperCase()}-${idx}`;
                            const location = product.location || "Cámara 2 - Pasillo B";
                            const risk = product.wasteRisk || (daysLeft <= 2 ? 85 : daysLeft <= 5 ? 45 : 15);
                            const savings = product.taxSavings || (product.price * 0.35);

                            let statusColor = "border-l-green-500";
                            if (daysLeft <= 2) statusColor = "border-l-rose-500";
                            else if (daysLeft <= 5) statusColor = "border-l-amber-500";

                            // Advanced Decision Engine Logic
                            const getRecommendation = () => {
                                const stock = product.stock || 0;
                                const isHighStock = stock > 50; // Threshold for high volume

                                // Tier 1: Immediate Critical (0 days)
                                if (daysLeft <= 0) return {
                                    text: "Retirada Inmediata",
                                    sub: "Riesgo de Seguridad",
                                    icon: AlertCircle,
                                    bg: "bg-slate-100",
                                    textCol: "text-slate-700",
                                    border: "border-slate-300"
                                };

                                // Tier 2: Urgent Action (1-2 days)
                                if (daysLeft <= 2) {
                                    if (isHighStock) return {
                                        text: "Donación Masiva",
                                        sub: `Prioridad Social (${stock}u)`,
                                        icon: Heart,
                                        bg: "bg-emerald-50",
                                        textCol: "text-emerald-600",
                                        border: "border-emerald-100"
                                    };
                                    return {
                                        text: "Donación Express",
                                        sub: "Compensación Fiscal",
                                        icon: Heart,
                                        bg: "bg-emerald-50",
                                        textCol: "text-emerald-600",
                                        border: "border-emerald-100"
                                    };
                                }

                                // Tier 3: High Risk of Waste (3-5 days)
                                if (daysLeft <= 5) {
                                    if (isHighStock) return {
                                        text: "Registro Merma",
                                        sub: "Salida Urgente",
                                        icon: Trash2,
                                        bg: "bg-slate-50",
                                        textCol: "text-slate-600",
                                        border: "border-slate-100"
                                    };
                                    return {
                                        text: "Registro Merma",
                                        sub: "Control de Pérdida",
                                        icon: Trash2,
                                        bg: "bg-slate-50",
                                        textCol: "text-slate-600",
                                        border: "border-slate-100"
                                    };
                                }

                                // Tier 4: Preventive Action (6-10 days)
                                if (daysLeft <= 10) {
                                    if (isHighStock) return {
                                        text: "Pack Familiar -40%",
                                        sub: "Reducir Excedente",
                                        icon: TrendingDown,
                                        bg: "bg-blue-50",
                                        textCol: "text-blue-600",
                                        border: "border-blue-100"
                                    };
                                    return {
                                        text: "Oferta -20%",
                                        sub: "Incentivo de Venta",
                                        icon: TrendingDown,
                                        bg: "bg-blue-50",
                                        textCol: "text-blue-600",
                                        border: "border-blue-100"
                                    };
                                }

                                // Tier 5: Health Stock
                                return {
                                    text: "Stock Saludable",
                                    sub: "Monitoreo Diario",
                                    icon: Sparkles,
                                    bg: "bg-emerald-50",
                                    textCol: "text-emerald-600",
                                    border: "border-emerald-100"
                                };
                            };
                            const rec = getRecommendation();

                            return (
                                <div key={product.id || idx} className={cn("group flex flex-col sm:flex-row items-stretch sm:items-center p-4 hover:bg-slate-50/50 transition-all border-l-4 gap-4 sm:gap-6 relative", statusColor)}>

                                    {/* 1. Product Info & Image */}
                                    <div className="flex items-center gap-3 flex-1 min-w-0">
                                        {/* Image */}
                                        {product.imageUrl && (
                                            <div className="w-14 h-14 rounded-xl bg-gray-100 shrink-0 border border-gray-100 relative overflow-hidden shadow-sm">
                                                <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
                                            </div>
                                        )}

                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-2 mb-0.5">
                                                <h4 className="font-bold text-sm text-gray-900 truncate" title={product.name}>{product.name}</h4>
                                                {daysLeft <= 2 && <Badge variant="destructive" className="h-4 px-1.5 text-[9px] uppercase tracking-tighter font-bold">Crítico</Badge>}
                                            </div>

                                            <div className="flex items-center gap-2 text-xs text-gray-500 font-medium flex-wrap">
                                                <span className={cn("px-1.5 py-0.5 rounded text-[10px] font-bold",
                                                    daysLeft <= 2 ? "bg-rose-100 text-rose-700" :
                                                        daysLeft <= 5 ? "bg-amber-100 text-amber-700" :
                                                            "bg-emerald-100 text-emerald-700"
                                                )}>
                                                    {daysLeft <= 0 ? "EXP" : `${daysLeft} d`}
                                                </span>
                                                <span className="text-gray-200">|</span>
                                                <span className="text-gray-900 font-semibold">{product.stock} u.</span>
                                                <span className="text-gray-200">|</span>
                                                <span className="font-mono text-[10px] bg-gray-50 px-1 rounded">{sku}</span>
                                                <span className="text-gray-200">|</span>

                                                {/* Section Badge */}
                                                <div className="flex items-center gap-1 bg-slate-100 px-1.5 py-0.5 rounded text-[10px] text-slate-600" title={getSectionInfo(product.name).desc}>
                                                    <span className="font-bold text-slate-800">{getSectionInfo(product.name).code}</span>
                                                    <span className="w-0.5 h-0.5 rounded-full bg-slate-300 mx-0.5"></span>
                                                    <span className="truncate max-w-[80px]">{getSectionInfo(product.name).name}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* 2. AI Brain Pill (Personality & Recommendation) */}
                                    <div className="flex-shrink-0 flex items-center justify-start sm:justify-center">
                                        <div className={cn(
                                            "flex items-center gap-3 px-4 py-2 rounded-2xl border shadow-sm transition-all group-hover:shadow-md group-hover:-translate-y-0.5",
                                            rec.bg, rec.border
                                        )}>
                                            <div className={cn("p-1.5 rounded-full bg-white shadow-inner", rec.textCol)}>
                                                <rec.icon className="w-4 h-4" />
                                            </div>
                                            <div className="flex flex-col leading-tight">
                                                <span className={cn("text-[9px] font-black uppercase tracking-widest opacity-70", rec.textCol)}>
                                                    Sugerencia IA
                                                </span>
                                                <span className={cn("text-xs font-bold", rec.textCol)}>
                                                    {rec.text}
                                                </span>
                                                {rec.sub && <span className={cn("text-[8px] font-medium opacity-80", rec.textCol)}>{rec.sub}</span>}
                                            </div>
                                        </div>
                                    </div>

                                    {/* 3. Financials & Actions */}
                                    <div className="flex items-center justify-between sm:justify-end gap-6 min-w-[180px]">
                                        {/* Price & Savings */}
                                        <div className="text-right flex flex-col">
                                            <div className="font-black text-gray-900 text-base leading-none">
                                                {product.price.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                                            </div>
                                            {savings > 0 && (
                                                <div className="text-[10px] text-emerald-600 font-bold mt-0.5 flex items-center justify-end gap-0.5">
                                                    <TrendingDown className="w-3 h-3" />
                                                    -{savings.toFixed(2)}€ deducible
                                                </div>
                                            )}
                                        </div>

                                        {/* Action Buttons */}
                                        <div className="flex items-center gap-1.5">
                                            {actions.includes('donate') && (
                                                <Button size="icon" variant="ghost" className="h-9 w-9 hover:bg-emerald-50 text-emerald-600 rounded-full border border-transparent hover:border-emerald-100 transition-all" onClick={() => onAction?.('donate', product)} title="Donar">
                                                    <Heart className="w-4.5 h-4.5 fill-emerald-600" />
                                                </Button>
                                            )}
                                            {actions.includes('register_waste') && (
                                                <Button size="icon" variant="ghost" className="h-9 w-9 hover:bg-slate-50 text-slate-500 rounded-full border border-transparent hover:border-slate-200 transition-all" onClick={() => onAction?.('register_waste', product)} title="Merma">
                                                    <Trash2 className="w-4.5 h-4.5 fill-slate-500" />
                                                </Button>
                                            )}
                                            {actions.includes('flash_sale') && (
                                                <Button size="icon" variant="ghost" className="h-9 w-9 hover:bg-amber-50 text-amber-600 rounded-full border border-transparent hover:border-amber-100 transition-all" onClick={() => onAction?.('flash_sale', product)} title="Market">
                                                    <Zap className="w-4.5 h-4.5" />
                                                </Button>
                                            )}
                                            {actions.includes('edit') && (
                                                <Button size="icon" variant="ghost" className="h-9 w-9 hover:bg-slate-100 text-slate-500 rounded-full border border-transparent hover:border-slate-200 transition-all" onClick={() => onAction?.('edit', product)} title="Editar">
                                                    <ChevronRight className="w-4.5 h-4.5" />
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </ScrollArea>
            </CardContent>
        </Card>
    );
}
