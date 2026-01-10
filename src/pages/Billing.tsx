import { useState, useEffect } from 'react';
import { httpsCallable } from 'firebase/functions';
import { functions } from '@/lib/firebase';
import { useSubscription } from '@/hooks/useSubscription';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';
import { PLAN_FEATURES } from '@/types/subscription';
import { ApiUsageCard } from '@/components/billing/ApiUsageCard';
import { PricingCard } from '@/components/pricing/PricingCard';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function Billing() {
    const { subscription, loading, isTrialing, getTrialDaysRemaining, hasActiveSubscription } = useSubscription();
    const { user } = useAuth();
    const [upgrading, setUpgrading] = useState(false);
    const { t } = useTranslation();

    // Check for success/canceled query params
    useEffect(() => {
        const query = new URLSearchParams(window.location.search);
        if (query.get('success')) {
            toast.success('¡Suscripción activada con éxito!');
        }
        if (query.get('canceled')) {
            toast.info('Proceso de suscripción cancelado.');
        }
    }, []);

    const handleUpgrade = async () => {
        if (!user) {
            toast.error('Debes iniciar sesión');
            return;
        }

        setUpgrading(true);
        try {
            const createCheckout = httpsCallable(functions, 'createCheckoutSession');
            const { data } = await createCheckout({
                priceId: PLAN_FEATURES.professional.priceId,
                successUrl: `${window.location.origin}/billing?success=true`,
                cancelUrl: `${window.location.origin}/billing?canceled=true`
            }) as { data: { sessionId: string; url: string } };

            if (data.url) {
                window.location.href = data.url;
            }
        } catch (error: any) {
            console.error('Error creating checkout:', error);
            toast.error(error.message || 'Error al crear sesión de pago');
        } finally {
            setUpgrading(false);
        }
    };

    const handleManageBilling = async () => {
        try {
            const createPortal = httpsCallable(functions, 'createPortalSession');
            const { data } = await createPortal({
                returnUrl: `${window.location.origin}/billing`
            }) as { data: { url: string } };

            if (data.url) {
                window.location.href = data.url;
            }
        } catch (error: any) {
            console.error('Error opening portal:', error);
            toast.error(error.message || 'Error al abrir portal');
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    const platformFeatures = [
        "Inventario Inteligente: Rastreo y Alertas de Caducidad",
        "Predicción de Demanda con IA",
        "Acciones Prescriptivas: Auto-Precio y Reposición",
        "Compliance Hub: Informes PDF Automatizados",
        "Acceso al Marketplace: Vende Excedentes",
        "Analítica en Tiempo Real de Ventas y Desperdicio",
        "Soporte Prioritario 24/7"
    ];

    return (
        <div className="min-h-screen bg-background p-6 pb-20 md:pb-6">
            <div className="container mx-auto max-w-5xl">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                    <div>
                        <h1 className="text-3xl font-bold mb-2">Facturación</h1>
                        <p className="text-muted-foreground">Gestiona tu suscripción y métodos de pago</p>
                    </div>
                </div>

                <div className="grid lg:grid-cols-3 gap-8 items-start">
                    <div className="lg:col-span-2">
                        <PricingCard
                            title="Acceso Todo en Uno"
                            subtitle="Plataforma Completa"
                            price="€70"
                            period="/mes"
                            description="Acceso completo al motor de predicción, inventario y cumplimiento."
                            features={platformFeatures}
                            buttonText={
                                hasActiveSubscription
                                    ? "Gestionar Suscripción"
                                    : (upgrading ? "Procesando..." : "Suscribirse con Stripe")
                            }
                            onButtonClick={hasActiveSubscription ? handleManageBilling : handleUpgrade}
                            isPrimary={true}
                            recommended={true}
                        />

                        {hasActiveSubscription && (
                            <div className="mt-4 p-4 bg-muted/50 rounded-lg text-sm text-center">
                                {isTrialing ? (
                                    <p className="text-blue-600 font-medium">
                                        Estás en tu periodo de prueba gratuito. {getTrialDaysRemaining()} días restantes.
                                    </p>
                                ) : (
                                    <p className="text-green-600 font-medium">
                                        Tu suscripción está activa.
                                    </p>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="space-y-6">
                        <ApiUsageCard />

                        {/* Additional Info / Support */}
                        <div className="bg-card rounded-lg border p-6 shadow-sm">
                            <h3 className="font-semibold mb-2">¿Necesitas ayuda?</h3>
                            <p className="text-sm text-muted-foreground mb-4">
                                Si tienes dudas sobre tu facturación o necesitas cambiar tu método de pago.
                            </p>
                            <Button variant="outline" className="w-full" onClick={handleManageBilling}>
                                Ir al Portal de Cliente
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
