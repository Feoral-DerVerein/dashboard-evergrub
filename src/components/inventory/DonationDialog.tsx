import { useState, useEffect } from "react";
import { Heart, Package, Calendar } from "lucide-react";
import { donationService } from "@/services/donationService";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useDonations } from "@/hooks/useDonations";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { inventoryProductsService } from "@/services/inventoryProductsService";
import { squareService } from "@/services/squareService";
import { collection, query, limit, getDocs, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { emailService } from "@/services/emailService";
import { ngoService } from "@/services/ngoService";

interface DonationDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    product: {
        id: string;
        name: string;
        category: string;
        stock: number;
        price: number;
        expirationDate?: string;
    };
    onSuccess?: () => void;
}

export function DonationDialog({ open, onOpenChange, product, onSuccess }: DonationDialogProps) {
    const [quantity, setQuantity] = useState<number>(1);
    const [observations, setObservations] = useState("");
    const [pickupAddress, setPickupAddress] = useState("");
    const [pickupDate, setPickupDate] = useState("");
    const [selectedNgo, setSelectedNgo] = useState("");
    const [ngoList, setNgoList] = useState<Array<{ id: string, name: string, email: string }>>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const navigate = useNavigate();
    const { user } = useAuth();
    const { ngos, fetchNgos } = useDonations();

    useEffect(() => {
        fetchNgos();
    }, []);

    // Reset quantity when dialog opens
    useEffect(() => {
        if (open && product?.stock) {
            setQuantity(product.stock);
        }
    }, [open, product?.stock]);

    const handleSubmit = async () => {
        const maxStock = product?.stock || 1;
        if (quantity <= 0 || quantity > maxStock) {
            toast.error("Cantidad inválida", {
                description: `La cantidad debe estar entre 1 y ${maxStock}`,
            });
            return;
        }

        setIsSubmitting(true);

        try {
            const productPrice = product?.price || 0;
            const productName = product?.name || 'Producto';

            // Create donation proposal using Service Layer
            const donation = await donationService.createProposal({
                product_id: product?.id && product.id !== 'demo-001' ? product.id : null,
                quantity: quantity,
                ngo: selectedNgo || 'Pendiente de asignar',
                pickup_time: pickupDate ? new Date(pickupDate).toISOString() : new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
                observations: `${productName} - ${observations || 'Sin observaciones'}`,
                value_eur: productPrice * quantity,
                kg: quantity * 0.5,
                expiration_date: product?.expirationDate
            }, user?.uid || 'demo-user');

            // --- NEW: Stock Deduction and POS Sync ---
            if (product?.id && product.id !== 'demo-001' && user?.uid) {
                try {
                    // 1. Local Update
                    await inventoryProductsService.updateStock(product.id, -quantity);

                    // 2. Square POS Sync
                    const q = query(collection(db, 'square_connections'), where("tenant_id", "==", user.uid), limit(1));
                    const snapshot = await getDocs(q);
                    if (!snapshot.empty) {
                        const creds = snapshot.docs[0].data();
                        if (creds.connection_status === 'connected') {
                            // Assuming product.id (Firestore ID) maps or is used. 
                            // If product has a specific square_id, we should use that from the product object if available.
                            // For now using product.id as per previous implementation pattern.
                            await squareService.adjustInventory(
                                {
                                    application_id: creds.square_app_id || 'sandbox-sq0idb-mock',
                                    access_token: creds.access_token,
                                    location_id: creds.location_id
                                },
                                product.id,
                                -quantity
                            );
                            console.log("Stock adjusted in Square POS");
                        }
                    }
                } catch (err) {
                    console.error("Error syncing stock for donation:", err);
                    // We don't block the UI/success message for this background task, but we log it.
                }
            }
            // -----------------------------------------

            // Generate and send PDF to NGO
            if (selectedNgo) {
                try {
                    const ngo = ngoList.find(n => n.id === selectedNgo);
                    if (ngo) {
                        const userProfile = await getDocs(query(
                            collection(db, 'profiles'),
                            where('userId', '==', user.uid),
                            limit(1)
                        ));

                        let businessName = 'Negocio';
                        let businessAddress = '';
                        let contactPhone = '';

                        if (!userProfile.empty) {
                            const profile = userProfile.docs[0].data();
                            businessName = profile.businessName || 'Negocio';
                            businessAddress = profile.address || '';
                            contactPhone = profile.phone || '';
                        }

                        // Send email with dynamic pickup details
                        await emailService.sendDonationEmail({
                            donationId: donation.id,
                            ngoName: ngo.name,
                            ngoEmail: ngo.email,
                            products: [{
                                name: product.name,
                                quantity: quantity,
                                expiryDate: product.expirationDate || new Date().toISOString()
                            }],
                            totalValue: parseFloat(estimatedValue),
                            pickupAddress: pickupAddress || businessAddress || 'Dirección del comercio',
                            contactPerson: businessName,
                            contactPhone: contactPhone,
                            notes: `Fecha de Recogida Preferente: ${pickupDate ? new Date(pickupDate).toLocaleDateString() : 'A coordinar'}\n\n${observations}`
                        });

                        toast.success("PDF generado y enviado a la ONG", {
                            description: `Se ha notificado a ${ngo.email}`
                        });
                    }
                } catch (error) {
                    console.error('Error sending donation email:', error);
                    toast.error('Error al generar el PDF de donación');
                }
            }


            toast.success("¡Propuesta de donación creada y stock actualizado!", {
                description: "La donación se ha registrado y descontado del inventario.",
                duration: 5000,
            });

            // Close dialog
            onOpenChange(false);

            // Trigger success callback if provided
            if (onSuccess) {
                onSuccess();
            }
        } catch (error) {
            console.error("Error creating donation proposal:", error);
            toast.error("Error al crear la propuesta de donación");
        } finally {
            setIsSubmitting(false);
        }
    };

    const safePrice = product?.price || 0;
    const safeQuantity = quantity || 0;
    const estimatedValue = (safePrice * safeQuantity).toFixed(2);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Heart className="w-5 h-5 text-pink-600" />
                        Crear Propuesta de Donación
                    </DialogTitle>
                    <DialogDescription>
                        Completa los detalles para donar este producto a una ONG.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    {/* Product Info */}
                    <div className="p-4 bg-muted/50 rounded-lg space-y-2">
                        <div className="flex items-center justify-between">
                            <h4 className="font-semibold">{product?.name || 'Producto'}</h4>
                            <Badge variant="secondary">{product?.category || 'Sin categoría'}</Badge>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1">
                                <Package className="w-4 h-4" />
                                Stock: {product?.stock || 0}
                            </span>
                            {product?.expirationDate && (
                                <span className="flex items-center gap-1">
                                    <Calendar className="w-4 h-4" />
                                    {new Date(product.expirationDate).toLocaleDateString('es-ES')}
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Quantity Input */}
                    <div className="space-y-2">
                        <Label htmlFor="quantity">Cantidad a donar *</Label>
                        <Input
                            id="quantity"
                            type="number"
                            min={1}
                            max={product?.stock || 100}
                            value={quantity}
                            onChange={(e) => setQuantity(parseInt(e.target.value) || 0)}
                            placeholder="Cantidad"
                        />
                        <p className="text-xs text-muted-foreground">
                            Máximo disponible: {product?.stock || 0} unidades
                        </p>
                    </div>

                    {/* NGO Selection */}
                    <div className="space-y-2">
                        <Label>Lugar a donar (ONG)</Label>
                        <Select value={selectedNgo} onValueChange={setSelectedNgo}>
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="Selecciona una ONG" />
                            </SelectTrigger>
                            <SelectContent>
                                {ngos.map((ngo) => (
                                    <SelectItem key={ngo.id} value={ngo.name}>
                                        {ngo.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Pickup Details */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="pickupAddress">Lugar de Recogida</Label>
                            <Input
                                id="pickupAddress"
                                value={pickupAddress}
                                onChange={(e) => setPickupAddress(e.target.value)}
                                placeholder="Dirección del local..."
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="pickupDate">Fecha de Recogida</Label>
                            <Input
                                id="pickupDate"
                                type="date"
                                value={pickupDate}
                                onChange={(e) => setPickupDate(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* Observations */}
                    <div className="space-y-2">
                        <Label htmlFor="observations">Observaciones (opcional)</Label>
                        <Textarea
                            id="observations"
                            value={observations}
                            onChange={(e) => setObservations(e.target.value)}
                            placeholder="Notas adicionales sobre la donación..."
                            rows={3}
                        />
                    </div>

                    {/* Estimated Value */}
                    <div className="p-3 bg-green-50 dark:bg-green-950/20 rounded-lg">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-green-700 dark:text-green-300">
                                Valor estimado de la donación:
                            </span>
                            <span className="font-bold text-green-700 dark:text-green-300">
                                €{estimatedValue}
                            </span>
                        </div>
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Cancelar
                    </Button>
                    <Button
                        onClick={handleSubmit}
                        disabled={isSubmitting || quantity <= 0}
                        className="bg-green-600 hover:bg-green-700"
                    >
                        {isSubmitting ? (
                            <span className="animate-spin mr-2">⏳</span>
                        ) : (
                            <Heart className="w-4 h-4 mr-2" />
                        )}
                        Enviar Propuesta
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
