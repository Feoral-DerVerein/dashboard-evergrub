import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Check, X, Zap } from "lucide-react";

export interface FlashSalePlatform {
    id: string;
    name: string;
    emoji: string;
    color: string;
    offerType: string;
}

export interface FlashSaleProduct {
    id: string;
    name: string;
    price: number;
    quantity: number;
    image?: string;
}

interface FlashSaleDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    product: FlashSaleProduct | null;
    onConfirm: (platform: string, productId: string) => void;
}

const PLATFORMS: FlashSalePlatform[] = [
    { id: 'uber_eats', name: 'Uber Eats', emoji: '🟢', color: 'bg-green-50 border-green-200', offerType: 'Descuento directo' },
    { id: 'glovo', name: 'Glovo', emoji: '🟡', color: 'bg-yellow-50 border-yellow-200', offerType: 'Promoción 2x1' },
    { id: 'tgtg', name: 'Too Good To Go', emoji: '🎒', color: 'bg-blue-50 border-blue-200', offerType: 'Pack Sorpresa' },
    { id: 'just_eat', name: 'Just Eat', emoji: '🔴', color: 'bg-red-50 border-red-200', offerType: 'Oferta menú' },
];

const PLATFORM_INSTRUCTIONS = {
    uber_eats: (product: FlashSaleProduct) => ({
        title: "UBER EATS",
        steps: [
            "Ve a la **Tablet de Uber** → Marketing.",
            "Selecciona **\"Crear Oferta\"**.",
            "Elige el tipo: **\"Descuento en Artículo\"**.",
        ],
        data: {
            "Producto": product.name,
            "Descuento": "50%",
            "Precio Final": `${(product.price * 0.5).toFixed(2)}€`,
            "Límite": `Hasta fin de existencias (${product.quantity} uds)`,
        },
        note: "💰 Margen retenido: 25%",
    }),
    glovo: (product: FlashSaleProduct) => ({
        title: "GLOVO",
        steps: [
            "Abre **Glovo Manager** en el ordenador.",
            "Ve a **Promociones** → Nueva Promoción.",
            "Selecciona tipo: **\"2x1 en producto\"**.",
        ],
        data: {
            "Producto": product.name,
            "Promoción": "2x1 (Paga 1, Lleva 2)",
            "Stock disponible": `${product.quantity} unidades`,
            "Duración": "Hasta fin de stock",
        },
        note: "📊 Comisión Glovo: 15-25%",
    }),
    tgtg: (product: FlashSaleProduct) => ({
        title: "TOO GOOD TO GO",
        steps: [
            "Abre la **App \"TGTG Store\"** en el móvil.",
            "Ve a **\"Stock para hoy\"**.",
            `Pulsa el botón **+** hasta sumar **${Math.ceil(product.quantity / 3)} packs**.`,
        ],
        data: {
            "Valor total": `${product.quantity * product.price}€`,
            "Packs a crear": `${Math.ceil(product.quantity / 3)} packs sorpresa`,
            "Precio por pack": "3.99€ (aprox)",
            "Hora límite recogida": "21:00h",
        },
        note: `⏱️ Tiempo estimado de venta: 2 horas`,
    }),
    just_eat: (product: FlashSaleProduct) => ({
        title: "JUST EAT",
        steps: [
            "Accede al **Portal de Restaurante** Just Eat.",
            "Ve a **Ofertas** → Crear Oferta Nueva.",
            "Selecciona: **\"Oferta de Producto Individual\"**.",
        ],
        data: {
            "Producto": product.name,
            "Descuento": "40%",
            "Precio promocional": `${(product.price * 0.6).toFixed(2)}€`,
            "Unidades": product.quantity,
        },
        note: "🎯 Visibilidad: Aparecerá en sección \"Ofertas\" de la app",
    }),
};

export function FlashSaleDialog({ open, onOpenChange, product, onConfirm }: FlashSaleDialogProps) {
    const [selectedPlatform, setSelectedPlatform] = useState<string | null>(null);
    const [showInstructions, setShowInstructions] = useState(false);

    const handlePlatformSelect = (platformId: string) => {
        setSelectedPlatform(platformId);
        setShowInstructions(true);
    };

    const handleConfirm = () => {
        if (selectedPlatform && product) {
            onConfirm(selectedPlatform, product.id);
            handleClose();
        }
    };

    const handleClose = () => {
        setSelectedPlatform(null);
        setShowInstructions(false);
        onOpenChange(false);
    };

    const instructions = selectedPlatform && product ? PLATFORM_INSTRUCTIONS[selectedPlatform as keyof typeof PLATFORM_INSTRUCTIONS](product) : null;

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="max-w-2xl">
                {!showInstructions ? (
                    <>
                        <DialogHeader>
                            <DialogTitle>
                                ¿En qué plataforma quieres activar la oferta?
                            </DialogTitle>
                        </DialogHeader>

                        <div className="space-y-3 py-4">
                            <p className="text-sm text-muted-foreground mb-4">
                                Selecciona el canal de venta para <strong>{product?.name}</strong>
                            </p>

                            <div className="space-y-2">
                                {PLATFORMS.map((platform) => (
                                    <button
                                        key={platform.id}
                                        className="w-full text-left p-4 rounded-lg border-2 hover:border-blue-500 hover:bg-blue-50 transition-colors"
                                        onClick={() => handlePlatformSelect(platform.id)}
                                    >
                                        <div className="font-semibold">{platform.name}</div>
                                        <div className="text-sm text-muted-foreground">{platform.offerType}</div>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="flex justify-end">
                            <Button variant="outline" onClick={handleClose}>
                                Cancelar
                            </Button>
                        </div>
                    </>
                ) : (
                    <>
                        <DialogHeader>
                            <DialogTitle>
                                🚀 Activación Manual: {instructions?.title}
                            </DialogTitle>
                        </DialogHeader>

                        <div className="space-y-6 py-4 max-h-[60vh] overflow-y-auto">
                            {/* Instructions */}
                            <div>
                                <h4 className="font-semibold mb-3">Instrucción para Encargado:</h4>
                                <ol className="space-y-2">
                                    {instructions?.steps.map((step, index) => (
                                        <li key={index} className="flex gap-3 text-sm">
                                            <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-semibold">
                                                {index + 1}
                                            </span>
                                            <span dangerouslySetInnerHTML={{ __html: step.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />
                                        </li>
                                    ))}
                                </ol>
                            </div>

                            {/* Data to Copy */}
                            <Card className="bg-slate-50">
                                <CardHeader>
                                    <CardTitle className="text-sm">Datos a copiar:</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-2">
                                    {Object.entries(instructions?.data || {}).map(([key, value]) => (
                                        <div key={key} className="flex justify-between text-sm">
                                            <span className="text-muted-foreground">{key}:</span>
                                            <span className="font-semibold">{value}</span>
                                        </div>
                                    ))}
                                </CardContent>
                            </Card>

                            {/* Note */}
                            {instructions?.note && (
                                <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
                                    <p className="text-sm text-blue-800">{instructions.note}</p>
                                </div>
                            )}
                        </div>

                        <div className="flex gap-2 justify-end">
                            <Button
                                variant="outline"
                                onClick={() => setShowInstructions(false)}
                                className="flex items-center gap-2"
                            >
                                <X className="w-4 h-4" />
                                Volver
                            </Button>
                            <Button
                                onClick={handleConfirm}
                                className="flex items-center gap-2 bg-green-600 hover:bg-green-700"
                            >
                                <Check className="w-4 h-4" />
                                ✅ Listo, oferta activa
                            </Button>
                        </div>
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}
