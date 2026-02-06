import { useState, useEffect } from "react";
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
import { Package, Loader2, Megaphone, Send } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { collection, query, limit, getDocs, where } from "firebase/firestore";
import { db } from "@/lib/firebase";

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
    const [expirationDate, setExpirationDate] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { user } = useAuth();

    // Reset details when dialog opens
    useEffect(() => {
        if (open && product) {
            if (product.stock) setQuantity(product.stock);

            if (product.expirationDate) {
                try {
                    if (product.expirationDate instanceof Date) {
                        setExpirationDate(product.expirationDate.toISOString().split('T')[0]);
                    } else if (typeof product.expirationDate === 'string') {
                        setExpirationDate(product.expirationDate.split('T')[0]);
                    }
                } catch (e) {
                    console.warn("Could not parse product expiration date:", product.expirationDate);
                }
            }
        }
    }, [open, product]);

    const handleHandoff = async () => {
        const maxStock = product?.stock || 1;
        if (quantity <= 0 || quantity > maxStock) {
            toast.error("Cantidad inválida", {
                description: `La cantidad debe estar entre 1 y ${maxStock}`,
            });
            return;
        }
        if (!expirationDate) {
            toast.error("Fecha requerida", {
                description: `Por favor confirma la fecha de caducidad.`,
            });
            return;
        }

        setIsSubmitting(true);

        try {
            // 1. Create Internal "Signal" Record (for analytics/history)
            const productPrice = product?.price || 0;

            await donationService.createProposal({
                product_id: product?.id && product.id !== 'demo-001' ? product.id : null,
                quantity: quantity,
                ngo: 'Plan B (FESBAL)',
                status: 'external_handoff', // New status
                pickup_time: new Date().toISOString(), // Immediate handoff
                observations: 'Derivado a plataforma externa Plan B',
                value_eur: productPrice * quantity,
                kg: quantity * 0.5,
                expiration_date: expirationDate,
            } as any, user?.uid || 'demo-user');

            // 2. Fetch User Details for Deep Link Params
            let originName = "Comercio Negentropy";
            let originAddress = "Dirección desconocida";

            try {
                const userProfile = await getDocs(query(collection(db, 'profiles'), where('userId', '==', user?.uid), limit(1)));
                if (!userProfile.empty) {
                    const profile = userProfile.docs[0].data();
                    originName = profile.businessName || originName;
                    originAddress = profile.address || originAddress;
                }
            } catch (e) { console.error("Could not fetch profile for params", e); }

            // 3. Construct Deep Link URL
            // User provided link: https://panel.planb.org.es/login
            const planBUrl = new URL("https://panel.planb.org.es/login");
            planBUrl.searchParams.append("product_name", product?.name || "Producto");
            planBUrl.searchParams.append("quantity", quantity.toString());
            planBUrl.searchParams.append("expiration", expirationDate);
            planBUrl.searchParams.append("origin_name", originName);
            planBUrl.searchParams.append("origin_address", originAddress);
            planBUrl.searchParams.append("source", "negentropy_ai");

            // 4. Open in New Tab
            window.open(planBUrl.toString(), '_blank');

            toast.success("Redirigiendo a Plan B...", {
                description: "Complete la donación en la plataforma del Banco de Alimentos.",
                duration: 4000,
            });

            // Close dialog
            onOpenChange(false);
            if (onSuccess) onSuccess();

        } catch (error) {
            console.error("Error initiating handoff:", error);
            toast.error("Error al conectar con Plan B");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[450px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-xl text-emerald-700">
                        <Package className="w-6 h-6" />
                        Tramitar Donación
                    </DialogTitle>
                    <DialogDescription className="text-base text-gray-700 font-medium">
                        Negentropy preparará los datos y te redirigirá a la plataforma oficial del Banco de Alimentos (Plan B) para finalizar el proceso.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-6 py-4">

                    {/* Product Info */}
                    <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg border">
                        <div className="bg-white p-2 rounded shadow-sm">
                            <Package className="w-8 h-8 text-emerald-600" />
                        </div>
                        <div>
                            <h4 className="font-semibold text-lg">{product?.name}</h4>
                            <p className="text-sm text-muted-foreground">{product?.category || 'General'}</p>
                        </div>
                    </div>

                    {/* Quantity & Expiration - The only things the user needs to validate */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="quantity" className="font-semibold">Cantidad (Unid.)</Label>
                            <Input
                                id="quantity" type="number"
                                className="h-10 text-lg"
                                value={quantity} onChange={e => setQuantity(Number(e.target.value))}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="expiration" className="font-semibold">Caducidad</Label>
                            <Input
                                id="expiration" type="date"
                                className="h-10"
                                value={expirationDate} onChange={e => setExpirationDate(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="bg-blue-50 p-3 rounded-md border border-blue-100 flex gap-3 items-start">
                        <div className="mt-0.5 bg-blue-100 p-1 rounded-full text-blue-600">
                            <Megaphone className="w-4 h-4" />
                        </div>
                        <p className="text-sm text-blue-800">
                            Serás redirigido a <strong>Plan B</strong> con estos datos ya rellenos. No tendrás que volver a escribirlos.
                        </p>
                    </div>

                </div>

                <DialogFooter className="flex-col sm:flex-row gap-2">
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
                    <Button
                        onClick={handleHandoff}
                        disabled={isSubmitting}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white w-full sm:w-auto text-base py-6"
                    >
                        {isSubmitting ? (
                            <>
                                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                Conectando...
                            </>
                        ) : (
                            <>
                                Tramitar en Plan B
                                <Send className="ml-2 h-5 w-5" />
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
