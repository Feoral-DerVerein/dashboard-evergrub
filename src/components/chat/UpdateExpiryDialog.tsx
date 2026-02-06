import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Calendar, RefreshCw, AlertCircle } from "lucide-react";
import { Product } from "@/types/product.types"; // Assuming Product type is here or passed partially

interface UpdateExpiryDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    product: Product | null;
    onConfirm: (data: { productId: string | number, newExpiryDate: string, soldOutPrevious: boolean, newStock?: number }) => void;
}

export function UpdateExpiryDialog({ open, onOpenChange, product, onConfirm }: UpdateExpiryDialogProps) {
    const [newExpiryDate, setNewExpiryDate] = useState("");
    const [soldOutPrevious, setSoldOutPrevious] = useState(true);
    const [newStock, setNewStock] = useState("");

    if (!product) return null;

    const handleSubmit = () => {
        if (!newExpiryDate) return;

        onConfirm({
            productId: product.id!,
            newExpiryDate,
            soldOutPrevious,
            newStock: newStock ? parseInt(newStock) : undefined
        });
        onOpenChange(false);
        setNewExpiryDate("");
        setNewStock("");
        setSoldOutPrevious(true);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <RefreshCw className="h-5 w-5 text-blue-600" />
                        Rotación de Stock
                    </DialogTitle>
                    <DialogDescription>
                        Actualizando: <span className="font-semibold text-slate-800">{product.name}</span>
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-6 py-4">
                    {/* Cuestionario Simplificado */}

                    {/* 1. ¿Se vendió lo anterior? */}
                    <div className="flex items-center justify-between space-x-2 border p-3 rounded-lg bg-slate-50">
                        <div className="space-y-0.5">
                            <Label className="text-base font-medium">¿Se vendió el lote anterior?</Label>
                            <p className="text-xs text-slate-500">
                                {soldOutPrevious ? "Sí, el estante estaba vacío/casi vacío." : "No, estoy mezclando con stock viejo."}
                            </p>
                        </div>
                        <Switch
                            checked={soldOutPrevious}
                            onCheckedChange={setSoldOutPrevious}
                        />
                    </div>

                    {/* 2. Nueva Fecha */}
                    <div className="grid gap-2">
                        <Label htmlFor="expiry" className="text-sm font-semibold flex items-center gap-2">
                            <Calendar className="h-4 w-4" /> Nueva Fecha de Vencimiento
                        </Label>
                        <Input
                            id="expiry"
                            type="date"
                            value={newExpiryDate}
                            onChange={(e) => setNewExpiryDate(e.target.value)}
                            className="w-full"
                        />
                    </div>

                    {/* 3. Nuevo Stock (Opcional) */}
                    <div className="grid gap-2">
                        <Label htmlFor="stock" className="text-sm">Nuevo Stock Total (Opcional)</Label>
                        <Input
                            id="stock"
                            type="number"
                            placeholder={product.quantity ? String(product.quantity) : "0"}
                            value={newStock}
                            onChange={(e) => setNewStock(e.target.value)}
                        />
                        <p className="text-xs text-slate-400">Si lo dejas vacío, se mantiene el stock actual.</p>
                    </div>

                    {/* Warning si mezclan lotes */}
                    {!soldOutPrevious && (
                        <div className="flex items-start gap-2 p-2 bg-amber-50 text-amber-700 text-xs rounded border border-amber-200">
                            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                            <span>
                                Advertencia: Al mezclar lotes, asegúrate de poner los productos viejos AL FRENTE (FEFO) para que salgan primero.
                            </span>
                        </div>
                    )}
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
                    <Button
                        onClick={handleSubmit}
                        className="bg-blue-600 hover:bg-blue-700 text-white"
                        disabled={!newExpiryDate}
                    >
                        Confirmar Rotación
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
