import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/context/AuthContext';
import { salesService } from '@/services/salesService';
import { forecastCacheService } from '@/services/forecastCacheService';
import { Loader2 } from 'lucide-react';

interface ChartDataPoint {
    date: string;
    actual?: number;
    forecast?: number;
}

export const DemandForecastChart: React.FC = () => {
    const { t } = useTranslation();
    const { user } = useAuth();
    const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchForecastData = async () => {
            if (!user?.uid) {
                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                setError(null);

                // Fetch historical sales data (last 30 days)
                const salesHistory = await salesService.getSalesHistory(user.uid, 30);

                if (!salesHistory || salesHistory.length < 7) {
                    setError('Insufficient historical data. Need at least 7 days of sales.');
                    setLoading(false);
                    return;
                }

                // Prepare data for TimesFM
                const historicalData = salesHistory.map(sale => ({
                    date: sale.date,
                    value: sale.total || sale.quantity || 0
                }));

                // Get 7-day forecast from TimesFM (with caching)
                const forecasts = await forecastCacheService.getForecast(
                    user.uid,
                    historicalData,
                    7,
                    'D'
                );

                // Combine historical and forecast data for chart
                const combined: ChartDataPoint[] = [];

                // Add last 7 days of actual data
                const recentHistory = salesHistory.slice(-7);
                recentHistory.forEach(sale => {
                    combined.push({
                        date: sale.date,
                        actual: sale.total || sale.quantity || 0
                    });
                });

                // Add forecast data
                forecasts.forEach(forecast => {
                    combined.push({
                        date: forecast.timestamp,
                        forecast: Math.round(forecast.value)
                    });
                });

                setChartData(combined);
            } catch (err) {
                console.error('Error fetching forecast data:', err);
                setError('Failed to load forecast data');
            } finally {
                setLoading(false);
            }
        };

        fetchForecastData();
    }, [user?.uid]);

    return (
        <Card className="hover:shadow-lg transition-all duration-300">
            <CardHeader>
                <CardTitle className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                    {t('dashboard.forecast.title')}
                    {loading && <Loader2 className="h-4 w-4 animate-spin text-gray-400" />}
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="h-[300px] w-full">
                    {loading ? (
                        <div className="h-full w-full flex items-center justify-center">
                            <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
                        </div>
                    ) : error ? (
                        <div className="h-full w-full flex flex-col items-center justify-center text-muted-foreground bg-gray-50/50 rounded-lg border border-dashed">
                            <p className="text-sm font-medium text-orange-600">{error}</p>
                            <p className="text-xs mt-1 opacity-70">Add more sales data to see predictions</p>
                        </div>
                    ) : chartData.length === 0 ? (
                        <div className="h-full w-full flex flex-col items-center justify-center text-muted-foreground bg-gray-50/50 rounded-lg border border-dashed">
                            <p className="text-sm font-medium">No forecast data available yet</p>
                            <p className="text-xs mt-1 opacity-70">Connect POS to see real predictions</p>
                        </div>
                    ) : (
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={chartData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                <XAxis
                                    dataKey="date"
                                    stroke="#888888"
                                    fontSize={12}
                                    tickFormatter={(value) => new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                />
                                <YAxis
                                    stroke="#888888"
                                    fontSize={12}
                                />
                                <Tooltip
                                    contentStyle={{
                                        backgroundColor: 'rgba(255, 255, 255, 0.95)',
                                        border: '1px solid #e5e7eb',
                                        borderRadius: '8px',
                                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                                    }}
                                />
                                <Legend />
                                <Line
                                    type="monotone"
                                    dataKey="actual"
                                    stroke="#3b82f6"
                                    strokeWidth={2}
                                    dot={{ fill: '#3b82f6', r: 4 }}
                                    name={t('dashboard.forecast.actual')}
                                    connectNulls
                                />
                                <Line
                                    type="monotone"
                                    dataKey="forecast"
                                    stroke="#10b981"
                                    strokeWidth={2}
                                    strokeDasharray="5 5"
                                    dot={{ fill: '#10b981', r: 4 }}
                                    name={t('dashboard.forecast.forecasted')}
                                    connectNulls
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    )}
                </div>
            </CardContent>
        </Card>
    );
};
