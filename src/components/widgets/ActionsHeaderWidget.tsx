import { useState, useEffect } from "react";
import { Lightbulb, ShoppingCart, Tag, Heart, ArrowRight, Check, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { smartInventoryService, PrescriptiveAction } from "@/services/SmartInventoryService";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

const ActionsHeaderWidget = () => {
    const { user } = useAuth();
    const { t } = useTranslation();
    const [actions, setActions] = useState<PrescriptiveAction[]>([]);
    const [loading, setLoading] = useState(true);
    const [executingId, setExecutingId] = useState<string | null>(null);

    useEffect(() => {
        const fetchActions = async () => {
            if (!user) return;
            try {
                setLoading(true);
                const realActions = await smartInventoryService.generatePrescriptiveActions(user.uid);
                setActions(realActions || []);
            } catch (error) {
                console.error('Error fetching prescriptive actions:', error);
                setActions([]);
            } finally {
                setLoading(false);
            }
        };

        fetchActions();
        const interval = setInterval(fetchActions, 120000); // Refresh every 2 minutes
        return () => clearInterval(interval);
    }, [user?.uid]);

    const handleExecute = async (action: PrescriptiveAction) => {
        setExecutingId(action.id);
        const success = await smartInventoryService.executeAction(action);

        if (success) {
            toast.success(`Acción ejecutada: ${action.title}`);
            setActions(prev => prev.filter(a => a.id !== action.id));
        } else {
            toast.error("Error al ejecutar la acción");
        }
        setExecutingId(null);
    };

    const getActionIcon = (type: string) => {
        const iconClass = "w-4 h-4";
        switch (type) {
            case 'restock':
                return <ShoppingCart className={`${iconClass} text-blue-500`} />;
            case 'promo':
                return <Tag className={`${iconClass} text-orange-500`} />;
            case 'donate':
                return <Heart className={`${iconClass} text-pink-500`} />;
            default:
                return <Lightbulb className={`${iconClass} text-yellow-500`} />;
        }
    };

    const urgentCount = actions.filter(a => a.priority === 'high').length;
    const hasActions = actions.length > 0;

    if (loading) {
        return (
            <div className="flex items-center gap-1 px-2 py-1 rounded-md bg-gray-100 animate-pulse">
                <Lightbulb className="w-4 h-4 text-gray-400" />
            </div>
        );
    }

    return (
        <Popover>
            <PopoverTrigger asChild>
                <button className="relative flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-100/50 hover:border-amber-200 transition-all group">
                    <Lightbulb className={`w-4 h-4 ${hasActions ? 'text-amber-600' : 'text-gray-400'}`} />
                    {hasActions && (
                        <span className="text-xs font-medium text-amber-700">{actions.length}</span>
                    )}
                    {urgentCount > 0 && (
                        <span className="absolute -top-1 -right-1 w-4 h-4 bg-orange-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                            !
                        </span>
                    )}
                    {!hasActions && (
                        <Check className="w-3 h-3 text-green-500" />
                    )}
                </button>
            </PopoverTrigger>
            <PopoverContent className="w-96 p-0" align="start">
                <div className="p-3 border-b border-gray-100">
                    <div className="flex items-center justify-between">
                        <span className="font-medium text-foreground flex items-center gap-2">
                            <span>💡</span>
                            {t('actions.title', 'Acciones Prescriptivas IA')}
                        </span>
                        <Badge variant="secondary" className="text-xs">
                            {actions.length} {actions.length === 1 ? 'acción' : 'acciones'}
                        </Badge>
                    </div>
                </div>
                <div className="max-h-80 overflow-y-auto">
                    {actions.length === 0 ? (
                        <div className="p-4 text-center text-muted-foreground text-sm">
                            <Check className="w-8 h-8 mx-auto mb-2 text-green-500" />
                            <p>No hay acciones pendientes.</p>
                            <p className="text-xs mt-1">¡Todo está en orden!</p>
                        </div>
                    ) : (
                        actions.map((action) => (
                            <div key={action.id} className="p-3 border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors">
                                <div className="flex items-start gap-2">
                                    <div className={`p-1.5 rounded-full ${action.type === 'restock' ? 'bg-blue-100' :
                                        action.type === 'promo' ? 'bg-orange-100' : 'bg-pink-100'
                                        }`}>
                                        {getActionIcon(action.type)}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            <span className="font-medium text-sm text-foreground truncate">
                                                {action.titleKey ? t(action.titleKey, action.titleParams) as string : action.title}
                                            </span>
                                            {action.priority === 'high' && (
                                                <Badge variant="destructive" className="text-[10px] px-1 py-0">{t('common.urgent', 'Urgente') as string}</Badge>
                                            )}
                                        </div>
                                        <div className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                                            {action.descriptionKey ? t(action.descriptionKey, action.descriptionParams) as string : action.description}
                                        </div>
                                        <div className="text-xs text-green-600 font-medium mt-1">
                                            {action.impactKey ? t(action.impactKey, action.impactParams) as string : action.impact}
                                        </div>
                                        {action.suggestedPrice && (
                                            <div className="text-xs text-orange-600 font-medium">
                                                {t('actions.suggestedPrice', 'Precio sugerido') as string}: ${action.suggestedPrice}
                                            </div>
                                        )}
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            className="h-7 px-2 mt-2 text-xs"
                                            onClick={() => handleExecute(action)}
                                            disabled={!!executingId}
                                        >
                                            {executingId === action.id ? (
                                                <Loader2 className="h-3 w-3 animate-spin" />
                                            ) : (
                                                <>
                                                    {t('actions.execute', 'Ejecutar') as string}
                                                    <ArrowRight className="w-3 h-3 ml-1" />
                                                </>
                                            )}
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
