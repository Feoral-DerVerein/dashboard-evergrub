import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ShoppingCart, Truck, Clock, AlertCircle, Loader2 } from "lucide-react";
import { ProductData } from "./ChatProductCard";
import { useAuth } from "@/context/AuthContext";
import { suppliersService, Supplier } from "@/services/suppliersService";

interface RestockDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    product: ProductData | null;
    onConfirm: (order: any) => void;
}

export function RestockDialog({ open, onOpenChange, product, onConfirm }: RestockDialogProps) {
    const [quantity, setQuantity] = useState(10);
    const [supplier, setSupplier] = useState<string>("");
    const [isUrgent, setIsUrgent] = useState(false);
    const [notes, setNotes] = useState("");
    const [suppliersList, setSuppliersList] = useState<Supplier[]>([]);
    const [loadingSuppliers, setLoadingSuppliers] = useState(false);

    const { user } = useAuth();

    useEffect(() => {
        if (open && user?.uid) {
            setLoadingSuppliers(true);
            suppliersService.getSuppliers(user.uid)
                .then(data => {
                    setSuppliersList(data);
                    if (data.length > 0 && !supplier) {
                        setSupplier(data[0].id); // Auto-select first available
                    }
                })
                .catch(err => console.error(err))
                .finally(() => setLoadingSuppliers(false));
        }
    }, [open, user?.uid]); // Only depend on open and uid

    if (!product) return null;

    const handleSubmit = () => {
        const selectedSupplierName = suppliersList.find(s => s.id === supplier)?.name || "Proveedor desconocido";

        onConfirm({
            productId: product.id,
            productName: product.name,
            quantity,
            supplier: selectedSupplierName,
            isUrgent,
            notes
        });
        onOpenChange(false);
        // Reset defaults
        setQuantity(10);
        setIsUrgent(false);
        setNotes("");
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <ShoppingCart className="h-5 w-5 text-emerald-600" />
                        Orden de Reposición
                    </DialogTitle>
                    <DialogDescription>
                        Generar pedido B2B para {product.name}
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-4 py-4">
                    {/* Info Producto */}
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 flex justify-between items-center">
                        <div className="text-sm">
                            <p className="font-medium text-slate-700">Stock Actual</p>
                            <p className="text-slate-500">{product.stock} unidades</p>
                        </div>
                        <div className="text-right">
                            <p className="font-medium text-slate-700">Referencia</p>
                            <p className="text-xs text-slate-500 font-mono">{product.sku || 'N/A'}</p>
                        </div>
                    </div>

                    {/* Proveedor */}
                    <div className="grid gap-2">
                        <Label htmlFor="supplier" className="text-sm font-semibold">Proveedor Asignado</Label>
                        {loadingSuppliers ? (
                            <div className="h-10 px-3 flex items-center gap-2 border rounded-md text-sm text-slate-500 bg-slate-50">
                                <Loader2 className="h-4 w-4 animate-spin" /> Cargando proveedores...
                            </div>
                        ) : suppliersList.length > 0 ? (
                            <Select value={supplier} onValueChange={setSupplier}>
                                <SelectTrigger id="supplier">
                                    <SelectValue placeholder="Selecciona proveedor" />
                                </SelectTrigger>
                                <SelectContent>
                                    {suppliersList.map(sup => (
                                        <SelectItem key={sup.id} value={sup.id}>
                                            {sup.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        ) : (
                            <div className="text-sm text-red-500 border border-red-200 bg-red-50 p-2 rounded-md">
                                No hay proveedores registrados. Ve a Inventario &gt; Proveedores para añadir uno.
                            </div>
                        )}
                    </div>

                    {/* Cantidad y Cajas */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="quantity" className="text-sm font-semibold">Cajas a Pedir</Label>
                            <Input
                                id="quantity"
                                type="number"
                                value={quantity}
                                onChange={(e) => setQuantity(parseInt(e.target.value) || 0)}
                                className="font-mono"
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label className="text-sm font-semibold">Estimado Unidades</Label>
                            <div className="h-10 px-3 py-2 bg-slate-100 rounded-md text-slate-600 text-sm flex items-center">
                                approx. {quantity * 12} un.
                            </div>
                        </div>
                    </div>

                    {/* Urgencia */}
                    <div className="flex items-center justify-between p-3 border rounded-lg cursor-pointer hover:bg-slate-50 transition-colors" onClick={() => setIsUrgent(!isUrgent)}>
                        <div className="flex items-center gap-2">
                            {isUrgent ? (
                                <AlertCircle className="h-4 w-4 text-red-500" />
                            ) : (
                                <Clock className="h-4 w-4 text-slate-500" />
                            )}
                            <div className="flex flex-col">
                                <span className={isUrgent ? "font-semibold text-red-600" : "font-medium text-slate-700"}>
                                    {isUrgent ? "Pedido Urgente (24h)" : "Envío Estándar (48-72h)"}
                                </span>
                                <span className="text-xs text-slate-500">
                                    {isUrgent ? "+15% recargo transporte" : "Incluido en tarifa plana"}
                                </span>
                            </div>
                        </div>
                        <div className={`w-4 h-4 rounded-full border ${isUrgent ? 'bg-red-500 border-red-500' : 'border-slate-300'}`} />
                    </div>

                    {/* Notas */}
                    <div className="grid gap-2">
                        <Label htmlFor="notes" className="text-sm">Notas para albarán (opcional)</Label>
                        <Textarea
                            id="notes"
                            placeholder="Ej: Entregar por puerta trasera antes de las 10:00"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            className="h-20 resize-none"
                        />
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
                    <Button
                        onClick={handleSubmit}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
                        disabled={suppliersList.length === 0}
                    >
                        <Truck className="h-4 w-4" />
                        Confirmar Pedido
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
