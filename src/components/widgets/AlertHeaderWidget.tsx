import { useState, useEffect } from "react";
import { Bell, AlertTriangle, AlertCircle, Info, Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { dashboardAnalyticsService, Alert } from "@/services/dashboardAnalyticsService";
import { useAuth } from "@/context/AuthContext";

const AlertHeaderWidget = () => {
    const { user } = useAuth();
    const { t } = useTranslation();
    const [alerts, setAlerts] = useState<Alert[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchAlerts = async () => {
            try {
                setLoading(true);
                if (user?.uid) {
                    const data = await dashboardAnalyticsService.getAlerts(user.uid);
                    setAlerts(data || []);
                } else {
                    // Default/demo alert
                    setAlerts([{
                        title: "Sistema Saludable",
                        titleCode: "alert.system_healthy.title",
                        description: "No hay alertas críticas en este momento.",
                        descriptionCode: "alert.system_healthy.description",
                        severity: "info",
                        timestamp: new Date().toISOString()
                    }]);
                }
            } catch (error) {
                console.error('Error fetching alerts:', error);
                setAlerts([]);
            } finally {
                setLoading(false);
            }
        };

        fetchAlerts();
        const interval = setInterval(fetchAlerts, 60000); // Refresh every minute
        return () => clearInterval(interval);
    }, [user?.uid]);

    const getAlertIcon = (severity: string) => {
        const iconClass = "w-4 h-4";
        switch (severity) {
            case 'critical':
                return <AlertTriangle className={`${iconClass} text-red-500`} />;
            case 'warning':
                return <AlertCircle className={`${iconClass} text-amber-500`} />;
            default:
                return <Info className={`${iconClass} text-blue-500`} />;
        }
    };

    const criticalCount = alerts.filter(a => a.severity === 'critical').length;
    const warningCount = alerts.filter(a => a.severity === 'warning').length;
    const hasIssues = criticalCount > 0 || warningCount > 0;

    if (loading) {
        return (
            <div className="flex items-center gap-1 px-2 py-1 rounded-md bg-gray-100 animate-pulse">
                <Bell className="w-4 h-4 text-gray-400" />
            </div>
        );
    }

    return (
        <Popover>
            <PopoverTrigger asChild>
                <button className="relative flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gradient-to-r from-gray-50 to-slate-50 border border-gray-100/50 hover:border-gray-200 transition-all group">
                    <Bell className={`w-4 h-4 ${hasIssues ? 'text-amber-600' : 'text-gray-600'}`} />
                    {hasIssues && (
                        <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                            {criticalCount + warningCount}
                        </span>
                    )}
                    {!hasIssues && alerts.length > 0 && (
                        <Check className="w-3 h-3 text-green-500" />
                    )}
                </button>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-0" align="end">
                <div className="p-3 border-b border-gray-100">
                    <div className="flex items-center justify-between">
                        <span className="font-medium text-foreground">{t('cards.alert_center.title', 'Notifications')}</span>
                        <Badge variant="secondary" className="text-xs">
                            {alerts.length} {alerts.length === 1 ? 'alerta' : 'alertas'}
                        </Badge>
                    </div>
                </div>
                <div className="max-h-72 overflow-y-auto">
                    {alerts.length === 0 ? (
                        <div className="p-4 text-center text-muted-foreground text-sm">
                            <Info className="w-6 h-6 mx-auto mb-2 opacity-50" />
                            {t('cards.alert_center.no_alerts', 'No hay alertas')}
                        </div>
                    ) : (
                        alerts.map((alert, idx) => (
                            <div key={idx} className="p-3 border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors">
                                <div className="flex items-start gap-2">
                                    {getAlertIcon(alert.severity)}
                                    <div className="flex-1 min-w-0">
                                        <div className="font-medium text-sm text-foreground truncate">
                                            {alert.titleCode ? t(alert.titleCode, alert.title) : alert.title}
                                        </div>
                                        <div className="text-xs text-muted-foreground line-clamp-2">
                                            {alert.descriptionCode
                                                ? t(alert.descriptionCode, { ...alert.descriptionParams, defaultValue: alert.description })
                                                : alert.description}
                                        </div>
                                        <div className="text-[10px] text-muted-foreground mt-1">
                                            {new Date(alert.timestamp).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </PopoverContent>
        </Popover>
    );
};

export default AlertHeaderWidget;
