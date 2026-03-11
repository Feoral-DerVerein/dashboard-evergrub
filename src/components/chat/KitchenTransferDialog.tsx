import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ChefHat, Check, Package } from "lucide-react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { toast } from "sonner";

interface KitchenTransferDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    product: any | null;
    userId?: string;
    onSuccess?: () => void;
}

const USE_CASES = [
    { id: 'prep', label: '🍳 Preparación culiniaria', desc: 'Para cocinar o transformar en otro producto' },
    { id: 'sample', label: '🧪 Muestra / Degustación', desc: 'Para catas o muestras al cliente' },
    { id: 'staff', label: '👥 Consumo del personal', desc: 'Para uso interno del equipo' },
    { id: 'upcycle', label: '♻️ Upcycling / Transformación', desc: 'Reelaborar en nuevo producto (mermeladas, zumos, etc.)' },
];

export function KitchenTransferDialog({ open, onOpenChange, product, userId, onSuccess }: KitchenTransferDialogProps) {
    const [useCase, setUseCase] = useState('');
    const [quantity, setQuantity] = useState('');
    const [notes, setNotes] = useState('');
    const [loading, setLoading] = useState(false);
    const [done, setDone] = useState(false);

    const maxQty = product?.stock || product?.quantity || 0;

    const handleConfirm = async () => {
        if (!useCase || !quantity) return;
        setLoading(true);
        try {
            const uc = USE_CASES.find(u => u.id === useCase);
            await addDoc(collection(db, 'kitchen_transfers'), {
                userId: userId || '',
                productId: product?.id,
                productName: product?.name,
                quantity: parseInt(quantity),
                useCase: uc?.label,
                useCaseId: useCase,
                destination: 'Cocina / Consumo interno',
                notes,
                status: 'transferred',
                createdAt: serverTimestamp(),
            });
            setDone(true);
            toast.success(`👨‍🍳 ${product?.name} → ${uc?.label}: ${quantity} u. transferidas a cocina`);
            onSuccess?.();
        } catch (e) {
            toast.error('Error al registrar el traspaso a cocina');
        } finally {
            setLoading(false);
        }
    };

    const handleClose = () => {
        setUseCase('');
        setQuantity('');
        setNotes('');
        setDone(false);
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="max-w-md rounded-2xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-orange-600">
                        <ChefHat className="w-5 h-5" />
                        Transferir a Cocina
                    </DialogTitle>
                </DialogHeader>

                {done ? (
                    <div className="flex flex-col items-center gap-4 py-8">
                        <span className="flex items-center justify-center w-16 h-16 rounded-full bg-orange-100">
                            <Check className="w-8 h-8 text-orange-600" />
                        </span>
                        <p className="text-center text-gray-700 font-medium">
                            Traspaso a cocina registrado.<br />
                            <span className="text-sm text-gray-400 font-normal">Queda documentado en el historial de trazabilidad.</span>
                        </p>
                        <Button onClick={handleClose} className="bg-orange-500 hover:bg-orange-600 text-white rounded-xl">Cerrar</Button>
                    </div>
                ) : (
                    <div className="space-y-4 py-2">
                        {/* Product summary */}
                        <div className="flex items-center gap-3 p-3 bg-orange-50 rounded-xl border border-orange-100">
                            <Package className="w-5 h-5 text-orange-400 shrink-0" />
                            <div>
                                <p className="font-semibold text-sm text-gray-800">{product?.name}</p>
                                <p className="text-xs text-gray-500">{maxQty} unidades disponibles · Caduca: {
                                    product?.expiryDate
                                        ? new Date(product.expiryDate?.toDate?.() || product.expiryDate).toLocaleDateString('es-ES')
                                        : 'N/D'
                                }</p>
                            </div>
                        </div>

                        {/* Use case selection */}
                        <div className="space-y-1.5">
                            <Label className="text-sm font-medium">Destino en cocina</Label>
                            <div className="grid grid-cols-1 gap-2">
                                {USE_CASES.map(uc => (
                                    <button
                                        key={uc.id}
                                        onClick={() => setUseCase(uc.id)}
                                        className={`text-left p-3 rounded-xl border-2 transition-all ${useCase === uc.id
                                                ? 'border-orange-400 bg-orange-50'
                                                : 'border-gray-100 hover:border-orange-200 bg-white'
                                            }`}
                                    >
                                        <p className="text-sm font-medium">{uc.label}</p>
                                        <p className="text-xs text-gray-400">{uc.desc}</p>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Quantity */}
                        <div className="space-y-1.5">
                            <Label className="text-sm font-medium">Cantidad a transferir</Label>
                            <div className="flex items-center gap-2">
                                <Input
                                    type="number"
                                    min={1}
                                    max={maxQty}
                                    value={quantity}
                                    onChange={e => setQuantity(e.target.value)}
                                    placeholder={`Máx. ${maxQty}`}
                                    className="rounded-xl"
                                />
                                <Button variant="outline" size="sm" className="rounded-xl shrink-0" onClick={() => setQuantity(String(maxQty))}>
                                    Todo
                                </Button>
                            </div>
                        </div>

                        {/* Notes */}
                        <div className="space-y-1.5">
                            <Label className="text-sm font-medium">Notas de cocina (opcional)</Label>
                            <Textarea
                                value={notes}
                                onChange={e => setNotes(e.target.value)}
                                placeholder="Receta, instrucciones, responsable..."
                                className="rounded-xl text-sm"
                                rows={2}
                            />
                        </div>

                        <div className="flex gap-2 pt-2">
                            <Button variant="outline" onClick={handleClose} className="flex-1 rounded-xl">Cancelar</Button>
                            <Button
                                onClick={handleConfirm}
                                disabled={!useCase || !quantity || loading}
                                className="flex-1 rounded-xl bg-orange-500 hover:bg-orange-600 text-white"
                            >
                                {loading ? 'Transfiriendo...' : '👨‍🍳 Transferir'}
                            </Button>
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
