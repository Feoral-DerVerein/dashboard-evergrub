import { useApiUsage } from '@/hooks/useApiUsage';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Clock, Zap, TrendingUp } from 'lucide-react';

/**
 * ApiUsageCard - Shows API usage stats for the day
 * 
 * @description
 * Displays current API call usage, remaining calls, and time until reset.
 * Visual indication when approaching or at limit.
 */
export function ApiUsageCard() {
    const {
        apiCallsToday,
        totalCallsMonth,
        remainingCalls,
        percentUsed,
        hoursUntilReset,
        limit,
        loading
    } = useApiUsage();

    if (loading) {
        return (
            <Card>
                <CardContent className="pt-6">
                    <div className="animate-pulse">
                        <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                        <div className="h-2 bg-gray-200 rounded w-full"></div>
                    </div>
                </CardContent>
            </Card>
        );
    }

    const getColor = () => {
        if (percentUsed >= 100) return 'text-red-600';
        if (percentUsed >= 80) return 'text-orange-600';
        if (percentUsed >= 50) return 'text-yellow-600';
        return 'text-green-600';
    };

    const getProgressColor = () => {
        if (percentUsed >= 100) return 'bg-red-600';
        if (percentUsed >= 80) return 'bg-orange-500';
        if (percentUsed >= 50) return 'bg-yellow-500';
        return 'bg-green-600';
    };

    return (
        <Card className={percentUsed >= 100 ? 'border-red-200 bg-red-50' : ''}>
            <CardContent className="pt-6">
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                        <Zap className={`w-5 h-5 ${getColor()}`} />
                        <h3 className="font-semibold text-sm">Consultas AI Hoy</h3>
                    </div>
                    <span className={`text-2xl font-bold ${getColor()}`}>
                        {apiCallsToday}/{limit}
                    </span>
                </div>

                <Progress
                    value={percentUsed}
                    className="h-2 mb-3"
                    indicatorClassName={getProgressColor()}
                />

                <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="flex items-center gap-2 text-gray-600">
                        <Zap className="w-4 h-4" />
                        <div>
                            <p className="text-xs text-gray-500">Restantes</p>
                            <p className="font-semibold">{remainingCalls} llamadas</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 text-gray-600">
                        <Clock className="w-4 h-4" />
                        <div>
                            <p className="text-xs text-gray-500">Reset en</p>
                            <p className="font-semibold">{hoursUntilReset}h</p>
                        </div>
                    </div>
                </div>

                {totalCallsMonth > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-200">
                        <div className="flex items-center gap-2 text-gray-600">
                            <TrendingUp className="w-4 h-4" />
                            <div>
                                <p className="text-xs text-gray-500">Este mes</p>
                                <p className="text-sm font-semibold">{totalCallsMonth.toLocaleString()} llamadas</p>
                            </div>
                        </div>
                    </div>
                )}

                {percentUsed >= 100 && (
                    <div className="mt-3 pt-3 border-t border-red-200">
                        <p className="text-xs text-red-600 text-center">
                            Has alcanzado el límite diario. Se resetea a medianoche.
                        </p>
                    </div>
                )}

                {percentUsed >= 80 && percentUsed < 100 && (
                    <div className="mt-3 pt-3 border-t border-orange-200">
                        <p className="text-xs text-orange-600 text-center">
                            ⚠️ Solo {remainingCalls} consultas restantes hoy
                        </p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
