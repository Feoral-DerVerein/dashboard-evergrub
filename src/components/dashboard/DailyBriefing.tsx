import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    AlertTriangle,
    TrendingUp,
    Truck,
    ChevronRight,
    Clock,
    Leaf,
    DollarSign
} from "lucide-react";
import { pricingService } from '@/services/pricingService';
import { donationService } from '@/services/donationService';
import { useAuth } from '@/context/AuthContext';
import { Skeleton } from "@/components/ui/skeleton";
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface BriefingData {
    expiryAlerts: number;
    potentialWasteValue: number;
    pendingDonations: number;
    nextPickup?: string;
    forecastTrend: number; // percentage
    topCategoryForecast: string;
}

interface DailyBriefingProps {
    onAction: (action: string) => void;
}

export function DailyBriefing({ onAction }: DailyBriefingProps) {
    const { user } = useAuth();
    const [data, setData] = useState<BriefingData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadBriefing = async () => {
            if (!user) return;

            try {
                // 1. Get Pricing Alerts
                const opportunities = await pricingService.getOpportunities(user.uid);
                const criticalItems = opportunities.filter(o => o.action !== 'hold');
                const totalValue = criticalItems.reduce((acc, item) =>
                    acc + (item.currentPrice * 10), 0); // Est. avg quantity 10 for demo

                // 2. Get Donation Status
                const donations = await donationService.getPendingProposals(user.uid);
                const scheduled = donations.filter(d => d.status === 'scheduled');
                const nextDonation = scheduled.length > 0
                    ? scheduled[0].pickup_time
                    : undefined;

                // 3. Simulate TimeFM Insight (Mock for consistency)
                const mockForecast = {
                    trend: 18,
                    category: 'Frescos y Elaborados'
                };

                setData({
                    expiryAlerts: criticalItems.length,
                    potentialWasteValue: totalValue,
                    pendingDonations: donations.length,
                    nextPickup: nextDonation,
                    forecastTrend: mockForecast.trend,
                    topCategoryForecast: mockForecast.category
                });
            } catch (error) {
                console.error("Error loading briefing:", error);
            } finally {
                setLoading(false);
            }
        };

        loadBriefing();
    }, [user]);

    if (loading) {
        return <BriefingSkeleton />;
    }

    if (!data) return null;

    // Determine greeting based on time
    const hour = new Date().getHours();
    const greeting = hour < 12 ? "Buenos días" : "Hola de nuevo";

    return (
        <div className="w-full max-w-4xl mx-auto space-y-6 slide-in-from-bottom-5 animate-in duration-700">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-2">
                <div>
                    <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-gray-900 to-gray-600">
                        {greeting}, Equipo Ametller.
                    </h1>
                    <p className="text-gray-500 mt-1">
                        Resumen operativo del {format(new Date(), "d 'de' MMMM", { locale: es })}
                    </p>
                </div>
                <div className="flex items-center gap-2 bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full text-sm font-medium border border-emerald-100">
                    <Leaf className="w-4 h-4" />
                    <span>Obj. Desperdicio 0: En camino</span>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Card 1: Critical Alerts (Pricing) */}
                <Card className="border-l-4 border-l-amber-500 shadow-sm hover:shadow-md transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-gray-500 uppercase tracking-wide">
                            Atención Requerida
                        </CardTitle>
                        <AlertTriangle className="h-4 w-4 text-amber-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-baseline gap-2">
                            <span className="text-3xl font-bold text-gray-900">{data.expiryAlerts}</span>
                            <span className="text-sm text-gray-500">productos</span>
                        </div>
                        <p className="text-xs text-amber-600 mt-1 font-medium">
                            Riesgo inminente de caducidad
                        </p>
                        <div className="mt-4 pt-4 border-t border-gray-100">
                            <div className="flex justify-between items-center mb-3 text-sm">
                                <span className="text-gray-600">Valor en riesgo:</span>
                                <span className="font-semibold text-gray-900">{data.potentialWasteValue.toFixed(2)} €</span>
                            </div>
                            <Button
                                onClick={() => onAction('pricing_alerts')}
                                className="w-full bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200"
                                variant="outline"
                            >
                                Gestionar ahora <ChevronRight className="w-4 h-4 ml-1" />
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                {/* Card 2: Logistics (Donations) */}
                <Card className="border-l-4 border-l-blue-500 shadow-sm hover:shadow-md transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-gray-500 uppercase tracking-wide">
                            Logística Inversa
                        </CardTitle>
                        <Truck className="h-4 w-4 text-blue-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-baseline gap-2">
                            <span className="text-3xl font-bold text-gray-900">{data.pendingDonations}</span>
                            <span className="text-sm text-gray-500">recogidas pendientes</span>
                        </div>
                        {data.nextPickup ? (
                            <p className="text-xs text-blue-600 mt-1 font-medium flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                Próxima: {format(new Date(data.nextPickup), "HH:mm 'h'")} (Cáritas)
                            </p>
                        ) : (
                            <p className="text-xs text-gray-400 mt-1">No hay recogidas hoy</p>
                        )}
                        <div className="mt-4 pt-4 border-t border-gray-100">
                            <div className="flex justify-between items-center mb-3 text-sm">
                                <span className="text-gray-600">Estado:</span>
                                <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                                    {data.pendingDonations > 0 ? 'En proceso' : 'Al día'}
                                </Badge>
                            </div>
                            <Button
                                onClick={() => onAction('donations')}
                                className="w-full bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200"
                                variant="outline"
                            >
                                Ver Albaranes <ChevronRight className="w-4 h-4 ml-1" />
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                {/* Card 3: Forecast (TimeFM) */}
                <Card className="border-l-4 border-l-purple-500 shadow-sm hover:shadow-md transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-gray-500 uppercase tracking-wide">
                            Previsión Demanda
                        </CardTitle>
                        <TrendingUp className="h-4 w-4 text-purple-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-baseline gap-2">
                            <span className="text-3xl font-bold text-gray-900">+{data.forecastTrend}%</span>
                            <span className="text-sm text-gray-500">vs semana anterior</span>
                        </div>
                        <p className="text-xs text-purple-600 mt-1 font-medium">
                            Pico esperado en {data.topCategoryForecast}
                        </p>
                        <div className="mt-4 pt-4 border-t border-gray-100">
                            <div className="flex justify-between items-center mb-3 text-sm">
                                <span className="text-gray-600">Modelo:</span>
                                <span className="flex items-center gap-1 font-semibold text-gray-800">
                                    <img src="/google-g-logo.png" className="w-3 h-3" alt="G" /> TimeFM
                                </span>
                            </div>
                            <Button
                                onClick={() => onAction('forecast')}
                                className="w-full bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200"
                                variant="outline"
                            >
                                Ver Análisis <ChevronRight className="w-4 h-4 ml-1" />
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

function BriefingSkeleton() {
    return (
        <div className="w-full max-w-4xl mx-auto space-y-6">
            <div className="space-y-2">
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-4 w-48" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[1, 2, 3].map(i => (
                    <Skeleton key={i} className="h-48 w-full rounded-xl" />
                ))}
            </div>
        </div>
    );
}
