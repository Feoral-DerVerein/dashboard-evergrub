import React, { createContext, useContext, useState, useEffect } from 'react';
import { toast } from 'sonner';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/context/AuthContext';

export interface Store {
    id: string;
    name: string;
    location: string;
    pin: string;
    type: 'store' | 'warehouse';
}

interface StoreContextType {
    currentStoreId: string | null;
    currentStore: Store | null;
    stores: Store[];
    isGlobalView: boolean;
    switchStore: (storeId: string | null, pin?: string) => boolean;
    verifyPin: (storeId: string, pin: string) => boolean;
    isLoading: boolean;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export function StoreProvider({ children }: { children: React.ReactNode }) {
    const { user } = useAuth();
    const [currentStoreId, setCurrentStoreId] = useState<string | null>(null);
    const [stores, setStores] = useState<Store[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    // Fetch Stores (Integrations)
    useEffect(() => {
        if (!user?.uid) {
            setStores([]);
            setIsLoading(false);
            return;
        }

        const q = query(
            collection(db, 'integrations'),
            where('tenantId', '==', user.uid),
            where('status', '==', 'active')
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const fetchedStores: Store[] = snapshot.docs.map(doc => {
                const data = doc.data();
                return {
                    id: doc.id,
                    name: data.location_nick || data.platform || 'Store',
                    location: data.location_id || 'Unknown',
                    // PIN Logic:
                    // 1. Look for 'pin' field in DB.
                    // 2. Fallback to '1234' for demo purposes if not set.
                    pin: data.pin || '1234',
                    type: 'store'
                };
            });
            setStores(fetchedStores);
            setIsLoading(false);
        }, (error) => {
            console.error("Error fetching stores:", error);
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, [user?.uid]);

    const currentStore = currentStoreId ? stores.find(s => s.id === currentStoreId) || null : null;
    const isGlobalView = currentStoreId === null;

    const verifyPin = (storeId: string, pin: string): boolean => {
        const store = stores.find(s => s.id === storeId);
        if (!store) return false;
        return store.pin === pin;
    };

    const switchStore = (storeId: string | null, pin?: string): boolean => {
        // Switch to Global View
        if (storeId === null) {
            setCurrentStoreId(null);
            toast.success("Vista Global: Todas las sedes");
            return true;
        }

        // Switch to Specific Store
        if (pin) {
            if (verifyPin(storeId, pin)) {
                setCurrentStoreId(storeId);
                const store = stores.find(s => s.id === storeId);
                toast.success(`Acceso concedido: ${store?.name}`);
                return true;
            } else {
                toast.error("PIN Incorrecto");
                return false;
            }
        }

        return false;
    };

    return (
        <StoreContext.Provider value={{
            currentStoreId,
            currentStore,
            stores,
            isGlobalView,
            switchStore,
            verifyPin,
            isLoading
        }}>
            {children}
        </StoreContext.Provider>
    );
}

export function useStore() {
    const context = useContext(StoreContext);
    if (context === undefined) {
        throw new Error('useStore must be used within a StoreProvider');
    }
    return context;
}
