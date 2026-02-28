import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
    Truck, MapPin, AlertCircle, CheckCircle2, Clock,
    ArrowRight, Package, Zap, Navigation
} from "lucide-react";
import { toast } from "sonner";
import { db } from "@/lib/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";

// ── Nearby branches data (simulated — in production: geolocation + Firestore) ──

interface Sucursal {
    id: string;
    nombre: string;
    distancia: string;   // km
    tiempo: string;      // minutes logistics estimate
    stockNecesario: number;
    alerta: boolean;
    direccion: string;
    prioridad: "alta" | "media" | "baja";
}

const SUCURSALES: Sucursal[] = [
    {
        id: "bcn-gracia",
        nombre: "Ametller Origen · Gràcia",
        distancia: "2.3 km",
        tiempo: "15 min",
        stockNecesario: 40,
        alerta: true,
        direccion: "C/ Gran de Gràcia 156, Barcelona",
        prioridad: "alta",
    },
    {
        id: "bcn-eixample",
        nombre: "Ametller Origen · Eixample",
        distancia: "3.7 km",
        tiempo: "20 min",
        stockNecesario: 25,
        alerta: true,
        direccion: "C/ Consell de Cent 312, Barcelona",
        prioridad: "alta",
    },
    {
        id: "bcn-sagrada",
        nombre: "Ametller Origen · Sagrada Família",
        distancia: "5.1 km",
        tiempo: "28 min",
        stockNecesario: 15,
        alerta: false,
        direccion: "Av. Gaudí 62, Barcelona",
        prioridad: "media",
    },
    {
        id: "bcn-sarria",
        nombre: "Ametller Origen · Sarrià",
        distancia: "6.8 km",
        tiempo: "35 min",
        stockNecesario: 0,
        alerta: false,
        direccion: "C/ Major de Sarrià 89, Barcelona",
        prioridad: "baja",
    },
    {
        id: "bcn-poblenou",
        nombre: "Ametller Origen · Poblenou",
        distancia: "8.2 km",
        tiempo: "40 min",
        stockNecesario: 20,
        alerta: false,
        direccion: "Rambla del Poblenou 82, Barcelona",
        prioridad: "media",
    },
];

interface OperationalRelocationModalProps {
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
        expiration_date?: string | Date | any;
    } | null;
}

const PRIORITY_CONFIG = {
    alta: { bg: "bg-red-50", border: "border-red-200", badge: "bg-red-100 text-red-700", dot: "bg-red-500", label: "Stock urgente" },
    media: { bg: "bg-amber-50", border: "border-amber-200", badge: "bg-amber-100 text-amber-700", dot: "bg-amber-400", label: "Stock bajo" },
    baja: { bg: "bg-slate-50", border: "border-slate-200", badge: "bg-slate-100 text-slate-600", dot: "bg-slate-400", label: "Stock OK" },
};

