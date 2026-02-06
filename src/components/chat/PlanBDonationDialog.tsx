import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Heart, FileCheck, Truck, Calendar } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { complianceService } from "@/services/complianceService";

interface PlanBDonationDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    productName?: string;
}

export const PlanBDonationDialog = ({ open, onOpenChange, productName }: PlanBDonationDialogProps) => {
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);
    const [details, setDetails] = useState({
        ongName: "FoodBank Local",
        pickupDate: new Date().toISOString().split('T')[0],
        estimatedValue: "",
        notes: ""
    });

    // Pre-fill some data if needed
    useEffect(() => {
        if (open) {
            setDetails(prev => ({
                ...prev,
                notes: productName ? `Donación de: ${productName}` : ""
            }));
        }
    }, [open, productName]);

    const handleConfirm = async () => {
        if (!user?.uid) {
            toast.error("Debes iniciar sesión para registrar donaciones de cumplimiento.");
            return;
        }

        setLoading(true);
        try {
            // We register this as a special entry in the waste/compliance log
            await complianceService.addWasteEntry({
                tenant_id: user.uid,
                date: details.pickupDate,
                product: productName || "Donación general",
                kg: "N/A", // Or ask for weight if critical
                reason: "Donación (Plan B)",
                destination: `ONG: ${details.ongName}`,
            });

            toast.success("Donación registrada correctamente", {
                description: "Se ha generado el registro de cumplimiento para Plan B."
            });
            onOpenChange(false);
        } catch (error) {
            toast.error("Error al registrar la donación");
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-green-700">
                        <Heart className="w-5 h-5 fill-green-100" />
                        Donación Plan B
                    </DialogTitle>
                    <DialogDescription>
                        Registra esta donación oficial para cumplimiento normativo y reducción de mermas (Ley 20.920).
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    <div className="bg-green-50 p-3 rounded-lg border border-green-100 text-sm flex gap-3">
                        <FileCheck className="w-8 h-8 text-green-600 shrink-0" />
                        <div className="text-green-800">
                            <p className="font-semibold">Certificado de Donación</p>
                            <p className="opacity-90">Al confirmar, se solicitará automáticamente el certificado tributario a la ONG.</p>
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label>Organización Receptora</Label>
                        <Input
                            value={details.ongName}
                            onChange={(e) => setDetails({ ...details, ongName: e.target.value })}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label>Fecha Recogida</Label>
                            <div className="relative">
                                <Calendar className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
                                <Input
                                    type="date"
                                    className="pl-9"
                                    value={details.pickupDate}
                                    onChange={(e) => setDetails({ ...details, pickupDate: e.target.value })}
                                />
                            </div>
                        </div>
                        <div className="grid gap-2">
                            <Label>Valor Est. ($)</Label>
                            <Input
                                type="number"
                                placeholder="0.00"
                                value={details.estimatedValue}
                                onChange={(e) => setDetails({ ...details, estimatedValue: e.target.value })}
                            />
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label>Producto / Notas</Label>
                        <Input
                            value={details.notes}
                            onChange={(e) => setDetails({ ...details, notes: e.target.value })}
                        />
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
                    <Button className="bg-green-600 hover:bg-green-700 text-white gap-2" onClick={handleConfirm} disabled={loading}>
                        {loading ? "Registrando..." : (
                            <>
                                <Truck className="w-4 h-4" />
                                Confirmar Recogida
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
