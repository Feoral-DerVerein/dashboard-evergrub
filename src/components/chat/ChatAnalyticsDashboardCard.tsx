import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import UnifiedAnalyticsChart from '@/components/analytics/UnifiedAnalyticsChart';
import { BarChart3 } from 'lucide-react';

export interface AnalyticsDashboardData {
    message?: string;
}

interface ChatAnalyticsDashboardCardProps {
    data?: AnalyticsDashboardData;
}

/**
 * ChatAnalyticsDashboardCard
 * 
 * Displays the unified analytics dashboard in chat context.
 * Wraps the UnifiedAnalyticsChart component to show sales, forecast, pricing, and inventory data.
 */
export function ChatAnalyticsDashboardCard({ data }: ChatAnalyticsDashboardCardProps) {
    return (
        <Card className="w-full border border-gray-100 shadow-sm overflow-hidden bg-white/50 backdrop-blur-sm">
            <CardHeader className="p-4 pb-2">
                <div className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-blue-600" />
                    <CardTitle className="text-base font-semibold text-gray-800">
                        Dashboard de Analytics
                    </CardTitle>
                </div>
                <CardDescription className="text-xs text-gray-600">
                    {data?.message || 'Análisis consolidado de ventas, pronósticos, precios e inventario'}
                </CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0">
                {/* Embed the full UnifiedAnalyticsChart component */}
                <div className="mt-2">
                    <UnifiedAnalyticsChart />
                </div>
            </CardContent>
        </Card>
    );
}
