import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { inventoryProductsService } from "@/services/inventoryProductsService";
import { useAuth } from "@/context/AuthContext";
import { collection, query, where, limit, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { squareService } from "@/services/squareService";

interface ProductEditDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    product: {
        id: string;
        name: string;
        price: number;
        stock: number;
        expiryDate: string | Date | any;
    } | null;
    onSuccess?: () => void;
}

export const ProductEditDialog = ({ open, onOpenChange, product, onSuccess }: ProductEditDialogProps) => {
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        price: "",
        stock: "",
        expiryDate: ""
    });

    useEffect(() => {
        if (product) {
            let dateStr = "";
            if (product.expiryDate instanceof Date) {
                dateStr = product.expiryDate.toISOString().split('T')[0];
            } else if (typeof product.expiryDate === 'string') {
                dateStr = product.expiryDate.split('T')[0];
            } else if (product.expiryDate && product.expiryDate.toDate) {
                dateStr = product.expiryDate.toDate().toISOString().split('T')[0];
            }

            setFormData({
                price: product.price.toString(),
                stock: product.stock.toString(),
                expiryDate: dateStr
            });
        }
    }, [product, open]);

    const { user } = useAuth();

    // ... useEffect ...

    const handleSave = async () => {
        if (!product || !user?.uid) return;
        setLoading(true);
        try {
            // Converting to numbers
            const price = parseFloat(formData.price);
            const newStock = parseFloat(formData.stock);

            // 1. Calculate stock difference for Square Sync
            const currentStock = product.stock;
            const stockDiff = newStock - currentStock;

            // 2. Update Local
            await inventoryProductsService.updateProduct(product.id, {
                price,
                stock_quantity: newStock,
                expiration_date: formData.expiryDate
            });

            // 3. Sync with Square if stock changed
            if (stockDiff !== 0) {
                const q = query(collection(db, 'square_connections'), where("tenant_id", "==", user.uid), limit(1));
                const snapshot = await getDocs(q);

                if (!snapshot.empty) {
                    const creds = snapshot.docs[0].data();
                    if (creds.connection_status === 'connected') {
                        // We need the product_id (Square ID), fetch it if not in product object
                        const prod = await inventoryProductsService.getInventoryProducts(user.uid).then(list => list.find(p => p.id === product.id));

                        if (prod?.product_id) {
                            await squareService.adjustInventory(
                                {
                                    application_id: creds.square_app_id || 'sandbox-sq0idb-mock',
                                    access_token: creds.access_token,
                                    location_id: creds.location_id
                                },
                                prod.product_id,
                                -stockDiff
                            );
                        }
                    }
                }
            }

            toast.success("Producto actualizado correctamente");
            onSuccess?.();
            onOpenChange(false);
        } catch (error) {
            console.error(error);
            toast.error("Error al actualizar");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Editar Producto</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="name" className="text-right">Producto</Label>
                        <div className="col-span-3 text-sm font-medium text-gray-700">
                            {product?.name}
                        </div>
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="stock" className="text-right">Stock</Label>
                        <Input
                            id="stock"
                            type="number"
                            value={formData.stock}
                            onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                            className="col-span-3"
                        />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="price" className="text-right">Precio (€)</Label>
                        <Input
                            id="price"
                            type="number"
                            step="0.01"
                            value={formData.price}
                            onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                            className="col-span-3"
                        />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="date" className="text-right">Caducidad</Label>
                        <Input
                            id="date"
                            type="date"
                            value={formData.expiryDate}
                            onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                            className="col-span-3"
                        />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
                    <Button onClick={handleSave} disabled={loading}>
                        {loading ? "Guardando..." : "Guardar Cambios"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
