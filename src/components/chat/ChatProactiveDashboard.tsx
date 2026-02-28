import React, { useEffect, useState } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { ChatDetectedOpportunities } from "./ChatDetectedOpportunities";
import UnifiedAnalyticsChart from "../analytics/UnifiedAnalyticsChart";

import { Button } from "@/components/ui/button";
import {
    AlertCircle,
    TrendingUp,
    Heart,
    Leaf,
    DollarSign,
    Zap,
    FileText,
    Clock,
    Sparkles,
    ChevronRight,
    ArrowRight,
    ClipboardList
} from "lucide-react";
import { dashboardAnalyticsService, DailyImpactMetrics, UrgentExpiryStats } from '@/services/dashboardAnalyticsService';
import { useAuth } from '@/context/AuthContext';
import {
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from 'date-fns';
import { es, ca } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

interface ChatProactiveDashboardProps {
    onAction: (action: string, params?: any) => void;
    onSuggestion: (suggestion: string) => void;
}

export const ChatProactiveDashboard = React.memo(({ onAction, onSuggestion }: ChatProactiveDashboardProps) => {
    const { user } = useAuth();
    const { t, i18n } = useTranslation();
    const [metrics, setMetrics] = useState<DailyImpactMetrics | null>(null);
    const [expiry, setExpiry] = useState<UrgentExpiryStats | null>(null);
    const [loading, setLoading] = useState(true);

    const dateLocale = i18n.language === 'ca' ? ca : es;

    useEffect(() => {
        const loadData = async () => {
            if (!user) return;
            try {
                const [m, e] = await Promise.all([
                    dashboardAnalyticsService.fetchDailyImpactMetrics(user.uid),
                    dashboardAnalyticsService.fetchUrgentExpiryStats(user.uid)
                ]);
                setMetrics(m);
                setExpiry(e);
            } catch (err) {
                console.error("Error loading proactive dashboard data:", err);
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, [user]);

    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour >= 6 && hour < 12) return t('chat.welcome_screen.greeting_morning');
        if (hour >= 12 && hour < 20) return t('chat.welcome_screen.greeting_afternoon');
        return t('chat.welcome_screen.greeting_night');
    };

    const suggestions: any[] = [];

    if (loading) return <DashboardSkeleton />;

    return (
        <div className="w-full max-w-7xl mx-auto space-y-6 p-4">

            {/* 1. BIENVENIDA */}
            <div className="flex flex-col items-center justify-center text-center pt-8 pb-4" style={{ fontFamily: 'Georgia, serif' }}>
                <div
                    className="animate-[spin_4s_linear_infinite]"
                    style={{
                        width: '200px',
                        height: '200px',
                        borderRadius: '50%',
                        background: 'radial-gradient(circle at 45% 45%, #c8651a 0%, #d4784a 25%, #e0a070 50%, #edd5b8 70%, transparent 85%)',
                        filter: 'blur(28px)',
                        marginBottom: '40px'
                    }}
                />

                <div className="flex items-center justify-center max-w-[80%] animate-in fade-in slide-in-from-bottom-4 duration-700">
                    <div className="bg-white border border-slate-200 px-8 py-6 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] text-center relative overflow-hidden group">
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-500 via-amber-400 to-orange-500" />
                        <h1 className="text-3xl font-bold text-slate-900 mb-2">
                            {getGreeting()}! ☀️
                        </h1>
                        <p className="text-amber-600 text-sm font-bold mb-3 flex items-center justify-center gap-2">
                            <Sparkles className="w-4 h-4" />
                            {t('proactive_dashboard.assistant_name')}
                        </p>
                        <p className="text-slate-500 text-base font-medium flex items-center justify-center gap-2">
                            <Clock className="w-4 h-4" />
                            {format(new Date(), "EEEE, d 'de' MMMM yyyy", { locale: dateLocale })}
                        </p>
                    </div>
                </div>

            </div>

            {/* 2. SECCIÓN URGENTE */}
            {expiry && (expiry.todayCount > 0 || expiry.tomorrowCount > 0) && (
                <div className="animate-in fade-in slide-in-from-top-4 duration-700 delay-200">
                    <Card className="border-red-100 bg-red-50/10 overflow-hidden group backdrop-blur-sm">
                        <CardContent className="p-5 flex items-center justify-between">
                            <div className="flex items-center gap-5">
                                <div className="p-4 bg-red-100 rounded-2xl animate-pulse shadow-sm">
                                    <AlertCircle className="w-7 h-7 text-red-600" />
                                </div>
                                <div>
                                    <p className="text-red-900 font-extrabold text-lg">{t('proactive_dashboard.urgent_expiry_title')}</p>
                                    <p className="text-red-700 text-base">
                                        {t('proactive_dashboard.urgent_expiry_desc', {
                                            count: expiry?.todayCount,
                                            value: new Intl.NumberFormat(i18n.language === 'ca' ? 'ca-ES' : 'es-ES', { style: 'currency', currency: 'EUR' }).format(expiry?.totalValue || 0)
                                        })}
                                    </p>
                                </div>
                            </div>
                            <Button
                                className="bg-red-600 hover:bg-red-700 text-white shadow-lg hover:shadow-red-500/20 transition-all px-6"
                                onClick={() => onAction('view_expiring_urgent')}
                            >
                                {t('proactive_dashboard.manage_now')} <ArrowRight className="w-4 h-4 ml-2" />
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            )}

            {/* 3. RESUMEN DEL DÍA */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-5 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300">
                {metrics && (
                    <>
                        <MetricCard
                            icon={<Zap className="w-6 h-6 text-amber-600" />}
                            value={metrics.savings}
                            label={t('proactive_dashboard.metric_savings')}
                            bg="bg-amber-50/50"
                        />
                        <MetricCard
                            icon={<Leaf className="w-6 h-6 text-emerald-600" />}
                            value={metrics.co2Saved}
                            label={t('proactive_dashboard.metric_co2')}
                            bg="bg-emerald-50/50"
                        />
                        <MetricCard
                            icon={<Heart className="w-6 h-6 text-pink-600" />}
                            value={metrics.donatedMeals}
                            label={t('proactive_dashboard.metric_donations')}
                            bg="bg-pink-50/50"
                        />
                        <MetricCard
                            icon={<TrendingUp className="w-6 h-6 text-blue-600" />}
                            value={metrics.wasteReduction}
                            label={t('proactive_dashboard.metric_waste')}
                            bg="bg-blue-50/50"
                        />
                    </>
                )}
            </div>

            {/* 4. ACCIONES RÁPIDAS */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-400">
                <ActionButton
                    icon="📋"
                    label={t('proactive_dashboard.action_tasks')}
                    onClick={() => onAction('view_tasks')}
                />
                <ActionButton
                    icon="🥗"
                    label={t('proactive_dashboard.action_donation')}
                    onClick={() => onAction('start_donation')}
                />
                <ActionButton
                    icon="⚖️"
                    label={t('proactive_dashboard.action_compliance')}
                    onClick={() => onAction('view_compliance')}
                />
                <ActionButton
                    icon="📊"
                    label={t('proactive_dashboard.action_reports')}
                    onClick={() => onAction('view_reports')}
                />
            </div>

            {/* 5. SECCIÓN ANALYTICS (The WOW factor) */}
            <div className="animate-in fade-in slide-in-from-bottom-6 duration-1000 delay-500">
                <div className="flex items-center gap-3 mb-4 px-2">
                    <div className="p-2 bg-blue-100 rounded-xl">
                        <TrendingUp className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-slate-800 tracking-tight">{t('proactive_dashboard.analytics_title')}</h2>
                        <p className="text-xs text-slate-500">{t('proactive_dashboard.analytics_subtitle')}</p>
                    </div>
                </div>
                <UnifiedAnalyticsChart />
            </div>

        </div>
    );
});

function MetricCard({ icon, value, label, bg }: { icon: any, value: string, label: string, bg: string }) {
    return (
        <div className={`${bg} p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center text-center gap-1 transition-transform hover:scale-[1.02]`}>
            <div className="p-2 bg-slate-50 rounded-full mb-1">{icon}</div>
            <span className="text-xl font-bold text-slate-900 leading-none">{value}</span>
            <span className="text-[10px] font-bold text-slate-400 uppercase leading-none">{label}</span>
        </div>
    );
}

function ActionButton({ onClick, label, icon }: { onClick: () => void, label: string, icon: string }) {
    return (
        <button
            onClick={onClick}
            className="flex flex-col items-center justify-center p-3 bg-white border border-slate-200 rounded-2xl hover:bg-slate-50 hover:border-slate-300 transition-all gap-2 group shadow-sm active:scale-95 h-24"
        >
            <span className="text-2xl group-hover:scale-110 transition-transform">{icon}</span>
            <span className="text-[11px] font-bold text-slate-700 text-center leading-tight">{label}</span>
        </button>
    );
}

function DashboardSkeleton() {
    return (
        <div className="w-full max-w-4xl mx-auto space-y-8 p-4">
            <div className="space-y-2">
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-4 w-48" />
            </div>
            <Skeleton className="h-32 w-full rounded-2xl" />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)}
            </div>
        </div>
    );
}

function ScaleIcon({ className }: { className?: string }) {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
        >
            <path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
            <path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
            <path d="M7 21h10" />
            <path d="M12 3v18" />
            <path d="M3 7h18" />
        </svg>
    );
}
