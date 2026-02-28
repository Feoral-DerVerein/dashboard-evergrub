import React, { useState } from 'react';
import { ChatProductCard, ProductData } from './ChatProductCard';
import { Button } from "@/components/ui/button";
import { ChevronDown, Loader2 } from "lucide-react";

interface ChatProductCarouselProps {
    products: ProductData[];
    onAction: (action: string, product: ProductData) => void;
}

export function ChatProductCarousel({ products, onAction }: ChatProductCarouselProps) {
    const [visibleCount, setVisibleCount] = useState(3);
    const [loading, setLoading] = useState(false);

    const handleLoadMore = () => {
        setLoading(true);
        // Simulate a slight network delay to make the AI feel "thinking" or retrieving
        setTimeout(() => {
            setVisibleCount(prev => Math.min(prev + 3, products.length));
            setLoading(false);
        }, 600);
    };

    const hasMore = visibleCount < products.length;

    return (
        <div className="flex flex-col gap-4 w-full max-w-2xl">
            {products.slice(0, visibleCount).map((product) => (
                <ChatProductCard
                    key={product.id}
                    product={product}
                    actions={['relocate', 'donate', 'register_waste', 'flash_sale']}
                    onAction={onAction}
                />
            ))}

            {hasMore && (
                <div className="flex justify-center mt-2">
                    <Button
                        variant="outline"
                        onClick={handleLoadMore}
                        disabled={loading}
                        className="rounded-full bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-all shadow-sm pe-4 ps-4"
                    >
                        {loading ? (
                            <Loader2 className="w-4 h-4 mr-2 animate-spin text-slate-400" />
                        ) : (
                            <ChevronDown className="w-4 h-4 mr-2 text-slate-400" />
                        )}
                        ¿Deseas ver más productos?
                    </Button>
                </div>
            )}

            {!hasMore && products.length > 3 && (
                <p className="text-center text-xs text-slate-400 mt-2 italic">
                    Has llegado al final de la lista.
                </p>
            )}
        </div>
    );
}
