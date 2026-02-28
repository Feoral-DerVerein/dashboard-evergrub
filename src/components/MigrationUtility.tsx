import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { migrateTaskLocations } from '@/migrations/cleanTaskLocations';
import { toast } from 'sonner';
import { Wrench } from 'lucide-react';

/**
 * Utility component to run one-time data migrations
 * Add this to a page temporarily to run migrations
 */
export function MigrationUtility() {
    const [running, setRunning] = useState(false);

    const handleMigration = async () => {
        if (!confirm('¿Estás seguro de que quieres ejecutar la migración de ubicaciones?')) {
            return;
        }

        setRunning(true);
        toast.info('Iniciando migración...');

        try {
            await migrateTaskLocations();
            toast.success('✅ Migración completada exitosamente');
        } catch (error) {
            console.error('Error en migración:', error);
            toast.error('❌ Error en la migración');
        } finally {
            setRunning(false);
        }
    };

    return (
        <Card className="border-orange-200 bg-orange-50">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Wrench className="h-5 w-5" />
                    Utilidad de Migración
                </CardTitle>
                <CardDescription>
                    Limpia la palabra "Sección" de las ubicaciones en tareas operativas existentes
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Button
                    onClick={handleMigration}
                    disabled={running}
                    variant="outline"
                    className="bg-white"
                >
                    {running ? 'Migrando...' : 'Ejecutar Migración'}
                </Button>
                <p className="text-xs text-slate-500 mt-2">
                    ⚠️ Ejecutar solo una vez. Actualiza todas las tareas en Firestore.
                </p>
            </CardContent>
        </Card>
    );
}
