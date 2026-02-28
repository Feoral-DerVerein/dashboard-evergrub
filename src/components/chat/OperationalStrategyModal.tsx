import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2, Lightbulb, MapPin, Package, Calendar, Move, Tag, MessageCircle } from "lucide-react";
import { geminiService } from "@/services/geminiService";
import { toast } from "sonner";

interface OperationalStrategyModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    product: {
        id?: string | number;
        product_name: string;
        sku?: string;
        lot?: string;
        location?: string;
        quantity?: number;
        price?: number;
        daysLeft?: number;
    } | null;
}

export function OperationalStrategyModal({ open, onOpenChange, product }: OperationalStrategyModalProps) {
    const [strategy, setStrategy] = useState<string>("");
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        const generateStrategy = async () => {
            if (open && product && !strategy) {
                setIsLoading(true);
                try {
                    const result = await geminiService.generateStrategyForProduct(product);
                    setStrategy(result);
                } catch (error) {
                    toast.error("Error al generar la estrategia");
                    onOpenChange(false);
                } finally {
                    setIsLoading(false);
                }
            }
        };

        generateStrategy();

        // Reset strategy when modal closes
        if (!open) {
            setStrategy("");
        }
    }, [open, product]);

    const formatStrategyText = (text: string) => {
        // Simple parser to structure the response based on the AI's standard output format
        // Expected format contains markdown-like bold keys: **Key:** Value

        // If text doesn't contain the expected delimiters, return it as is but cleaned up
        if (!text.includes('**')) {
            return <p className="text-slate-700 leading-relaxed">{text}</p>;
        }

        const sections = [];
        const actionMatch = text.match(/\*\*Acción Física:\*\*(.*?)(?=\*\*|$)/s);
        const priceMatch = text.match(/\*\*Estrategia de Precio:\*\*(.*?)(?=\*\*|$)/s);
        const copyMatch = text.match(/\*\*Copy Sugerido:\*\*(.*?)(?=$)/s);

        if (actionMatch) sections.push({ title: 'Acción Física', content: actionMatch[1].trim(), icon: <Move className="w-4 h-4" />, color: 'bg-blue-50 text-blue-700 border-blue-100' });
        if (priceMatch) sections.push({ title: 'Estrategia de Precio', content: priceMatch[1].trim(), icon: <Tag className="w-4 h-4" />, color: 'bg-green-50 text-green-700 border-green-100' });
        if (copyMatch) sections.push({ title: 'Copy Sugerido', content: copyMatch[1].trim(), icon: <MessageCircle className="w-4 h-4" />, color: 'bg-purple-50 text-purple-700 border-purple-100' });

        if (sections.length === 0) {
            // Fallback if regex fails but ** exists
            return <p className="text-slate-700 leading-relaxed">{text.replace(/\*\*/g, '')}</p>;
        }

        return (
            <div className="grid gap-3 w-full text-left">
                {sections.map((section, idx) => (
                    <div key={idx} className={`p-3 rounded-xl border ${section.color} bg-opacity-50`}>
                        <div className="flex items-start gap-2.5">
                            <div className={`mt-0.5 p-1 rounded-md bg-white bg-opacity-60 shadow-sm shrink-0`}>
                                {section.icon}
                            </div>
                            <div>
                                <h5 className="font-bold text-xs uppercase tracking-wider opacity-80 mb-0.5">{section.title}</h5>
                                <p className="text-sm font-medium leading-normal opacity-90">
                                    {section.content.replace(/^[:\s]+/, '')}
                                </p>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        );
    };

    if (!product) return null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[600px] p-0 overflow-hidden border border-slate-100 shadow-xl bg-white rounded-3xl">
                {/* Minimalist Header */}
                <DialogHeader className="px-8 pt-8 pb-4">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                            <Lightbulb className="w-5 h-5 text-slate-700" />
                        </div>
                        <DialogTitle className="text-xl font-semibold text-slate-900 tracking-tight">
                            Sugerencia IA
                        </DialogTitle>
                    </div>
                    <DialogDescription className="text-slate-400 font-medium text-sm ml-1">
                        Recomendación generada por Alme
                    </DialogDescription>
                </DialogHeader>

                <div className="px-8 space-y-6 pb-6">
                    {/* Product Context - Subtle & Clean */}
                    <div className="flex items-start gap-4 p-4 bg-slate-50/50 border border-slate-100 rounded-2xl">
                        <div className="bg-white p-2 rounded-lg shadow-sm border border-slate-100 shrink-0">
                            <Package className="w-5 h-5 text-slate-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-slate-900 text-base truncate">{product.product_name}</h4>
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-xs text-slate-500 font-medium">
                                <span className="flex items-center gap-1.5">
                                    <MapPin className="w-3.5 h-3.5 opacity-70" /> {product.location || 'N/A'}
                                </span>
                                <span className="flex items-center gap-1.5 text-slate-600">
                                    <Calendar className="w-3.5 h-3.5 opacity-70" /> {product.daysLeft} días restantes
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* AI Strategy Result - Soft & readable */}
                    <div className="relative min-h-[160px] flex items-center justify-center p-6 bg-white border border-slate-100 rounded-2xl shadow-sm">
                        {isLoading ? (
                            <div className="flex flex-col items-center gap-3 py-6 opacity-60">
                                <Loader2 className="w-8 h-8 text-slate-400 animate-spin" />
                                <p className="text-xs font-medium text-slate-400 uppercase tracking-widest">Analizando...</p>
                            </div>
                        ) : (
                            <div className="w-full">
                                {formatStrategyText(strategy)}
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer - Simple High Contrast */}
                <DialogFooter className="px-8 py-6 bg-slate-50/50 border-t border-slate-100 flex-row justify-between items-center sm:justify-between gap-4">
                    <Button
                        variant="ghost"
                        onClick={() => onOpenChange(false)}
                        className="text-slate-400 hover:text-slate-900 hover:bg-transparent transition-colors font-medium text-sm"
                    >
                        Cancelar
                    </Button>
                    <Button
                        onClick={() => {
                            onOpenChange(false);
                        }}
                        disabled={isLoading || !strategy}
                        className="bg-slate-900 hover:bg-slate-800 text-white px-8 h-12 rounded-xl shadow-lg shadow-slate-200 transition-all font-medium text-sm w-full sm:w-auto"
                    >
                        Ok
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
