import { useState } from "react";
import { Eraser, Loader2, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { inventoryProductsService } from "@/services/inventoryProductsService";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

const CleanupHeaderWidget = () => {
    const { user } = useAuth();
    const [isCleaning, setIsCleaning] = useState(false);

    const handleCleanup = async () => {
        if (!user || isCleaning) return;

        try {
            setIsCleaning(true);
            toast.info("Iniciando limpieza de inventario duplicado...");

            const count = await inventoryProductsService.cleanupDuplicateInventory(user.uid);

            if (count > 0) {
                toast.success(`Se eliminaron ${count} productos duplicados.`);
            } else {
                toast.info("No se encontraron productos duplicados.");
            }
        } catch (error) {
            console.error("Cleanup error:", error);
            toast.error("Error al limpiar el inventario.");
        } finally {
            setIsCleaning(false);
        }
    };

    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={handleCleanup}
                        disabled={isCleaning}
                        className="text-muted-foreground hover:text-destructive transition-colors relative"
                    >
                        {isCleaning ? (
                            <Loader2 className="h-5 w-5 animate-spin" />
                        ) : (
                            <Eraser className="h-5 w-5" />
                        )}
                    </Button>
                </TooltipTrigger>
                <TooltipContent>
                    <p>Limpiar duplicados de inventario</p>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
};

export default CleanupHeaderWidget;
