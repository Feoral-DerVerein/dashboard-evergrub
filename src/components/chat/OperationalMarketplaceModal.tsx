import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Zap, ShoppingBag, Euro, Wallet, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { marketplaceService } from "@/services/marketplaceService";
import { useAuth } from "@/context/AuthContext";

interface OperationalMarketplaceModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSuccess?: (quantity: number) => void;
    product: {
        id?: string | number;
        product_name: string;
        sku?: string;
        lot?: string;
        location?: string;
        quantity?: number;
        price?: number;
    } | null;
}

const PLATFORMS = [
    {
        id: "tgtg",
        name: "Too Good To Go",
        color: "bg-teal-900",
        // Direct SVG is often more reliable than thumb links
        logo: "https://upload.wikimedia.org/wikipedia/commons/1/15/Too_Good_To_Go_Logo_v2.svg",
        icon: ShoppingBag
    },
    {
        id: "glovo",
        name: "Glovo Market",
        color: "bg-yellow-400",
        logo: "https://upload.wikimedia.org/wikipedia/en/8/82/Glovo_logo.svg",
        icon: Zap
    },
    {
        id: "uber_eats",
        name: "Uber Eats",
        color: "bg-black",
        logo: "https://upload.wikimedia.org/wikipedia/commons/b/b3/Uber_Eats_2020_logo.svg",
        icon: Wallet
    }
];

