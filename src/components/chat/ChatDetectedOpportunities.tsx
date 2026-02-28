import React, { useEffect, useState } from 'react';
import { ChatProductList } from './ChatProductList';
import { ProductData } from './ChatProductCard';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/context/AuthContext';
import { Skeleton } from '@/components/ui/skeleton';

export function ChatDetectedOpportunities({ onAction }: { onAction: (action: string, product: ProductData) => void }) {
    const { user } = useAuth();
    const [products, setProducts] = useState<ProductData[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchExpiringProducts = async () => {
            if (!user) return;
            try {
                const productsRef = collection(db, "products");
                const q = query(productsRef, where("tenant_id", "==", user.uid));
                const snap = await getDocs(q);

                const today = new Date();
                const nextWeek = new Date(today.getTime() + 14 * 24 * 60 * 60 * 1000); // 2 weeks lookahead

                const expiringProducts = snap.docs
                    .map(d => {
                        const data = d.data();
                        return {
                            id: d.id,
                            ...data,
                            expiryDate: (() => {
                                const val = data.expiration_date || data.expiryDate || data.expirationDate || data.expiry_date;
                                if (!val) return new Date();
                                return val.toDate ? val.toDate() : new Date(val);
                            })(),
                            stock: (() => {
                                const val = data.stock_quantity ?? data.quantity ?? data.stock ?? 0;
                                return Number(val) || 0;
                            })()
                        };
                    })
                    .filter(p => {
                        if (!p.expiryDate) return false;
                        const expDate = p.expiryDate instanceof Date ? p.expiryDate : new Date(p.expiryDate);
                        return expDate >= today && expDate <= nextWeek;
                    })
                    .sort((a, b) => {
                        const dateA = a.expiryDate instanceof Date ? a.expiryDate : new Date(a.expiryDate);
                        const dateB = b.expiryDate instanceof Date ? b.expiryDate : new Date(b.expiryDate);
                        return dateA.getTime() - dateB.getTime();
                    })
                    .slice(0, 5) as unknown as ProductData[];

                setProducts(expiringProducts);
            } catch (err) {
                console.error("Error fetching expiring products for dashboard:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchExpiringProducts();
    }, [user]);

    if (loading) {
        return (
            <div className="w-full space-y-4 pt-4">
                <Skeleton className="h-24 w-full rounded-2xl" />
                <Skeleton className="h-24 w-full rounded-2xl" />
                <Skeleton className="h-24 w-full rounded-2xl" />
            </div>
        );
    }

    if (products.length === 0) {
        return null; // Do not show section if no expiring products
    }

    return (
        <div className="w-full">
            <ChatProductList
                products={products}
                title="Próximos a Vencer"
                onAction={onAction}
                actions={['relocate', 'donate', 'register_waste', 'flash_sale']}
            />
        </div>
    );
}
