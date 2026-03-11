import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeftRight, Check, MapPin, Package } from "lucide-react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { toast } from "sonner";

interface RedistributionDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    product: any | null;
    userId?: string;
    onSuccess?: () => void;
}

const DESTINATIONS = [
    { id: 'branch_1', name: 'Sucursal Centro', icon: '🏪' },
    { id: 'branch_2', name: 'Sucursal Norte', icon: '🏪' },
    { id: 'branch_3', name: 'Almacén Principal', icon: '🏭' },
    { id: 'foodbank', name: 'Banco de Alimentos', icon: '🤝' },
    { id: 'planb', name: 'Plan B / ONG', icon: '💚' },
];

export function RedistributionDialog({ open, onOpenChange, product, userId, onSuccess }: RedistributionDialogProps) {
    const [destination, setDestination] = useState('');
    const [quantity, setQuantity] = useState('');
    const [notes, setNotes] = useState('');
    const [loading, setLoading] = useState(false);
    const [done, setDone] = useState(false);

    const maxQty = product?.stock || product?.quantity || 0;

    const handleConfirm = async () => {
        if (!destination || !quantity) return;
        setLoading(true);
        try {
            const dest = DESTINATIONS.find(d => d.id === destination);
            await addDoc(collection(db, 'redistribution_orders'), {
                userId: userId || '',
                productId: product?.id,
                productName: product?.name,
                quantity: parseInt(quantity),
                destination: dest?.name,
                destinationId: destination,
                notes,
                status: 'pending',
                createdAt: serverTimestamp(),
            });
            setDone(true);
            toast.success(`🚚 Redistribución registrada: ${quantity} u. → ${dest?.name}`);
            onSuccess?.();
        } catch (e) {
            toast.error('Error al registrar la redistribución');
        } finally {
            setLoading(false);
        }
    };

    const handleClose = () => {
        setDestination('');
        setQuantity('');
        setNotes('');
        setDone(false);
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="max-w-md rounded-2xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-blue-700">
                        <ArrowLeftRight className="w-5 h-5" />
                        Redistribuir Stock
                    </DialogTitle>
                </DialogHeader>

                {done ? (
                    <div className="flex flex-col items-center gap-4 py-8">
                        <span className="flex items-center justify-center w-16 h-16 rounded-full bg-blue-100">
                            <Check className="w-8 h-8 text-blue-600" />
                        </span>
                        <p className="text-center text-gray-700 font-medium">
                            Redistribución registrada correctamente.<br />
                            <span className="text-sm text-gray-400 font-normal">El destino recibirá la notificación.</span>
                        </p>
                        <Button onClick={handleClose} className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl">Cerrar</Button>
                    </div>
                ) : (
                    <div className="space-y-4 py-2">
                        {/* Product summary */}
                        <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-xl border border-blue-100">
                            <Package className="w-5 h-5 text-blue-500 shrink-0" />
                            <div>
                                <p className="font-semibold text-sm text-gray-800">{product?.name}</p>
                                <p className="text-xs text-gray-500">{maxQty} unidades disponibles · {product?.location || 'Sección general'}</p>
                            </div>
                        </div>

                        {/* Destination */}
                        <div className="space-y-1.5">
                            <Label className="text-sm font-medium">Destino</Label>
                            <Select value={destination} onValueChange={setDestination}>
                                <SelectTrigger className="rounded-xl">
                                    <SelectValue placeholder="Selecciona el destino..." />
                                </SelectTrigger>
                                <SelectContent>
                                    {DESTINATIONS.map(d => (
                                        <SelectItem key={d.id} value={d.id}>
                                            {d.icon} {d.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Quantity */}
                        <div className="space-y-1.5">
                            <Label className="text-sm font-medium">Cantidad a redistribuir</Label>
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
                            <Label className="text-sm font-medium">Notas (opcional)</Label>
                            <Textarea
                                value={notes}
                                onChange={e => setNotes(e.target.value)}
                                placeholder="Instrucciones, urgencia, contacto..."
                                className="rounded-xl text-sm"
                                rows={2}
                            />
                        </div>

                        <div className="flex gap-2 pt-2">
                            <Button variant="outline" onClick={handleClose} className="flex-1 rounded-xl">Cancelar</Button>
                            <Button
                                onClick={handleConfirm}
                                disabled={!destination || !quantity || loading}
                                className="flex-1 rounded-xl bg-blue-600 hover:bg-blue-700 text-white"
                            >
                                {loading ? 'Registrando...' : 'Redistribuir'}
                            </Button>
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