export function OperationalMarketplaceModal({ open, onOpenChange, onSuccess, product }: OperationalMarketplaceModalProps) {
    const [quantity, setQuantity] = useState<number>(0);
    const [price, setPrice] = useState<string>("0");
    const [platform, setPlatform] = useState<string>(PLATFORMS[0].id);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const { user } = useAuth();

    // ... rest of state and effects

    useEffect(() => {
        if (open && product) {
            setQuantity(product.quantity || 1);
            // Suggest 50% discount
            setPrice(((product.price || 0) * 0.5).toFixed(2));
        }
    }, [open, product]);

    const handleConfirm = async () => {
        if (!product || !user) return;
        setIsSubmitting(true);

        try {
            // Pass product_id explicitly for stock tracking
            await marketplaceService.createListing(user?.uid || '', {
                platform: platform as any,
                product_name: product.product_name,
                quantity: parseInt(quantity as any),
                original_price: Number(product.price),
                discounted_price: Number(price),
                listing_time: new Date().toISOString(),
                product_id: product.id // Add this field
            } as any); // Cast to any to bypass strict type check for now if interface not updated

            const platformName = PLATFORMS.find(p => p.id === platform)?.name;
            toast.success("Oferta Publicada", {
                description: `${quantity} uds de ${product.product_name} listadas en ${platformName}.`
            });
            if (onSuccess) onSuccess(quantity);
            onOpenChange(false);
        } catch (error) {
            console.error("Marketplace listing failed:", error);
            toast.error("Error al publicar la oferta.");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!product) return null;

    const selectedPlatform = PLATFORMS.find(p => p.id === platform);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[550px] p-0 overflow-hidden border-none shadow-2xl">
                <div className="bg-gradient-to-br from-amber-500 to-amber-600 px-6 py-8 text-white">
                    <DialogHeader>
                        <DialogTitle className="text-2xl font-black flex items-center gap-3 text-white tracking-tight">
                            <div className="bg-white/20 p-2 rounded-xl backdrop-blur-sm">
                                <Zap className="w-6 h-6" />
                            </div>
                            Publicar en Market
                        </DialogTitle>
                        <DialogDescription className="text-amber-100 text-sm font-medium mt-1">
                            Publica ofertas estratégicas para evitar el desperdicio y recuperar valor.
                        </DialogDescription>
                    </DialogHeader>
                </div>

                <div className="p-6 space-y-6">
                    {/* Product Summary Card */}
                    <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex flex-col items-center text-center">
                        <div className="w-full">
                            <h4 className="font-extrabold text-slate-900 text-lg truncate tracking-tight">{product.product_name}</h4>
                            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 mt-1">
                                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                                    Precio Original: {product.price}€
                                </span>
                                <span className="text-slate-300">•</span>
                                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                                    Stock: {product.quantity} uds
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-3 col-span-2">
                            <Label className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">Seleccionar Marketplace</Label>
                            <div className="grid grid-cols-3 gap-3">
                                {PLATFORMS.map(p => (
                                    <MarketplaceButton key={p.id} platform={p} selected={platform === p.id} onSelect={() => setPlatform(p.id)} />
                                ))}
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="quantity" className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">Cantidad</Label>
                            <div className="relative">
                                <Input
                                    id="quantity"
                                    type="number"
                                    className="h-12 bg-white border-slate-200 rounded-xl focus:ring-amber-500 text-lg font-black text-slate-900 text-center"
                                    value={quantity}
                                    onChange={(e) => setQuantity(Number(e.target.value))}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="price" className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">Precio Oferta (€)</Label>
                            <div className="relative">
                                <Input
                                    id="price"
                                    type="number"
                                    step="0.01"
                                    className="h-12 bg-white border-slate-200 rounded-xl focus:ring-amber-500 text-lg font-black text-slate-900 text-center pl-8"
                                    value={price}
                                    onChange={(e) => setPrice(e.target.value)}
                                />
                                <Euro className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            </div>
                        </div>
                    </div>

                    <div className="bg-amber-50 p-3 rounded-xl flex gap-3 items-start border border-amber-100">
                        <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                        <p className="text-[11px] text-amber-800 font-medium leading-relaxed">
                            Al publicar en <strong>{selectedPlatform?.name}</strong>, aceptas las condiciones del marketplace. El producto debe estar disponible para recogida en el tiempo acordado.
                        </p>
                    </div>
                </div>

                <DialogFooter className="p-6 bg-slate-50 border-t border-slate-100 flex-col sm:flex-row gap-3">
                    <Button variant="ghost" onClick={() => onOpenChange(false)} className="w-full sm:w-auto h-12 rounded-xl font-bold text-slate-500 hover:text-slate-700 hover:bg-slate-200">
                        Cancelar
                    </Button>
                    <Button
                        onClick={handleConfirm}
                        disabled={isSubmitting || quantity <= 0}
                        className="w-full sm:w-auto flex-1 h-12 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-black shadow-lg shadow-amber-200 transition-all hover:scale-[1.02] active:scale-[0.98]"
                    >
                        {isSubmitting ? "Publicando..." : "Publicar Oferta"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

function MarketplaceButton({ platform, selected, onSelect }: { platform: any, selected: boolean, onSelect: () => void }) {
    const [imageError, setImageError] = useState(false);

    return (
        <button
            onClick={onSelect}
            className={`
                relative overflow-hidden group
                flex flex-col items-center justify-center gap-2 p-3 rounded-2xl border transition-all duration-300 h-28
                ${selected
                    ? 'bg-amber-50/50 border-amber-500 ring-2 ring-amber-500 shadow-lg shadow-amber-100'
                    : 'bg-white border-slate-200 hover:border-amber-300 hover:shadow-md hover:-translate-y-0.5'}
            `}
        >
            <div className={`
                w-12 h-12 rounded-full flex items-center justify-center transition-transform duration-300 group-hover:scale-110
                ${platform.logo && !imageError ? 'bg-white' : platform.color + ' text-white shadow-sm'}
            `}>
                {platform.logo && !imageError ? (
                    <img
                        src={platform.logo}
                        alt={platform.name}
                        className="w-full h-full object-contain p-0.5"
                        onError={() => setImageError(true)}
                    />
                ) : (
                    <platform.icon className="w-6 h-6" />
                )}
            </div>
            <span className={`
                text-[10px] font-bold leading-tight text-center line-clamp-2 transition-colors
                ${selected ? 'text-amber-900' : 'text-slate-600 group-hover:text-slate-900'}
            `}>
                {platform.name}
            </span>

            {selected && (
                <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            )}
        </button>
    );
}
