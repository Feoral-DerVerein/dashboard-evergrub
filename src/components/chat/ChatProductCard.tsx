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
    actions?: ('view' | 'donate' | 'marketplace' | 'register_waste' | 'flash_sale' | 'edit' | 'restock' | 'relocate')[];
}

export function ChatProductCard({ product, onAction, actions = ['relocate', 'donate', 'register_waste', 'flash_sale'] }: ChatProductCardProps) {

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
            location: product.location || "Sección general",
            risk: product.wasteRisk || (daysLeft <= 2 ? 85 : daysLeft <= 5 ? 45 : 15),
            savings: product.taxSavings || (product.price * 0.35)
        };
    }, [product.id, product.sku, product.location, product.wasteRisk, product.taxSavings, product.name, daysLeft, product.price]);

    return (
        <Card className="w-full shadow-sm bg-white border border-gray-200 overflow-hidden my-3 hover:shadow-md transition-shadow duration-200">
            {/* Header / Status Bar */}
            <div className="flex justify-between items-start p-3 pb-0">
                <div className="flex gap-3">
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
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 bg-slate-50/80 px-3 py-2.5 rounded-xl border border-slate-100">
                    <div className="flex items-center gap-1.5">
                        <Barcode className="w-4 h-4 text-slate-400 stroke-[1.5]" />
                        <span className="font-medium text-slate-600">{sku}</span>
                    </div>
                    <div className="flex items-center gap-1.5 border-l border-slate-200 pl-4">
                        <Package className="w-4 h-4 text-slate-400 stroke-[1.5]" />
                        <span className="font-semibold text-slate-700">{product.stock} u.</span>
                    </div>
                    <div className="flex items-center gap-1.5 border-l border-slate-200 pl-4">
                        <MapPin className="w-4 h-4 text-slate-400 stroke-[1.5]" />
                        <span className="font-medium text-slate-600">{location}</span>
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
                </div>
            </CardContent>

            <CardFooter className="p-2 bg-gray-50/50 flex gap-2 border-t border-gray-100">
                {actions.includes('relocate') && (
                    <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 h-8 text-[10px] px-1 font-medium border-emerald-600 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800 transition-colors"
                        onClick={() => onAction?.('relocate', product)}
                    >
                        Reubicación
                    </Button>
                )}
                {actions.includes('donate') && (
                    <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 h-8 text-xs font-medium border-emerald-600 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800 transition-colors"
                        onClick={() => onAction?.('donate', product)}
                    >
                        Donar
                    </Button>
                )}
                {actions.includes('register_waste') && (
                    <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 h-8 text-xs font-medium border-emerald-600 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800 transition-colors"
                        onClick={() => onAction?.('register_waste', product)}
                    >
                        Merma
                    </Button>
                )}
                {actions.includes('flash_sale') && (
                    <Button
                        size="sm"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white flex-1 h-8 text-xs font-medium transition-colors"
                        onClick={() => onAction?.('flash_sale', product)}
                    >
                        Venta Flash
                    </Button>
                )}
            </CardFooter>
        </Card>
    );
}
