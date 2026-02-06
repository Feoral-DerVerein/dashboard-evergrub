import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Calendar as CalendarIcon, Scan, Plus, Loader2, Package } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { inventoryProductsService, type InventoryProduct } from '@/services/inventoryProductsService';
import { inventoryBatchesService } from '@/services/inventoryBatchesService';
import { useAuth } from '@/context/AuthContext';

interface BatchIngestDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSuccess: () => void;
}

export function BatchIngestDialog({ open, onOpenChange, onSuccess }: BatchIngestDialogProps) {
    const { user } = useAuth();
    const [step, setStep] = useState<1 | 2>(1);
    const [loading, setLoading] = useState(false);
    const [products, setProducts] = useState<InventoryProduct[]>([]);

    // Form State
    const [selectedProduct, setSelectedProduct] = useState<string>("");
    const [quantity, setQuantity] = useState<number>(0);
    const [expirationDate, setExpirationDate] = useState<Date | undefined>(undefined);
    const [batchId, setBatchId] = useState<string>("");

    useEffect(() => {
        if (open && user?.uid) {
            loadProducts();
            // Auto-generate a batch ID
            const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
            const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
            setBatchId(`LOTE-${today}-${random}`);
            setStep(1);
        }
    }, [open, user?.uid]);

    const loadProducts = async () => {
        try {
            const data = await inventoryProductsService.getInventoryProducts(user?.uid || '');
            setProducts(data);
        } catch (error) {
            console.error("Error loading products:", error);
            toast.error("Error al cargar productos");
        }
    };

    const getSelectedProductDetails = () => {
        return products.find(p => p.id === selectedProduct);
    };

    const handleSubmit = async () => {
        if (!selectedProduct || !quantity || !expirationDate || !batchId) {
            toast.error("Por favor completa todos los campos");
            return;
        }

        try {
            setLoading(true);
            const product = getSelectedProductDetails();

            if (!product) {
                toast.error("Producto no encontrado");
                return;
            }

            // 1. Create Batch in Firestore
            await inventoryBatchesService.addBatch({
                product_id: product.id,
                sku: product.product_name, // Using name as SKU for readability if SKU is missing
                expiration_date: expirationDate.toISOString(),
                reception_date: new Date().toISOString(),
                initial_quantity: Number(quantity),
                current_quantity: Number(quantity),
                status: 'active',
                supplier: product.supplier || 'Proveedor General'
            });

            // 2. Update Total Stock in Product
            await inventoryProductsService.updateStock(product.id, Number(quantity));

            toast.success(`Lote ${batchId} recibido correctamente (+${quantity} uds)`);
            onSuccess();
            onOpenChange(false);

            // Reset form
            setSelectedProduct("");
            setQuantity(0);
            setExpirationDate(undefined);

        } catch (error) {
            console.error("Error creating batch:", error);
            toast.error("Error al crear el lote");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Scan className="h-5 w-5 text-blue-600" />
                        Negentropy Ingest (Recepción)
                    </DialogTitle>
                    <DialogDescription>
                        Registra la entrada de mercancía para activar la trazabilidad FEFO.
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-6 py-4">

                    {/* Product Selection */}
                    <div className="space-y-2">
                        <Label>Producto</Label>
                        <Select value={selectedProduct} onValueChange={(val) => {
                            setSelectedProduct(val);
                            // Auto-set expiration if shelf life exists (USER REQUEST)
                            const prod = products.find(p => p.id === val);
                            if (prod?.shelf_life_days) {
                                const autoDate = new Date();
                                autoDate.setDate(autoDate.getDate() + prod.shelf_life_days);
                                setExpirationDate(autoDate);
                                toast.info(`Fecha ajustada automáticamente por vida útil (${prod.shelf_life_days} días)`);
                            } else {
                                setExpirationDate(undefined);
                            }
                        }}>
                            <SelectTrigger>
                                <SelectValue placeholder="Selecciona el producto..." />
                            </SelectTrigger>
                            <SelectContent className="max-h-[200px]">
                                {products.map((product) => (
                                    <SelectItem key={product.id} value={product.id}>
                                        {product.product_name}
                                        {product.shelf_life_days ? ` (Vida útil: ${product.shelf_life_days}d)` : ''}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {selectedProduct && (
                        <>
                            <div className="grid grid-cols-2 gap-4">
                                {/* Batch ID */}
                                <div className="space-y-2">
                                    <Label>ID de Lote</Label>
                                    <Input
                                        value={batchId}
                                        onChange={(e) => setBatchId(e.target.value)}
                                        placeholder="LOTE-001"
                                    />
                                </div>

                                {/* Quantity */}
                                <div className="space-y-2">
                                    <Label>Cantidad Recibida</Label>
                                    <Input
                                        type="number"
                                        min="1"
                                        value={quantity}
                                        onChange={(e) => setQuantity(Number(e.target.value))}
                                        prefix=""
                                    />
                                </div>
                            </div>

                            {/* Expiration Date - The Vital Part */}
                            <div className="space-y-2">
                                <Label className="text-blue-600 font-semibold flex items-center gap-1">
                                    Fecha de Caducidad (Vital para FEFO)
                                </Label>
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant={"outline"}
                                            className={cn(
                                                "w-full justify-start text-left font-normal",
                                                !expirationDate && "text-muted-foreground"
                                            )}
                                        >
                                            <CalendarIcon className="mr-2 h-4 w-4" />
                                            {expirationDate ? format(expirationDate, "PPP", { locale: es }) : <span>Seleccionar fecha...</span>}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0">
                                        <Calendar
                                            mode="single"
                                            selected={expirationDate}
                                            onSelect={setExpirationDate}
                                            initialFocus
                                            disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                                        />
                                    </PopoverContent>
                                </Popover>
                            </div>

                            {/* Camera Placeholder */}
                            <div className="bg-slate-50 p-3 rounded-md border border-dashed border-slate-300 flex items-center justify-center text-sm text-slate-500 gap-2 cursor-pointer hover:bg-slate-100 transition-colors">
                                <Scan className="h-4 w-4" /> Escáner OCR de Caducidad (Próximamente)
                            </div>
                        </>
                    )}
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
                    <Button onClick={handleSubmit} disabled={!selectedProduct || loading || !expirationDate}>
                        {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
                        Confirmar Recepción
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
