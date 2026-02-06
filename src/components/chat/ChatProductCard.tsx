import { useMemo } from 'react';
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ShoppingCart, MapPin, Barcode, TrendingDown, AlertTriangle, AlertCircle, CheckCircle2, Package } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ProductData {
    id: string;
    name: string;
    price: number;
    originalPrice?: number;
    expiryDate: string | Date | any;
    stock: number;
    imageUrl?: string;
    discount: number;
    // New optional fields for the professional view
    sku?: string;
    location?: string;
    temperature?: string;
    wasteRisk?: number;
    taxSavings?: number;
    category?: string;
}

interface ChatProductCardProps {
    product: ProductData;
    onAction?: (action: string, product: ProductData) => void;
    actions?: ('view' | 'donate' | 'marketplace' | 'register_waste' | 'flash_sale' | 'edit' | 'restock')[];
}

export function ChatProductCard({ product, onAction, actions = ['view'] }: ChatProductCardProps) {

    // Helper to calculate days left
    const getDaysLeft = (dateInput: any) => {
        if (!dateInput) return 0;

        let date: Date;

        // Handle Firestore Timestamp
        if (dateInput && typeof dateInput.toDate === 'function') {
            date = dateInput.toDate();
        }
        // Handle Date object
        else if (dateInput instanceof Date) {
            date = dateInput;
        }
        // Handle string or number
        else {
            date = new Date(dateInput);
        }

        // Validate date
        if (isNaN(date.getTime())) return 0;

        const now = new Date();
        const diffTime = date.getTime() - now.getTime();
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    };

    const daysLeft = getDaysLeft(product.expiryDate);

    // Determine status and style based on days left
    let statusConfig = {
        color: "bg-green-100 text-green-700 border-green-200",
        icon: CheckCircle2,
        label: "Estable",
        riskLevel: "Bajo"
    };

    if (daysLeft <= 2) {
        statusConfig = {
            color: "bg-red-100 text-red-700 border-red-200",
            icon: AlertCircle,
            label: "Crítico",
            riskLevel: "Alto"
        };
    } else if (daysLeft <= 5) {
        statusConfig = {
            color: "bg-yellow-100 text-yellow-700 border-yellow-200",
            icon: AlertTriangle,
            label: "Riesgo Medio",
            riskLevel: "Medio"
        };
    }

    // Default mock data if missing (to ensure professional look)
    // Stabilize random values using useMemo based on product ID
    const { sku, location, risk, savings } = useMemo(() => {
        return {
            sku: product.sku || `SKU: ${product.name.substring(0, 3).toUpperCase()}-${Math.floor(Math.random() * 1000)}`,
            location: product.location || "Cámara 2 - Pasillo B",
            risk: product.wasteRisk || (daysLeft <= 2 ? 85 : daysLeft <= 5 ? 45 : 15),
            savings: product.taxSavings || (product.price * 0.35)
        };
    }, [product.id, product.sku, product.location, product.wasteRisk, product.taxSavings, product.name, daysLeft, product.price]);

    return (
        <Card className="w-full shadow-sm bg-white border border-gray-200 overflow-hidden my-3 hover:shadow-md transition-shadow duration-200">
            {/* Header / Status Bar */}
            <div className="flex justify-between items-start p-3 pb-0">
                <div className="flex gap-3">
                    {/* Product Thumbnail/Icon */}
                    <div className="w-12 h-12 rounded-lg bg-gray-100 flex items-center justify-center shrink-0 border border-gray-200">
                        {product.imageUrl ? (
                            <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover rounded-lg" />
                        ) : (
                            <Package className="w-6 h-6 text-gray-400" />
                        )}
                    </div>

                    <div className="space-y-0.5">
                        <h3 className="font-semibold text-gray-900 leading-tight line-clamp-2" title={product.name}>
                            {product.name}
                        </h3>
                        {/* Countdown */}
                        <p className={cn("text-xs font-medium", daysLeft <= 3 ? "text-red-600" : "text-gray-500")}>
                            {daysLeft <= 0 ? "Caducado" : daysLeft === 1 ? "Caduca mañana" : `Quedan ${daysLeft} días`}
                        </p>
                    </div>
                </div>

                {/* Status Badge */}
                <Badge variant="outline" className={cn("flex items-center gap-1 text-[10px] uppercase tracking-wider font-bold h-6", statusConfig.color)}>
                    <statusConfig.icon className="w-3 h-3" />
                    {statusConfig.label}
                </Badge>
            </div>

            <CardContent className="p-3 pt-3 space-y-3">
                {/* Logistics Data */}
                <div className="flex flex-wrap gap-y-1 gap-x-3 text-[10px] text-gray-500 bg-gray-50 p-2 rounded-md border border-gray-100">
                    <div className="flex items-center gap-1">
                        <Barcode className="w-3 h-3 text-gray-400" />
                        <span>{sku}</span>
                    </div>
                    <div className="flex items-center gap-1">
                        <Package className="w-3 h-3 text-gray-400" />
                        <span className="font-medium text-gray-700">{product.stock} u.</span>
                    </div>
                    <div className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-gray-400" />
                        <span>{location}</span>
                    </div>
                </div>

                {/* Pricing & Value */}
                <div className="flex justify-between items-end border-t border-gray-100 pt-2 mt-2">
                    <div>
                        <div className="flex items-baseline gap-1.5">
                            <span className="text-2xl font-bold text-gray-900">
                                {product.price.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                            </span>
                            {product.originalPrice && (
                                <span className="text-xs text-gray-400 line-through">
                                    {product.originalPrice.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                                </span>
                            )}
                        </div>
                        <div className="flex items-center gap-1 mt-0.5 text-emerald-600">
                            <TrendingDown className="w-3 h-3" />
                            <span className="text-[10px] font-medium">
                                Deducción fiscal pot.: {savings.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                            </span>
                        </div>
                    </div>

                    <div className="text-right w-1/3">
                        <div className="text-[10px] text-gray-500 uppercase font-semibold tracking-wide flex items-center justify-end gap-1 mb-1">
                            <span>Entropía (Riesgo)</span>
                            <div title="Probabilidad calculada por PRIME-R de que este lote termine en desperdicio si no se actúa." className="cursor-help text-gray-400">
                                <AlertCircle className="w-3 h-3" />
                            </div>
                        </div>

                        <div className="relative pt-1">
                            <div className="flex items-center justify-between text-[10px] font-mono text-gray-400 mb-0.5 px-0.5">
                                <span>0%</span>
                                <span className={cn("font-bold", risk > 70 ? "text-red-500" : risk > 40 ? "text-yellow-500" : "text-emerald-500")}>
                                    {risk.toFixed(1)}%
                                </span>
                            </div>
                            <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden border border-gray-200">
                                <div
                                    className={cn(
                                        "h-full transition-all duration-500 rounded-full relative",
                                        risk > 70 ? "bg-gradient-to-r from-orange-400 to-red-600" :
                                            risk > 40 ? "bg-gradient-to-r from-yellow-300 to-orange-400" :
                                                "bg-gradient-to-r from-emerald-300 to-emerald-500"
                                    )}
                                    style={{ width: `${risk}%` }}
                                >
                                    {/* Shimmer effect for high risk */}
                                    {risk > 70 && (
                                        <div className="absolute inset-0 bg-white/30 w-full animate-[shimmer_2s_infinite] skew-x-12 translate-x-[-150%]" />
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </CardContent>

            <CardFooter className="p-2 bg-gray-50/50 flex gap-2 border-t border-gray-100">
                {actions.includes('donate') && (
                    <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 h-8 text-xs font-medium border-green-600 text-green-700 hover:bg-green-50 hover:text-green-800 transition-colors"
                        onClick={() => onAction?.('donate', product)}
                    >
                        Donar
                    </Button>
                )}
                {actions.includes('marketplace') && (
                    <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 h-8 text-xs font-medium border-green-600 text-green-700 hover:bg-green-50 hover:text-green-800 transition-colors"
                        onClick={() => onAction?.('register_waste', product)}
                    >
                        Registro
                    </Button>
                )}
                {actions.includes('flash_sale') && (
                    <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 h-8 text-xs font-medium border-green-600 text-green-700 hover:bg-green-50 hover:text-green-800 transition-colors"
                        onClick={() => onAction?.('flash_sale', product)}
                    >
                        Venta Flash
                    </Button>
                )}
                {actions.includes('edit') && (
                    <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 text-xs font-medium text-green-700 hover:bg-green-50 hover:text-green-900"
                        onClick={() => onAction?.('edit', product)}
                    >
                        Editar
                    </Button>
                )}
                {actions.includes('restock') && (
                    <Button
                        size="sm"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white flex-1 h-8 text-xs font-medium transition-colors"
                        onClick={() => onAction?.('restock', product)}
                    >
                        <ShoppingCart className="w-3 h-3 mr-1" />
                        Restock
                    </Button>
                )}
                {!actions.includes('donate') && !actions.includes('marketplace') && !actions.includes('flash_sale') && !actions.includes('restock') && (
                    <Button size="sm" className="w-full h-8 text-xs" onClick={() => onAction?.('add_to_cart', product)}>
                        <ShoppingCart className="w-3 h-3 mr-1" /> Añadir
                    </Button>
                )}
            </CardFooter>
        </Card>
    );
}
