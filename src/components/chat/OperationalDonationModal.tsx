import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Heart, MapPin, Calendar, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { donationService } from "@/services/donationService";
import { useAuth } from "@/context/AuthContext";

interface OperationalDonationModalProps {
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
        deductible?: number;
        expiration_date?: string | Date | any;
    } | null;
}

const NGOS = [
    { id: "el-palet", name: "El Palet de Lleida" },
];

export function OperationalDonationModal({ open, onOpenChange, onSuccess, product }: OperationalDonationModalProps) {
    const [quantity, setQuantity] = useState<number>(0);
    const [selectedNGO, setSelectedNGO] = useState<string>(NGOS[0].id);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const { user } = useAuth();

    useEffect(() => {
        if (open && product) {
            setQuantity(product.quantity || 1);
        }
    }, [open, product]);

    const handleConfirm = async () => {
        if (!product) return;
        setIsSubmitting(true);

        try {
            // Record the donation in the "Registros de Donación" history
            const donation = await donationService.createProposal({
                product_id: Number(product.id) || 0,
                quantity: quantity,
                ngo: NGOS.find(n => n.id === selectedNGO)?.name || "Pendiente",
                expiration_date: product.expiration_date,
                value_eur: product.price ? product.price * (quantity / (product.quantity || 1)) : 0,
                observations: `Lote: ${product.lot} | Ubicación: ${product.location}`
            }, user?.uid || 'demo-user');

            // Mark as completed immediately so it shows up in "Registro de Donaciones"
            await donationService.markAsReady(donation.id);

            toast.success("Donación Registrada", {
                description: `${quantity} uds de ${product.product_name} guardadas en el historial de cumplimiento.`
            });
            if (onSuccess) onSuccess(quantity);
            onOpenChange(false);
        } catch (error) {
            console.error("Donation recording failed:", error);
            toast.error("Error al registrar la donación en el historial.");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!product) return null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[480px] p-0 overflow-hidden border-none shadow-2xl">
                <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 px-6 py-8 text-white">
                    <DialogHeader>
                        <DialogTitle className="text-2xl font-black flex items-center gap-3 text-white tracking-tight">
                            <div className="bg-white/20 p-2 rounded-xl backdrop-blur-sm">
                                <Heart className="w-6 h-6 fill-white" />
                            </div>
                            Confirmar Donación
                        </DialogTitle>
                        <DialogDescription className="text-emerald-100 text-sm font-medium mt-1">
                            Valida los detalles para completar la entrega a la organización benéfica.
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
                                {product.expiration_date && (
                                    <>
                                        <span className="text-slate-300">•</span>
                                        <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 uppercase">
                                            <Calendar className="w-3 h-3" />
                                            {product.expiration_date instanceof Date
                                                ? product.expiration_date.toLocaleDateString()
                                                : (product.expiration_date as any)?.toDate
                                                    ? (product.expiration_date as any).toDate().toLocaleDateString()
                                                    : String(product.expiration_date)}
                                        </span>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-5">
                        <div className="space-y-2">
                            <Label htmlFor="ngo" className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">Organización Receptora</Label>
                            <Select value={selectedNGO} onValueChange={setSelectedNGO}>
                                <SelectTrigger id="ngo" className="h-12 bg-white border-slate-200 rounded-xl focus:ring-emerald-500 font-bold text-slate-900">
                                    <SelectValue placeholder="Seleccionar ONG" />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl border-slate-200">
                                    {NGOS.map(ngo => (
                                        <SelectItem key={ngo.id} value={ngo.id} className="font-medium focus:bg-emerald-50 focus:text-emerald-700">
                                            {ngo.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="quantity" className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">Cantidad a Donar (Unidades)</Label>
                            <div className="relative">
                                <Input
                                    id="quantity"
                                    type="number"
                                    className="h-12 bg-white border-slate-200 rounded-xl focus:ring-emerald-500 text-lg font-black text-slate-900 pr-16"
                                    value={quantity}
                                    onChange={(e) => setQuantity(Number(e.target.value))}
                                />
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 uppercase tracking-wide">
                                    Máx: {product.quantity || 0}
                                </div>
                            </div>
                        </div>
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
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-black px-8 h-12 rounded-xl shadow-lg shadow-emerald-200 transition-all active:scale-95 flex items-center gap-2"
                    >
                        {isSubmitting ? "Procesando..." : (
                            <>
                                <CheckCircle2 className="w-5 h-5" />
                                Confirmar Donación
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog >
    );
}
