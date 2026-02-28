import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Trash2, MapPin, Calendar, CheckCircle2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { complianceService } from "@/services/complianceService";
import { useAuth } from "@/context/AuthContext";

interface OperationalWasteModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSuccess?: (quantity: number) => void;
    product: {
        id?: string | number;
        product_name: string;
        sku?: string;
        lot?: string;
        location?: string;
        quantity?: number;
        price?: number;
    } | null;
}

const REASONS = [
    { id: "caducidad", name: "Caducidad / Fecha Vencida" },
    { id: "rotura", name: "Rotura / Daño Físico" },
    { id: "calidad", name: "Calidad / Estado No Apto" },
    { id: "exceso", name: "Exceso de Stock / No Vendido" },
    { id: "frio", name: "Rotura Cadena de Frío" }
];

const DESTINATIONS = [
    { id: "biogas", name: "Transformación (Zumos, Mermeladas)" },
    { id: "animal_feed", name: "Alimentación Animal" },
    { id: "compost", name: "Compostaje / Uso Industrial" },
    { id: "gestor", name: "Gestión de Residuos (Vertedero)" }
];

export function OperationalWasteModal({ open, onOpenChange, onSuccess, product }: OperationalWasteModalProps) {
    const [quantity, setQuantity] = useState<number>(0);
    const [reason, setReason] = useState<string>(REASONS[0].id);
    const [destination, setDestination] = useState<string>(DESTINATIONS[0].id);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const { user } = useAuth();

    useEffect(() => {
        if (open && product) {
            setQuantity(product.quantity || 1);
        }
    }, [open, product]);

    const handleConfirm = async () => {
        if (!product || !user) return;
        setIsSubmitting(true);

        try {
            // Record the waste in the "Registro de Pérdidas y Mermas" globally
            await complianceService.addWasteEntry({
                tenant_id: user.uid,
                date: new Date().toISOString().split('T')[0],
                product: product.product_name,
                kg: quantity.toString(),
                reason: reason,
                destination: destination
            });

            // Call onSuccess before closing
            onSuccess?.(quantity);

            toast.success("Merma registrada correctamente");
            onOpenChange(false);
        } catch (error) {
            console.error(error);
            toast.error("Error al registrar merma");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!product) return null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[480px] p-0 overflow-hidden border-none shadow-2xl">
                <div className="bg-gradient-to-br from-slate-600 to-slate-700 px-6 py-8 text-white">
                    <DialogHeader>
                        <DialogTitle className="text-2xl font-black flex items-center gap-3 text-white tracking-tight">
                            <div className="bg-white/20 p-2 rounded-xl backdrop-blur-sm">
                                <Trash2 className="w-6 h-6 fill-white" />
                            </div>
                            Registro de Pérdida o Merma
                        </DialogTitle>
                        <DialogDescription className="text-slate-100 text-sm font-medium mt-1">
                            Obligación de medición interna (Ley 1/2025). Registra el destino final del producto.
                        </DialogDescription>
                    </DialogHeader>
                </div>

                <div className="p-6 space-y-6">
                    {/* Product Summary Card */}
                    <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex flex-col items-center text-center">
                        <div className="w-full">
                            <h4 className="font-extrabold text-slate-900 text-lg truncate tracking-tight">{product.product_name}</h4>
                            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 mt-1">
                                <span className="flex items-center gap-1 text-[11px] font-bold text-slate-500 uppercase">
                                    <MapPin className="w-3 h-3" /> {product.location || 'Pasillo B'}
                                </span>
                                <span className="text-slate-300">•</span>
                                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                                    {product.sku || 'SKU-TEMP'}
                                </span>
                                <span className="text-slate-300">•</span>
                                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                                    LOTE: {product.lot || 'L-782'}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2 col-span-2">
                            <Label htmlFor="reason" className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">Motivo de la Pérdida</Label>
                            <Select value={reason} onValueChange={setReason}>
                                <SelectTrigger id="reason" className="h-12 bg-white border-slate-200 rounded-xl focus:ring-slate-500 font-bold text-slate-900">
                                    <SelectValue placeholder="Seleccionar motivo" />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl border-slate-200">
                                    {REASONS.map(r => (
                                        <SelectItem key={r.id} value={r.id} className="font-medium focus:bg-slate-50 focus:text-slate-700">
                                            {r.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2 col-span-2">
                            <Label htmlFor="destination" className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">Destino Final (Jerárquico)</Label>
                            <Select value={destination} onValueChange={setDestination}>
                                <SelectTrigger id="destination" className="h-12 bg-white border-slate-200 rounded-xl focus:ring-slate-500 font-bold text-slate-900">
                                    <SelectValue placeholder="Seleccionar destino" />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl border-slate-200">
                                    {DESTINATIONS.map(d => (
                                        <SelectItem key={d.id} value={d.id} className="font-medium focus:bg-slate-50 focus:text-slate-700">
                                            {d.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2 col-span-2">
                            <Label htmlFor="quantity" className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">Cantidad a Registrar (Kg/Uds)</Label>
                            <div className="relative">
                                <Input
                                    id="quantity"
                                    type="number"
                                    className="h-12 bg-white border-slate-200 rounded-xl focus:ring-slate-500 text-lg font-black text-slate-900 pr-16"
                                    value={quantity}
                                    onChange={(e) => setQuantity(Number(e.target.value))}
                                />
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 uppercase tracking-wide">
                                    Disponibles: {product.quantity || 0}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-slate-500/10 p-3 rounded-xl flex gap-3 items-start border border-slate-200/30 backdrop-blur-sm">
                        <AlertTriangle className="w-5 h-5 text-slate-600 shrink-0 mt-0.5" />
                        <p className="text-[11px] text-slate-800 font-medium leading-relaxed">
                            Este registro es obligatorio para cumplir con el <strong>Art. 6 de la Ley 1/2025</strong> sobre la jerarquía de prioridades y el seguimiento interno de pérdidas alimentarias.
                        </p>
                    </div>
                </div>

                <DialogFooter className="p-6 bg-slate-50 border-t border-slate-100 sm:justify-between items-center gap-4">
                    <Button
                        variant="ghost"
                        onClick={() => onOpenChange(false)}
                        className="font-bold text-slate-500 hover:text-slate-900 transition-colors"
                    >
                        Cancelar
                    </Button>
                    <Button
                        onClick={handleConfirm}
                        disabled={isSubmitting || quantity <= 0}
                        className="bg-slate-600 hover:bg-slate-700 text-white font-black px-8 h-12 rounded-xl shadow-lg shadow-slate-200 transition-all active:scale-95 flex items-center gap-2"
                    >
                        {isSubmitting ? "Registrando..." : (
                            <>
                                <CheckCircle2 className="w-5 h-5" />
                                Registrar Pérdida
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog >
    );
}