export function OperationalRelocationModal({
    open, onOpenChange, onSuccess, product
}: OperationalRelocationModalProps) {
    const { user } = useAuth();
    const [selectedBranch, setSelectedBranch] = useState<string>("");
    const [quantity, setQuantity] = useState<number>(0);
    const [notes, setNotes] = useState<string>("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (open && product) {
            setQuantity(Math.min(product.quantity || 1, 20));
            setSelectedBranch("");
            setNotes("");
        }
    }, [open, product]);

    const branch = SUCURSALES.find(s => s.id === selectedBranch);
    const alertBranches = SUCURSALES.filter(s => s.alerta);

    const handleConfirm = async () => {
        if (!product || !selectedBranch || quantity <= 0) return;
        setIsSubmitting(true);
        try {
            // Register in waste_logs collection (reubicacion type)
            await addDoc(collection(db, "waste_logs"), {
                tenant_id: user?.uid || "demo-user",
                product_id: product.id || "",
                product_name: product.product_name,
                sku: product.sku || "",
                lot: product.lot || "",
                location: product.location || "",
                kg: quantity * 0.5,           // rough weight estimate
                quantity,
                type: "reubicacion",
                destino: branch?.nombre || selectedBranch,
                destino_id: selectedBranch,
                direccion_destino: branch?.direccion || "",
                distancia_km: branch?.distancia || "",
                tiempo_logistica: branch?.tiempo || "",
                expiration_date: product.expiration_date || null,
                notes: notes || null,
                value_eur: product.price ? product.price * quantity : 0,
                created_at: new Date().toISOString(),
                timestamp: serverTimestamp(),
                status: "completed",
            });

            toast.success("Reubicación registrada", {
                description: `${quantity} uds de ${product.product_name} → ${branch?.nombre}. Anotado en Registro de Pérdidas, Mermas y Reubicación.`
            });
            if (onSuccess) onSuccess(quantity);
            onOpenChange(false);
        } catch (err) {
            console.error("Relocation error:", err);
            toast.error("Error al registrar la reubicación.");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!product) return null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[560px] p-0 overflow-hidden border-none shadow-2xl max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="bg-gradient-to-br from-blue-600 to-indigo-700 px-6 py-7 text-white">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-black flex items-center gap-3 text-white tracking-tight">
                            <div className="bg-white/20 p-2 rounded-xl backdrop-blur-sm">
                                <Truck className="w-5 h-5 text-white" />
                            </div>
                            Reubicación entre Sucursales
                        </DialogTitle>
                        <DialogDescription className="text-blue-100 text-sm font-medium mt-1">
                            Envía stock a una tienda cercana que lo necesite.
                        </DialogDescription>
                    </DialogHeader>
                </div>

                <div className="p-6 space-y-5">
                    {/* Product summary */}
                    <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-100 rounded-xl">
                                <Package className="w-4 h-4 text-blue-700" />
                            </div>
                            <div>
                                <p className="font-bold text-slate-900 leading-tight">{product.product_name}</p>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    {product.sku && <span className="mr-2">SKU: {product.sku}</span>}
                                    {product.quantity !== undefined && <span>Stock disponible: <strong>{product.quantity} uds.</strong></span>}
                                    {product.expiration_date && <span className="ml-2 text-amber-600 font-semibold">· Cad. {
                                        product.expiration_date instanceof Date
                                            ? product.expiration_date.toLocaleDateString()
                                            : (product.expiration_date as any)?.toDate
                                                ? (product.expiration_date as any).toDate().toLocaleDateString()
                                                : String(product.expiration_date)
                                    }</span>}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Alert: branches that need this product */}
                    {alertBranches.length > 0 && (
                        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                            <div className="flex items-center gap-2 mb-2">
                                <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
                                <p className="text-xs font-bold text-amber-800 uppercase tracking-wide">
                                    {alertBranches.length} sucursal{alertBranches.length > 1 ? "es" : ""} con stock urgente
                                </p>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {alertBranches.map(s => (
                                    <button
                                        key={s.id}
                                        onClick={() => setSelectedBranch(s.id)}
                                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border transition-all ${selectedBranch === s.id
                                            ? "bg-amber-600 text-white border-amber-600"
                                            : "bg-white text-amber-700 border-amber-300 hover:bg-amber-100"
                                            }`}
                                    >
                                        {s.nombre.replace("Ametller Origen · ", "")} · {s.distancia}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Branch list */}
                    <div className="space-y-2">
                        <Label className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">
                            Sucursal de Destino
                        </Label>
                        <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                            {SUCURSALES.map(s => {
                                const cfg = PRIORITY_CONFIG[s.prioridad];
                                const isSelected = selectedBranch === s.id;
                                return (
                                    <button
                                        key={s.id}
                                        onClick={() => setSelectedBranch(s.id)}
                                        className={`w-full text-left rounded-xl border p-3 transition-all duration-200 ${isSelected
                                            ? "border-blue-400 bg-blue-50 ring-2 ring-blue-300"
                                            : `${cfg.bg} ${cfg.border} hover:ring-1 hover:ring-blue-200`
                                            }`}
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="flex items-start gap-2.5">
                                                {/* Selection indicator */}
                                                <div className={`w-4 h-4 mt-0.5 rounded-full border-2 shrink-0 flex items-center justify-center transition-all ${isSelected ? "border-blue-500 bg-blue-500" : "border-slate-300"
                                                    }`}>
                                                    {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <p className="text-sm font-bold text-slate-900 leading-tight">{s.nombre}</p>
                                                        {s.alerta && (
                                                            <span className="text-[10px] font-bold bg-red-100 text-red-700 px-1.5 py-0.5 rounded-full">
                                                                ⚡ Urgente
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                                                        <MapPin className="h-2.5 w-2.5 shrink-0" />
                                                        {s.direccion}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="text-right shrink-0">
                                                <div className="flex items-center gap-1 text-slate-600 text-xs font-semibold justify-end">
                                                    <Navigation className="h-3 w-3" />
                                                    {s.distancia}
                                                </div>
                                                <div className="flex items-center gap-1 text-slate-400 text-[11px] justify-end mt-0.5">
                                                    <Clock className="h-2.5 w-2.5" />
                                                    {s.tiempo}
                                                </div>
                                                {s.stockNecesario > 0 && (
                                                    <span className={`mt-1 inline-block text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${cfg.badge}`}>
                                                        Necesita ~{s.stockNecesario} uds.
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Selected branch summary */}
                    {branch && (
                        <div className="flex items-center gap-2 p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-sm font-medium">
                            <Zap className="h-4 w-4 text-blue-600 shrink-0" />
                            <span>
                                Envío a <strong>{branch.nombre}</strong> · {branch.distancia} · ~{branch.tiempo}
                            </span>
                            <ArrowRight className="h-4 w-4 text-blue-400 ml-auto shrink-0" />
                        </div>
                    )}

                    {/* Quantity + notes */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="rel-qty" className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">
                                Cantidad (uds.)
                            </Label>
                            <div className="relative">
                                <Input
                                    id="rel-qty"
                                    type="number"
                                    min={1}
                                    max={product.quantity || 999}
                                    className="h-11 bg-white border-slate-200 rounded-xl font-bold text-slate-900 pr-14"
                                    value={quantity}
                                    onChange={e => setQuantity(Number(e.target.value))}
                                />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 uppercase">
                                    / {product.quantity ?? "∞"}
                                </span>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">
                                Motivo logístico
                            </Label>
                            <Select
                                defaultValue="exceso_stock"
                                onValueChange={v => setNotes(prev => `[${v}] ${prev || ""}`)}
                            >
                                <SelectTrigger className="h-11 bg-white border-slate-200 rounded-xl font-medium text-slate-900">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl border-slate-200">
                                    <SelectItem value="exceso_stock">Exceso de stock</SelectItem>
                                    <SelectItem value="proxima_caducidad">Próxima caducidad</SelectItem>
                                    <SelectItem value="demanda_baja">Demanda local baja</SelectItem>
                                    <SelectItem value="pedido_erroneo">Pedido erróneo</SelectItem>
                                    <SelectItem value="reequilibrio">Reequilibrio de red</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="rel-notes" className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">
                            Notas adicionales (opcional)
                        </Label>
                        <Textarea
                            id="rel-notes"
                            placeholder="Instrucciones especiales de manipulación, temperatura, etc."
                            className="bg-white border-slate-200 rounded-xl text-sm resize-none"
                            rows={2}
                            value={notes}
                            onChange={e => setNotes(e.target.value)}
                        />
                    </div>

                    {/* Legal note */}
                    <p className="text-[10px] text-slate-400 flex items-start gap-1.5 leading-snug">
                        <AlertCircle className="h-3 w-3 shrink-0 mt-0.5 text-blue-400" />
                        Este movimiento se registrará en <strong>Registro de Pérdidas, Mermas y Reubicación</strong> según el Art. 18 de la Ley 1/2025 y puede consultarse desde la página <em>Legal</em>.
                    </p>
                </div>

                <DialogFooter className="p-5 bg-slate-50 border-t border-slate-100 sm:justify-between items-center gap-4">
                    <Button
                        variant="ghost"
                        onClick={() => onOpenChange(false)}
                        className="font-bold text-slate-500 hover:text-slate-900"
                    >
                        Cancelar
                    </Button>
                    <Button
                        onClick={handleConfirm}
                        disabled={isSubmitting || !selectedBranch || quantity <= 0}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-black px-7 h-11 rounded-xl shadow-lg shadow-blue-200 transition-all active:scale-95 flex items-center gap-2"
                    >
                        {isSubmitting ? "Registrando..." : (
                            <>
                                <CheckCircle2 className="w-4 h-4" />
                                Confirmar Reubicación
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
