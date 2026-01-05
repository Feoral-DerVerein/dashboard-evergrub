import { useState, useEffect } from 'react';
import { HelpTooltip } from '@/components/dashboard/HelpTooltip';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { predictiveAnalyticsService, SalesPrediction } from '@/services/predictiveAnalyticsService';
import { TrendingUp, Calendar } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useTranslation } from 'react-i18next';

import { useAuth } from '@/context/AuthContext';

const SalesPredictionChart = () => {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const [timeRange, setTimeRange] = useState<'hour' | 'day' | 'week' | 'month'>('day');
  const [productFilter, setProductFilter] = useState<string>('all');
  const [data, setData] = useState<SalesPrediction[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      setIsLoading(true);
      const predictions = await predictiveAnalyticsService.getSalesPrediction(
        user.uid,
        timeRange,
        productFilter === 'all' ? undefined : productFilter
      );
      setData(predictions);
      setIsLoading(false);
    };
    fetchData();
  }, [timeRange, productFilter, user]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const locale = i18n.language === 'en' ? 'en-US' :
      i18n.language === 'es' ? 'es-MX' :
        i18n.language === 'ca' ? 'ca-ES' : 'de-DE';

    switch (timeRange) {
      case 'hour':
        return date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
      case 'day':
        return date.toLocaleDateString(locale, { weekday: 'short', day: 'numeric' });
      case 'week':
        return `W ${Math.ceil(date.getDate() / 7)}`; // Simplified week label
      case 'month':
        return date.toLocaleDateString(locale, { month: 'short' });
      default:
        return '';
    }
  };

  const chartData = data.map((item) => ({
    date: formatDate(item.date),
    actual: item.actual,
    predicted: item.predicted,
    confidence: item.confidence,
  }));

  const CustomDot = (props: any) => {
    const { cx, cy, stroke, value } = props;
    if (!cx || !cy) return null;
    return (
      <g>
        <circle cx={cx} cy={cy} r={6} fill="hsl(var(--background))" stroke={stroke} strokeWidth={2} />
        <circle cx={cx} cy={cy} r={4} fill={stroke} className="animate-pulse" />
        <circle cx={cx} cy={cy} r={12} fill={stroke} opacity={0.2} filter="url(#glow)" />
      </g>
    );
  };

  return (
    <Card className="overflow-hidden border-primary/20 bg-background/50 backdrop-blur-sm">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-primary/10 rounded-lg">
              <TrendingUp className="h-5 w-5 text-primary" />
            </div>
            <CardTitle className="flex items-center gap-2">
              {t('sales_prediction.title')}
              <HelpTooltip kpiName="Predicción de Ventas - Próximos 7 Días" />
            </CardTitle>
          </div>
          <div className="flex gap-2">
            <Select value={timeRange} onValueChange={(value: any) => setTimeRange(value)}>
              <SelectTrigger className="w-32 bg-background/50 border-primary/20">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="hour">{t('sales_prediction.filters.time_range.hourly')}</SelectItem>
                <SelectItem value="day">{t('sales_prediction.filters.time_range.daily')}</SelectItem>
                <SelectItem value="week">{t('sales_prediction.filters.time_range.weekly')}</SelectItem>
                <SelectItem value="month">{t('sales_prediction.filters.time_range.monthly')}</SelectItem>
              </SelectContent>
            </Select>
            <Select value={productFilter} onValueChange={setProductFilter}>
              <SelectTrigger className="w-48 bg-background/50 border-primary/20">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('sales_prediction.filters.products.all')}</SelectItem>
                <SelectItem value="bakery">{t('sales_prediction.filters.products.bakery')}</SelectItem>
                <SelectItem value="drinks">{t('sales_prediction.filters.products.drinks')}</SelectItem>
                <SelectItem value="food">{t('sales_prediction.filters.products.food')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <CardDescription>
          {t('sales_prediction.description')}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-[400px] w-full" />
        ) : (
          <div className="p-4 bg-gradient-to-b from-background/50 to-background border border-primary/10 rounded-xl shadow-inner">
            <ResponsiveContainer width="100%" height={400}>
              <LineChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 10 }}>
                <defs>
                  <linearGradient id="lineGradient" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#06b6d4" /> {/* Cyan */}
                    <stop offset="100%" stopColor="#8b5cf6" /> {/* Violet */}
                  </linearGradient>
                  <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
                  </linearGradient>
                  <filter id="glow" height="300%" width="300%" x="-75%" y="-75%">
                    <feGaussianBlur stdDeviation="4" result="coloredBlur" />
                    <feMerge>
                      <feMergeNode in="coloredBlur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" opacity={0.4} />
                <XAxis
                  dataKey="date"
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  dy={10}
                />
                <YAxis
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) => `€${value}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(17, 24, 39, 0.8)',
                    backdropFilter: 'blur(8px)',
                    border: '1px solid rgba(139, 92, 246, 0.3)',
                    borderRadius: '12px',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.3)',
                  }}
                  itemStyle={{ padding: '4px 0' }}
                  formatter={(value: number, name: string) => [
                    `€${value.toFixed(2)}`,
                    name === 'Actual Sales' ? 'Ventas Reales' : 'Predicción AI'
                  ]}
                />
                <Legend iconType="circle" />
                <Line
                  type="monotone"
                  dataKey="actual"
                  stroke="url(#lineGradient)"
                  strokeWidth={4}
                  name="Actual Sales"
                  dot={<CustomDot />}
                  activeDot={{ r: 8, strokeWidth: 0, fill: '#fff', filter: 'url(#glow)' }}
                  filter="url(#glow)"
                  animationDuration={1500}
                />
                <Line
                  type="monotone"
                  dataKey="predicted"
                  stroke="#ec4899" // Pink for prediction
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  name="Prediction"
                  dot={{ r: 3, fill: '#ec4899', strokeWidth: 0 }}
                  activeDot={{ r: 6, fill: '#ec4899', filter: 'url(#glow)' }}
                  opacity={0.8}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
export default SalesPredictionChart;
