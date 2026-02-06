import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Database, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { db, auth } from "@/lib/firebase";
import { collection, writeBatch, doc } from "firebase/firestore";

export const DataInjectionButton = () => {
    const [loading, setLoading] = useState(false);

    const handleInject = async () => {
        const user = auth.currentUser;
        if (!user) {
            toast.error("Debes iniciar sesión primero");
            return;
        }

        if (!confirm("⚠️ ¿Estás seguro? Esto inyectará datos de prueba en tu base de datos de producción.")) {
            return;
        }

        setLoading(true);
        try {
            const batch = writeBatch(db);
            const salesCollection = collection(db, 'sales');
            const now = new Date();
            let count = 0;

            // Generate 30 days of sales data
            for (let i = 0; i < 30; i++) {
                const date = new Date(now);
                date.setDate(date.getDate() - i);

                // 2-5 sales per day
                const salesPerDay = Math.floor(Math.random() * 4) + 2;

                for (let j = 0; j < salesPerDay; j++) {
                    const saleRef = doc(salesCollection);
                    const amount = Math.floor(Math.random() * 100) + 20;

                    batch.set(saleRef, {
                        tenant_id: user.uid,
                        sale_date: date.toISOString(),
                        created_at: date.toISOString(),
                        total_price: amount,
                        amount: amount,
                        products: [
                            {
                                name: 'Producto Prueba ' + Math.floor(Math.random() * 10),
                                quantity: Math.floor(Math.random() * 5) + 1,
                                price: Math.floor(Math.random() * 30) + 10
                            }
                        ],
                        payment_method: Math.random() > 0.5 ? 'card' : 'cash',
                        status: 'completed'
                    });
                    count++;
                }
            }

            await batch.commit();
            toast.success(`✅ ${count} ventas de prueba inyectadas correctamente.`);

        } catch (error) {
            console.error(error);
            toast.error("Error al inyectar datos");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Button
            variant="outline"
            className="w-full md:w-auto border-dashed border-gray-300 text-gray-500 hover:text-gray-900"
            onClick={handleInject}
            disabled={loading}
        >
            {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Database className="w-4 h-4 mr-2" />}
            Generar Datos de Prueba
        </Button>
    );
};
