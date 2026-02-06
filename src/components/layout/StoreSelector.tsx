import { useState } from 'react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Store, ChevronDown, Check, Building2, LayoutDashboard } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { PINDialog } from "@/components/auth/PINDialog";
import { Badge } from "@/components/ui/badge";

export function StoreSelector({ collapsed }: { collapsed?: boolean }) {
    const { currentStore, stores, switchStore, isGlobalView, currentStoreId } = useStore();
    const [pinDialogOpen, setPinDialogOpen] = useState(false);
    const [targetStoreId, setTargetStoreId] = useState<string | null>(null);

    const handleSelectStore = (storeId: string) => {
        // If selecting the current store, do nothing
        if (storeId === currentStoreId) return;

        // Trigger PIN dialog
        setTargetStoreId(storeId);
        setPinDialogOpen(true);
    };

    const handleSelectGlobal = () => {
        if (isGlobalView) return;

        // Switch to global view (usually no PIN required for Manager going back to dashboard)
        // Or maybe ask for PIN? Let's assume seamless for now as per plan.
        switchStore(null);
    };

    const handlePinSuccess = (pin: string) => {
        // If targetStoreId is set, we are switching. If not, we are just verifying current store access (via badge click)
        const storeToAuth = targetStoreId || currentStoreId;

        if (storeToAuth) {
            const success = switchStore(storeToAuth, pin);
            if (success) {
                setPinDialogOpen(false);
                setTargetStoreId(null);
            }
        }
    };

    const targetStoreName = targetStoreId
        ? stores.find(s => s.id === targetStoreId)?.name
        : '';

    return (
        <>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button
                        variant="outline"
                        className={collapsed
                            ? "w-10 h-10 p-0 justify-center border-dashed"
                            : "w-[180px] justify-between gap-2 border-dashed h-9 text-sm"
                        }
                    >
                        <div className={`flex items-center gap-2 ${collapsed ? 'justify-center w-full' : 'truncate'}`}>
                            {isGlobalView ? (
                                <LayoutDashboard className={collapsed ? "w-5 h-5 text-primary" : "w-3.5 h-3.5 text-primary"} />
                            ) : (
                                <Store className={collapsed ? "w-5 h-5 text-orange-500" : "w-3.5 h-3.5 text-orange-500"} />
                            )}
                            {!collapsed && (
                                <span className="truncate font-medium">
                                    {isGlobalView ? "Sede" : currentStore?.name}
                                </span>
                            )}
                        </div>
                        {!collapsed && <ChevronDown className="w-3.5 h-3.5 text-muted-foreground opacity-50" />}
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-[240px]" align="start">
                    <DropdownMenuLabel className="text-xs text-muted-foreground">
                        Vista Actual
                    </DropdownMenuLabel>

                    <DropdownMenuItem
                        onClick={handleSelectGlobal}
                        className="flex items-center justify-between cursor-pointer"
                    >
                        <div className="flex items-center gap-2">
                            <div className="p-1 rounded bg-primary/10">
                                <LayoutDashboard className="w-4 h-4 text-primary" />
                            </div>
                            <span className="font-medium">Sede Global</span>
                        </div>
                        {isGlobalView && <Check className="w-4 h-4 text-primary" />}
                    </DropdownMenuItem>

                    <DropdownMenuSeparator />

                    <DropdownMenuLabel className="text-xs text-muted-foreground">
                        Sucursales
                    </DropdownMenuLabel>

                    {stores.map((store) => (
                        <DropdownMenuItem
                            key={store.id}
                            onClick={() => handleSelectStore(store.id)}
                            className="flex items-center justify-between cursor-pointer"
                        >
                            <div className="flex items-center gap-2">
                                <Building2 className="w-4 h-4 text-muted-foreground" />
                                <span>{store.name}</span>
                            </div>
                            {currentStoreId === store.id && <Check className="w-4 h-4 text-primary" />}
                        </DropdownMenuItem>
                    ))}

                    <DropdownMenuSeparator />
                    <div className="p-2">
                        <Badge
                            variant="outline"
                            className="w-full justify-center text-xs font-normal cursor-pointer hover:bg-slate-100 transition-colors py-1.5"
                            onClick={() => {
                                setTargetStoreId(null);
                                setPinDialogOpen(true);
                            }}
                        >
                            🔒 PIN Requerido para cambiar
                        </Badge>
                    </div>
                </DropdownMenuContent>
            </DropdownMenu>

            <PINDialog
                open={pinDialogOpen}
                onOpenChange={setPinDialogOpen}
                onSuccess={handlePinSuccess}
                storeName={targetStoreName || currentStore?.name || 'la autorización'}
            />
        </>
    );
}
