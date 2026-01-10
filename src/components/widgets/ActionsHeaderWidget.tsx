import { useState, useEffect } from "react";
import { AlertTriangle, Heart, Package, TrendingDown, ArrowRight, Check, Loader2 } from "lucide-react";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { alertService, Alert } from "@/services/alertService";
import { useAuth } from "@/context/AuthContext";
import { useNavigate } from "react-router-dom";

const ActionsHeaderWidget = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [alerts, setAlerts] = useState<Alert[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchAlerts = async () => {
            if (!user?.uid) return;
            try {
                setLoading(true);
                const topAlerts = await alertService.getTopAlerts(user.uid, 5);
                setAlerts(topAlerts);
            } catch (error) {
                console.error('Error fetching alerts:', error);
                setAlerts([]);
            } finally {
                setLoading(false);
            }
        };

        fetchAlerts();
        const interval = setInterval(fetchAlerts, 120000); // Refresh every 2 minutes
        return () => clearInterval(interval);
    }, [user?.uid]);

    const getAlertIcon = (type: Alert['type']) => {
        const iconClass = "w-4 h-4";
        switch (type) {
            case 'expiring':
                return <AlertTriangle className={`${iconClass} text-orange-500`} />;
            case 'low_stock':
                return <Package className={`${iconClass} text-blue-500`} />;
            case 'high_waste':
                return <TrendingDown className={`${iconClass} text-red-500`} />;
            case 'compliance':
                return <Heart className={`${iconClass} text-pink-500`} />;
            default:
                return <AlertTriangle className={`${iconClass} text-gray-500`} />;
        }
    };

    const getPriorityBadge = (priority: Alert['priority']) => {
        switch (priority) {
            case 'urgent':
                return <Badge variant="destructive" className="text-[10px] px-1 py-0">Urgente</Badge>;
            case 'warning':
                return <Badge variant="default" className="text-[10px] px-1 py-0 bg-orange-500">Aviso</Badge>;
            default:
                return null;
        }
    };

    const handleAction = (alert: Alert) => {
        navigate(alert.actionRoute);
    };

    const urgentCount = alerts.filter(a => a.priority === 'urgent').length;
    const hasAlerts = alerts.length > 0;

    if (loading) {
        return (
            <div className="flex items-center gap-1 px-2 py-1 rounded-md bg-gray-100 animate-pulse">
                <Loader2 className="w-4 h-4 text-gray-400 animate-spin" />
            </div>
        );
    }

    return (
        <Popover>
            <PopoverTrigger asChild>
                <button className="relative flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-100/50 hover:border-amber-200 transition-all group">
                    <AlertTriangle className={`w-4 h-4 ${hasAlerts ? 'text-amber-600' : 'text-gray-400'}`} />
                    {hasAlerts && (
                        <span className="text-xs font-medium text-amber-700">{alerts.length}</span>
                    )}
                    {urgentCount > 0 && (
                        <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
                            {urgentCount}
                        </span>
                    )}
                    {!hasAlerts && (
                        <Check className="w-3 h-3 text-green-500" />
                    )}
                </button>
            </PopoverTrigger>
            <PopoverContent className="w-96 p-0" align="start">
                <div className="p-3 border-b border-gray-100">
                    <div className="flex items-center justify-between">
                        <span className="font-medium text-foreground flex items-center gap-2">
                            <span>🚨</span>
                            Alertas Inteligentes
                        </span>
                        <Badge variant="secondary" className="text-xs">
                            {alerts.length} {alerts.length === 1 ? 'alerta' : 'alertas'}
                        </Badge>
                    </div>
                </div>
                <div className="max-h-80 overflow-y-auto">
                    {alerts.length === 0 ? (
                        <div className="p-4 text-center text-muted-foreground text-sm">
                            <Check className="w-8 h-8 mx-auto mb-2 text-green-500" />
                            <p>No hay alertas activas.</p>
                            <p className="text-xs mt-1">¡Todo está en orden!</p>
                        </div>
                    ) : (
                        alerts.map((alert) => (
                            <div key={alert.id} className="p-3 border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors">
                                <div className="flex items-start gap-2">
                                    <div className={`p-1.5 rounded-full ${alert.type === 'expiring' ? 'bg-orange-100' :
                                            alert.type === 'low_stock' ? 'bg-blue-100' :
                                                alert.type === 'high_waste' ? 'bg-red-100' : 'bg-pink-100'
                                        }`}>
                                        {getAlertIcon(alert.type)}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            <span className="font-medium text-sm text-foreground truncate">
                                                {alert.title}
                                            </span>
                                            {getPriorityBadge(alert.priority)}
                                        </div>
                                        <div className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                                            {alert.message}
                                        </div>
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            className="h-7 px-2 mt-2 text-xs"
                                            onClick={() => handleAction(alert)}
                                        >
                                            {alert.actionLabel}
                                            <ArrowRight className="w-3 h-3 ml-1" />
                                        </Button>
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

export default ActionsHeaderWidget;
