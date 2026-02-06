import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, Minus, Package } from "lucide-react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, Area, AreaChart } from "recharts";

interface ForecastDataPoint {
  timestamp: string;
  value: number;
  lo_90?: number;
  hi_90?: number;
}

interface ChatProductSalesPredictionCardProps {
  productName: string;
  forecast: ForecastDataPoint[];
  totalUnits: number;
  avgDaily: number;
  trend: 'up' | 'down' | 'stable';
}

export const ChatProductSalesPredictionCard = ({
  productName,
  forecast,
  totalUnits,
  avgDaily,
  trend
}: ChatProductSalesPredictionCardProps) => {
  // Format forecast data for chart
  const chartData = forecast.map(point => ({
    date: new Date(point.timestamp).toLocaleDateString('es-ES', { month: 'short', day: 'numeric' }),
    value: Math.round(point.value),
    lo: point.lo_90 ? Math.round(point.lo_90) : undefined,
    hi: point.hi_90 ? Math.round(point.hi_90) : undefined
  }));

  const getTrendIcon = () => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="h-4 w-4 text-green-600" />;
      case 'down':
        return <TrendingDown className="h-4 w-4 text-red-600" />;
      default:
        return <Minus className="h-4 w-4 text-gray-600" />;
    }
  };

  const getTrendColor = () => {
    switch (trend) {
      case 'up':
        return 'bg-green-50 text-green-700 border-green-200';
      case 'down':
        return 'bg-red-50 text-red-700 border-red-200';
      default:
        return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  const getTrendLabel = () => {
    switch (trend) {
      case 'up':
        return 'Creciente';
      case 'down':
        return 'Decreciente';
      default:
        return 'Estable';
    }
  };

  return (
    <Card className="w-full max-w-sm shadow-lg bg-white overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-blue-50 p-2 rounded-lg">
              <Package className="h-4 w-4 text-blue-600" />
            </div>
            <div>
              <CardTitle className="text-sm font-semibold text-gray-800">
                {productName}
              </CardTitle>
              <p className="text-xs text-gray-500 mt-0.5">Predicción 7 días</p>
            </div>
          </div>
          <Badge variant="outline" className={`${getTrendColor()} border flex items-center gap-1`}>
            {getTrendIcon()}
            {getTrendLabel()}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-blue-50 p-3 rounded-lg">
            <p className="text-xs text-blue-600 font-medium">Total Esperado</p>
            <p className="text-2xl font-bold text-blue-900 mt-1">
              {Math.round(totalUnits)}
            </p>
            <p className="text-xs text-blue-600 mt-0.5">unidades</p>
          </div>
          <div className="bg-indigo-50 p-3 rounded-lg">
            <p className="text-xs text-indigo-600 font-medium">Promedio Diario</p>
            <p className="text-2xl font-bold text-indigo-900 mt-1">
              {Math.round(avgDaily)}
            </p>
            <p className="text-xs text-indigo-600 mt-0.5">unidades/día</p>
          </div>
        </div>

        {/* Chart */}
        <div className="h-[160px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="date"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                fontSize={10}
                tickLine={false}
                axisLine={false}
                width={30}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'white',
                  borderRadius: '8px',
                  border: '1px solid #e5e7eb',
                  fontSize: '12px'
                }}
                formatter={(value: any) => [`${Math.round(value)} unidades`, 'Predicción']}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke="#3b82f6"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorValue)"
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="#3b82f6"
                strokeWidth={2}
                dot={{ r: 3, fill: "#3b82f6" }}
                activeDot={{ r: 5 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Footer note */}
        <div className="text-xs text-gray-500 text-center pt-2 border-t border-gray-100">
          Basado en historial de ventas y patrones de demanda
        </div>
      </CardContent>
    </Card>
  );
};
