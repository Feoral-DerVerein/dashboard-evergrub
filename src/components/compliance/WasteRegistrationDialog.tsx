import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { collection, query, where, limit, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { complianceService } from "@/services/complianceService";
import { inventoryProductsService, InventoryProduct } from "@/services/inventoryProductsService";
import { squareService } from "@/services/squareService";

interface WasteRegistrationDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    initialProduct?: {
        id: string;
        name: string;
        price?: number;
    } | null;
}

export const WasteRegistrationDialog = ({ open, onOpenChange, initialProduct }: WasteRegistrationDialogProps) => {
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);
    const [wasteForm, setWasteForm] = useState({
        date: new Date().toISOString().split('T')[0],
        productId: "",
        productName: "",
        kg: "",
        reason: "",
        destination: ""
    });

    // Reset/Pre-fill form when dialog opens or initialProduct changes
    useEffect(() => {
        if (open) {
            setWasteForm(prev => ({
                ...prev,
                date: new Date().toISOString().split('T')[0],
                productId: initialProduct?.id || "",
                productName: initialProduct?.name || "",
                kg: "",
                reason: "",
                destination: ""
            }));
        }
    }, [open, initialProduct]);

    const handleSubmit = async () => {
        if (!wasteForm.productName || !wasteForm.kg || !wasteForm.reason || !wasteForm.destination) {
            toast.error("Por favor completa todos los campos");
            return;
        }

        if (!user?.uid) return;

        setLoading(true);
        try {
            // 1. Deduct Stock (Local + Square)
            const quantity = parseFloat(wasteForm.kg);
            if (wasteForm.productId && !isNaN(quantity)) {
                // Local Update
                await inventoryProductsService.updateStock(wasteForm.productId, -quantity);

                // Square POS Sync 
                const q = query(collection(db, 'square_connections'), where("tenant_id", "==", user.uid), limit(1));
                const snapshot = await getDocs(q);
                if (!snapshot.empty) {
                    const creds = snapshot.docs[0].data();
                    if (creds.connection_status === 'connected') {
                        // We need the product_id (Square ID), fetch it if not in initialProduct
                        // Optimization: Fetch only if needed or pass it through
                        const prod = await inventoryProductsService.getInventoryProducts(user.uid).then(list => list.find(p => p.id === wasteForm.productId));

                        if (prod?.product_id) {
                            await squareService.adjustInventory(
                                {
                                    application_id: creds.square_app_id || 'sandbox-sq0idb-mock',
                                    access_token: creds.access_token,
                                    location_id: creds.location_id
                                },
                                prod.product_id,
                                -quantity
                            );
                        }
                    }
                }
            }

            // 2. Add Compliance Entry
            const newEntry = {
                tenant_id: user.uid,
                date: wasteForm.date,
                product: wasteForm.productName,
                kg: wasteForm.kg,
                reason: wasteForm.reason,
                destination: wasteForm.destination,
            };

            await complianceService.addWasteEntry(newEntry);

            toast.success("Pérdida registrada correctamente");
            onOpenChange(false);

        } catch (error) {
            console.error(error);
            toast.error("Error al registrar la pérdida");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Registro de inventario</DialogTitle>
                </DialogHeader>

                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-xs font-medium text-slate-500">Fecha</label>
                            <Input
                                type="date"
                                value={wasteForm.date}
                                onChange={(e) => setWasteForm({ ...wasteForm, date: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs font-medium text-slate-500">Cantidad (Unidades/Kg)</label>
                            <Input
                                type="number"
                                placeholder="0.0"
                                value={wasteForm.kg}
                                onChange={(e) => setWasteForm({ ...wasteForm, kg: e.target.value })}
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-xs font-medium text-slate-500">Producto</label>
                        <Input
                            value={wasteForm.productName}
                            onChange={(e) => setWasteForm({ ...wasteForm, productName: e.target.value })}
                            placeholder="Nombre del producto"
                            disabled={!!initialProduct} // Lock if came from context
                            className="bg-slate-50"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-xs font-medium text-slate-500">Motivo</label>
                            <Select value={wasteForm.reason} onValueChange={(val) => setWasteForm({ ...wasteForm, reason: val })}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Seleccionar..." />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="caducidad">Caducidad</SelectItem>
                                    <SelectItem value="rotura">Rotura / Daño</SelectItem>
                                    <SelectItem value="calidad">Calidad / Madurez</SelectItem>
                                    <SelectItem value="estetico">Estético</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs font-medium text-slate-500">Destino</label>
                            <Select value={wasteForm.destination} onValueChange={(val) => setWasteForm({ ...wasteForm, destination: val })}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Seleccionar..." />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="donation">Donación</SelectItem>
                                    <SelectItem value="marketplace">Marketplace (Venta Flash)</SelectItem>
                                    <SelectItem value="biogas">Biogás</SelectItem>
                                    <SelectItem value="compost">Compostaje</SelectItem>
                                    <SelectItem value="animal_feed">Alimentación Animal</SelectItem>
                                    <SelectItem value="gestor">Gestor Autorizado</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </div>

                <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
                    <Button
                        onClick={handleSubmit}
                        disabled={loading}
                        className="bg-red-600 hover:bg-red-700 text-white"
                    >
                        {loading ? "Guardando..." : "Registrar"}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
};
