import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MapPin, Clock, RefreshCw, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AuditRoute } from '@/services/smartAuditService';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { UpdateExpiryDialog } from './UpdateExpiryDialog';
import { Product } from '@/types/product.types';
import { productService } from '@/services/productService';
import { toast } from 'sonner';

interface ChatAuditRouteCardProps {
    data: AuditRoute;
}

export function ChatAuditRouteCard({ data }: ChatAuditRouteCardProps) {
    const [activeStopIndex, setActiveStopIndex] = React.useState(0);
    const [selectedProduct, setSelectedProduct] = React.useState<Product | null>(null);
    const [isDialogOpen, setIsDialogOpen] = React.useState(false);
    const [rotatedProductIds, setRotatedProductIds] = React.useState<Set<string>>(new Set());

    const activeStop = data.stops[activeStopIndex];

    const getPriorityColor = (p: string) => {
        switch (p) {
            case 'high': return 'bg-red-100 text-red-700 border-red-200';
            case 'medium': return 'bg-orange-100 text-orange-700 border-orange-200';
            default: return 'bg-slate-100 text-slate-700 border-slate-200';
        }
    };

    const handleProductClick = (product: Product) => {
        setSelectedProduct(product);
        setIsDialogOpen(true);
    };

    const handleRotationConfirm = async (data: { productId: string | number, newExpiryDate: string, soldOutPrevious: boolean, newStock?: number }) => {
        try {
            const updates: Partial<Product> = {
                expirationDate: data.newExpiryDate,
                ...(data.newStock !== undefined && { quantity: data.newStock })
            };

            await productService.updateProduct(data.productId, updates);

            toast.success("Producto rotado exitosamente");
            setIsDialogOpen(false);

        } catch (error) {
            console.error(error);
            toast.error("Error al actualizar producto");
        }
    };

    return (
        <Card className="w-full max-w-md shadow-md border-0 bg-white/95 backdrop-blur overflow-hidden">
            <CardHeader className="bg-slate-50/50 pb-3 border-b">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-primary" />
                        Ruta de Auditoría
                    </CardTitle>
                    <Badge variant="outline" className="text-xs">
                        {data.totalProducts} ítems / {data.totalStops} paradas
                    </Badge>
                </div>
            </CardHeader>

            <CardContent className="p-0">
                {/* Stepper Header */}
                <div className="flex overflow-x-auto p-2 gap-2 border-b bg-slate-50/30 scrollbar-hide">
                    {data.stops.map((stop, idx) => (
                        <button
                            key={idx}
                            onClick={() => setActiveStopIndex(idx)}
                            className={cn(
                                "flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-all border",
                                activeStopIndex === idx
                                    ? "bg-primary text-primary-foreground border-primary shadow-sm"
                                    : "bg-white text-muted-foreground border-transparent hover:bg-slate-100"
                            )}
                        >
                            {idx + 1}. {stop.locationName}
                        </button>
                    ))}
                </div>

                {/* Active Stop Content */}
                <div className="p-4 min-h-[300px]">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-bold text-lg">{activeStop.locationName}</h3>
                        <div className={cn("px-2 py-0.5 rounded text-xs border uppercase tracking-wider", getPriorityColor(activeStop.priority))}>
                            Prioridad {activeStop.priority === 'high' ? 'Alta' : activeStop.priority === 'medium' ? 'Media' : 'Baja'}
                        </div>
                    </div>

                    <ScrollArea className="h-[240px] pr-4">
                        <div className="space-y-3">
                            {activeStop.products.map((product) => {
                                const expDate = product.expiration_date ? new Date(product.expiration_date) : null;
                                const isExpired = expDate && expDate < new Date();
                                const isCritical = expDate && expDate < new Date(Date.now() + 3 * 24 * 3600 * 1000);
                                const isRotated = rotatedProductIds.has(product.id!);

                                return (
                                    <div
                                        key={product.id}
                                        onClick={() => handleProductClick(product)}
                                        className={cn(
                                            "group flex items-start gap-3 p-3 rounded-lg border transition-all cursor-pointer active:scale-95",
                                            isRotated
                                                ? "bg-emerald-50 border-emerald-200 hover:bg-emerald-100/50"
                                                : "bg-card hover:bg-accent/5"
                                        )}
                                    >
                                        <div className={cn(
                                            "mt-1 h-2 w-2 rounded-full transition-colors",
                                            isRotated
                                                ? "bg-emerald-500 scale-125"
                                                : "bg-slate-300 group-hover:bg-primary"
                                        )} />
                                        <div className="flex-1 space-y-1">
                                            <p className={cn("text-sm font-medium leading-none", isRotated && "text-emerald-900")}>
                                                {product.name}
                                            </p>
                                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                <span className={cn("font-mono px-1 rounded", isRotated ? "bg-emerald-100 text-emerald-700" : "bg-slate-100")}>
                                                    Stock: {product.quantity}
                                                </span>
                                                {product.shelf && <span>• Estante: {product.shelf}</span>}
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            {isRotated ? (
                                                <div className="text-xs font-bold text-emerald-600 flex items-center gap-1 justify-end">
                                                    <CheckCircle2 className="h-3 w-3" />
                                                    <span>Auditado</span>
                                                </div>
                                            ) : (
                                                expDate ? (
                                                    <div className={cn(
                                                        "text-xs font-semibold flex items-center gap-1 justify-end",
                                                        isExpired ? "text-red-600" : isCritical ? "text-orange-600" : "text-green-600"
                                                    )}>
                                                        <Clock className="h-3 w-3" />
                                                        {format(expDate, "d MMM", { locale: es })}
                                                    </div>
                                                ) : (
                                                    <span className="text-xs text-muted-foreground">--</span>
                                                )
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </ScrollArea>

                    <div className="mt-4 flex justify-between items-center pt-2 border-t">
                        <p className="text-xs text-muted-foreground">
                            {activeStopIndex + 1} de {data.totalStops} zonas
                        </p>
                        <Button
                            size="sm"
                            className="gap-2"
                            onClick={() => {
                                if (activeStopIndex < data.stops.length - 1) {
                                    setActiveStopIndex(prev => prev + 1);
                                } else {
                                    // TODO: Emit completion event
                                }
                            }}
                            disabled={activeStopIndex >= data.stops.length - 1}
                        >
                            Siguiente Zona <ChevronRight className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            </CardContent>

            <UpdateExpiryDialog
                open={isDialogOpen}
                onOpenChange={setIsDialogOpen}
                product={selectedProduct}
                onConfirm={handleRotationConfirm}
            />
        </Card>
    );
};
