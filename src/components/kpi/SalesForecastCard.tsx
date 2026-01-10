import { Card } from "@/components/ui/card";
import { HelpTooltip } from "@/components/dashboard/HelpTooltip";
import { SalesForecast } from "@/services/dashboardAnalyticsService";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from "recharts";
import { TrendingUp, TrendingDown, Calendar } from "lucide-react";
import { useTranslation } from "react-i18next";

interface SalesForecastCardProps {
  data?: SalesForecast;
  isLoading?: boolean;
}

const SalesForecastCard = ({ data, isLoading }: SalesForecastCardProps) => {
  const { t } = useTranslation();
  if (isLoading) {
    return (
      <Card className="p-6 animate-pulse">
        <div className="h-6 bg-muted rounded w-1/3 mb-4"></div>
        <div className="h-[300px] bg-muted rounded"></div>
      </Card>
    );
  }

  if (!data) return null;

  const chartData = data.next7Days.map((day: any) => {
    const d = new Date(day.fullDate || day.day);
    const dayOfMonth = d.getDate().toString().padStart(2, '0');
    return {
      day: day.day,
      displayLabel: `${day.day} ${dayOfMonth}`, // Unique label like "Mie 07"
      fullDate: day.fullDate || day.day,
      Forecast: day.forecast,
      Actual: day.actual,
      Confidence: day.confidence,
      isToday: day.isToday || day.fullDate === (data as any).isToday
    };
  });

  // Find the unique key for today
  const todayItem = chartData.find(d => d.isToday);
  const todayKey = todayItem?.fullDate;

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      // Format label for tooltip (e.g. Wednesday, January 07)
      const dateObj = new Date(data.fullDate || data.day);
      const fullDateStr = dateObj.toLocaleDateString('es-ES', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric'
      });

      return (
        <div className="bg-white p-4 border border-slate-200 shadow-xl rounded-xl">
          <p className="text-sm font-bold text-slate-900 mb-2 capitalize">{fullDateStr}</p>
          <div className="space-y-1.5">
            {payload.map((entry: any, index: number) => (
              <div key={index} className="flex items-center justify-between gap-8">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
                  <span className="text-xs font-medium text-slate-600">
                    {entry.name === 'Actual' ? 'Ventas Reales' : 'Predicción IA'}
                  </span>
                </div>
                <span className="text-sm font-bold text-slate-900">
                  €{Number(entry.value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            ))}
            {data.Confidence && data.Forecast && (
              <div className="mt-2 pt-2 border-t border-slate-100 italic text-[10px] text-slate-400">
                Confianza del modelo: {Math.round(data.Confidence * 100)}%
              </div>
            )}
          </div>
        </div>
      );
    }
    return null;
  };

  const CustomDot = (props: any) => {
    const { cx, cy, stroke, payload } = props;
    if (!cx || !cy) return null;
    // Don't show dots for future forecasts to keep it clean, or only show for junction/highlight
    const isToday = payload.isToday;
    return (
      <g>
        <circle cx={cx} cy={cy} r={isToday ? 6 : 4} fill="#ffffff" stroke={stroke} strokeWidth={isToday ? 3 : 2} />
        <circle cx={cx} cy={cy} r={isToday ? 4 : 2} fill={stroke} />
        {isToday && <circle cx={cx} cy={cy} r={10} fill={stroke} opacity={0.15} filter="url(#glow)" />}
      </g>
    );
  };

  return (
    <Card className="p-6 bg-white/50 backdrop-blur-sm border-gray-100 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
          {t('cards.sales_forecast.title')}
          <HelpTooltip kpiName={t('cards.sales_forecast.title')} />
        </h3>
        <div className="flex items-center gap-2 px-3 py-1 bg-gray-50 rounded-full border border-gray-100">
          {data.growthVsLastWeek >= 0 ? (
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          ) : (
            <TrendingDown className="w-4 h-4 text-rose-500" />
          )}
          <span className={`text-sm font-bold ${data.growthVsLastWeek >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
            {data.growthVsLastWeek > 0 ? '+' : ''}{data.growthVsLastWeek.toFixed(1)}%
          </span>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4">
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">{t('cards.sales_forecast.total')}</div>
          <div className="text-2xl font-bold text-slate-900">€{data.totalForecast.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
        </div>
        <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-100">
          <div className="text-xs font-medium text-indigo-600 uppercase tracking-wider">Confianza IA</div>
          <div className="text-2xl font-bold text-indigo-900">{data.confidenceScore || 95}%</div>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={320}>
        <LineChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <filter id="glow" height="300%" width="300%" x="-75%" y="-75%">
              <feGaussianBlur stdDeviation="4" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
          <XAxis
            dataKey="fullDate"
            axisLine={false}
            tickLine={false}
            tick={(props) => {
              const { x, y, payload } = props;
              const item = chartData.find(d => d.fullDate === payload.value);
              const isToday = payload.value === todayKey;
              return (
                <g transform={`translate(${x},${y})`}>
                  <text
                    x={0}
                    y={0}
                    dy={16}
                    textAnchor="middle"
                    fill={isToday ? "#3b82f6" : "#64748b"}
                    fontSize={isToday ? 13 : 12}
                    fontWeight={isToday ? "bold" : "normal"}
                  >
                    {item ? item.displayLabel : payload.value}
                  </text>
                  {isToday && (
                    <text x={0} y={32} textAnchor="middle" fill="#3b82f6" fontSize={10} fontWeight="bold">
                      HOY
                    </text>
                  )}
                </g>
              );
            }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#64748b', fontSize: 12 }}
            tickFormatter={(value) => `€${value}`}
            domain={[0, 'auto']}
          />
          <Tooltip
            content={<CustomTooltip />}
            cursor={{ stroke: '#e2e8f0', strokeWidth: 2, strokeDasharray: '4 4' }}
          />
          <Legend
            verticalAlign="top"
            align="right"
            height={36}
            iconType="circle"
            formatter={(value) => <span className="text-xs font-medium text-slate-600">{value === 'Actual' ? 'Ventas Reales' : 'Predicción IA'}</span>}
          />
          {todayKey && (
            <ReferenceLine
              x={todayKey}
              stroke="#3b82f6"
              strokeDasharray="3 3"
              label={{
                position: 'top',
                value: 'HOY',
                fill: '#3b82f6',
                fontSize: 10,
                fontWeight: 'bold'
              }}
            />
          )}
          <Line
            type="monotone"
            dataKey="Actual"
            stroke="#3b82f6"
            strokeWidth={4}
            connectNulls={true}
            dot={<CustomDot stroke="#3b82f6" />}
            activeDot={{ r: 8, strokeWidth: 0, fill: '#3b82f6', filter: 'url(#glow)' }}
            name="Actual"
          />
          <Line
            type="monotone"
            dataKey="Forecast"
            stroke="#475569"
            strokeWidth={2}
            strokeDasharray="4 4"
            connectNulls={true}
            dot={<CustomDot stroke="#475569" />}
            activeDot={{ r: 6, fill: '#475569', filter: 'url(#glow)' }}
            name="Forecast"
          />
        </LineChart>
      </ResponsiveContainer>
    </Card>
  );
};

export default SalesForecastCard;
