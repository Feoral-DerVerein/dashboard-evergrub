import { useState, useEffect } from 'react';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
    AlertCircle,
    TrendingUp,
    Package,
    AlertTriangle,
    CheckCircle,
    Sparkles,
    ExternalLink
} from 'lucide-react';
import { AIAlert, AIAlertsService } from '@/services/aiAlertsService';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

interface AINotificationsPanelProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

const severityColors = {
    high: 'bg-red-100 text-red-800 border-red-200',
    medium: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    low: 'bg-blue-100 text-blue-800 border-blue-200',
};

const severityIcons = {
    high: AlertTriangle,
    medium: AlertCircle,
    low: TrendingUp,
};

const typeIcons = {
    waste_risk: AlertTriangle,
    stock_out: Package,
    opportunity: TrendingUp,
    compliance: AlertCircle,
    pricing: Sparkles,
    forecast: TrendingUp,
};

export function AINotificationsPanel({ open, onOpenChange }: AINotificationsPanelProps) {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [alerts, setAlerts] = useState<AIAlert[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (open && user?.uid) {
            loadAlerts();
        }
    }, [open, user?.uid]);

    const loadAlerts = async () => {
        if (!user?.uid) return;

        setLoading(true);
        try {
            const fetchedAlerts = await AIAlertsService.getAlerts(user.uid);
            setAlerts(fetchedAlerts);
        } catch (error) {
            console.error('Error loading alerts:', error);
            toast.error('Error al cargar notificaciones');
        } finally {
            setLoading(false);
        }
    };

    const handleMarkAsRead = async (alertId: string) => {
        await AIAlertsService.markAsRead(alertId);
        setAlerts(prev => prev.map(alert =>
            alert.id === alertId ? { ...alert, read: true } : alert
        ));
    };

    const handleMarkAllAsRead = async () => {
        if (!user?.uid) return;
        await AIAlertsService.markAllAsRead(user.uid);
        setAlerts(prev => prev.map(alert => ({ ...alert, read: true })));
        toast.success('Todas las notificaciones marcadas como leídas');
    };

    const handleAlertClick = (alert: AIAlert) => {
        if (alert.actionUrl) {
            navigate(alert.actionUrl);
            onOpenChange(false);
        }
        if (!alert.read) {
            handleMarkAsRead(alert.id);
        }
    };

    const unreadCount = alerts.filter(a => !a.read).length;

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent className="w-[400px] sm:w-[540px]">
                <SheetHeader>
                    <SheetTitle className="flex items-center gap-2">
                        <Sparkles className="h-5 w-5 text-purple-500" />
                        Alertas de IA
                        {unreadCount > 0 && (
                            <Badge variant="destructive" className="ml-2">
                                {unreadCount} nuevas
                            </Badge>
                        )}
                    </SheetTitle>
                    <SheetDescription>
                        Insights y recomendaciones generadas automáticamente
                    </SheetDescription>
                </SheetHeader>

                <div className="mt-4 flex justify-end">
                    {unreadCount > 0 && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleMarkAllAsRead}
                        >
                            Marcar todas como leídas
                        </Button>
                    )}
                </div>

                <ScrollArea className="h-[calc(100vh-200px)] mt-4">
                    {loading ? (
                        <div className="flex items-center justify-center h-40">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500" />
                        </div>
                    ) : alerts.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-40 text-center">
                            <CheckCircle className="h-12 w-12 text-green-500 mb-3" />
                            <p className="text-sm text-gray-500">
                                ¡Todo en orden! No hay alertas nuevas.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {alerts.map((alert) => {
                                const SeverityIcon = severityIcons[alert.severity];
                                const TypeIcon = typeIcons[alert.type];

                                return (
                                    <div
                                        key={alert.id}
                                        className={`p-4 rounded-lg border-2 transition-all cursor-pointer ${severityColors[alert.severity]
                                            } ${alert.read ? 'opacity-60' : 'opacity-100'}`}
                                        onClick={() => handleAlertClick(alert)}
                                    >
                                        <div className="flex items-start gap-3">
                                            <div className="shrink-0 mt-0.5">
                                                <TypeIcon className="h-5 w-5" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <h4 className="font-semibold text-sm">{alert.title}</h4>
                                                    {!alert.read && (
                                                        <div className="h-2 w-2 rounded-full bg-current shrink-0" />
                                                    )}
                                                </div>
                                                <p className="text-xs mb-2 opacity-90">{alert.message}</p>

                                                <div className="flex items-center justify-between">
                                                    <span className="text-xs opacity-75">
                                                        {alert.createdAt?.toDate().toLocaleDateString('es-ES', {
                                                            month: 'short',
                                                            day: 'numeric',
                                                            hour: '2-digit',
                                                            minute: '2-digit'
                                                        })}
                                                    </span>
                                                    {alert.actionable && alert.action && (
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-6 text-xs px-2"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleAlertClick(alert);
                                                            }}
                                                        >
                                                            {alert.action}
                                                            <ExternalLink className="h-3 w-3 ml-1" />
                                                        </Button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </ScrollArea>

                <div className="mt-4 pt-4 border-t">
                    <p className="text-xs text-gray-500 text-center">
                        Las alertas se generan automáticamente cada hora basándose en tus datos
                    </p>
                </div>
            </SheetContent>
        </Sheet>
    );
}

export default AINotificationsPanel;
