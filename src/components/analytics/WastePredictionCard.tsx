import { useState, useEffect } from 'react';
import { HelpTooltip } from '@/components/dashboard/HelpTooltip';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { predictiveAnalyticsService, WasteItem } from '@/services/predictiveAnalyticsService';
import { AlertTriangle, TrendingDown, DollarSign, ChevronRight } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Button } from "@/components/ui/button";

import { useAuth } from '@/context/AuthContext';

const WastePredictionCard = () => {
  const { user } = useAuth();
  const [totalValue, setTotalValue] = useState(0);
  const [items, setItems] = useState<WasteItem[]>([]);
  const [trend, setTrend] = useState<Array<{ week: string; value: number }>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isProductsOpen, setIsProductsOpen] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      setIsLoading(true);
      const wasteData = await predictiveAnalyticsService.getWastePrediction(user.uid);
      setTotalValue(wasteData.totalValue);
      setItems(wasteData.items);
      setTrend(wasteData.trend);
      setIsLoading(false);
    };
    fetchData();
  }, [user]);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-full" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-96 w-full" />
        </CardContent>
      </Card>
    );
  }

  const getCauseBadge = (cause: string) => {
    switch (cause) {
      case 'Próxima caducidad':
        return 'destructive';
      case 'Sobrestock':
        return 'default';
      case 'Baja rotación':
      case 'Baja demanda':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-destructive" />
          <CardTitle className="flex items-center gap-2">
            Waste Prediction
            <HelpTooltip kpiName="Predicción de Mermas" />
          </CardTitle>
        </div>
        <CardDescription>
          Estimated losses for this week if no action is taken
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Total Value Alert */}
        <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground mb-1">Predicted Waste</p>
              <div className="flex items-baseline gap-3">
                <div>
                  <p className="text-2xl font-bold text-destructive">
                    €{(totalValue * 0.051).toLocaleString('en-EU', { maximumFractionDigits: 0 })}
                  </p>
                </div>
                <div className="border-l border-border pl-3">
                  <p className="text-2xl font-bold text-destructive">
                    ${(totalValue * 0.056).toLocaleString('en-US', { maximumFractionDigits: 0 })}
                  </p>
                </div>
              </div>
            </div>
            <DollarSign className="h-8 w-8 text-destructive opacity-50" />
          </div>
        </div>

        {/* Trend Chart - Reduced Height */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-foreground">Waste Trend</p>
            <TrendingDown className="h-3 w-3 text-destructive" />
          </div>
          <div className="p-2 bg-card border border-border rounded-lg">
            <ResponsiveContainer width="100%" height={120}>
              <BarChart data={trend} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="wasteGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--destructive))" stopOpacity={0.8} />
                    <stop offset="100%" stopColor="hsl(var(--destructive))" stopOpacity={0.3} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted/30" vertical={false} />
                <XAxis
                  dataKey="week"
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) => `€${value}`}
                />
                <Tooltip
                  cursor={{ fill: 'hsl(var(--muted))', opacity: 0.2 }}
                  contentStyle={{
                    backgroundColor: 'hsl(var(--popover))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                    fontSize: '12px'
                  }}
                  itemStyle={{ padding: 0 }}
                  labelStyle={{ display: 'none' }}
                  formatter={(value: number) => [`€${value}`, '']}
                />
                <Bar
                  dataKey="value"
                  fill="url(#wasteGradient)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={40}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Collapsible Items Breakdown */}
        <div className="space-y-2">
          <Collapsible
            open={isProductsOpen}
            onOpenChange={setIsProductsOpen}
            className="w-full space-y-2"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-foreground">Productos en Riesgo</p>
              <CollapsibleTrigger asChild>
                <Button variant="ghost" size="sm" className="h-6 text-xs p-1 px-2 gap-1 text-muted-foreground hover:text-foreground">
                  <Badge variant="outline" className="text-[10px] px-1 h-4 mr-1">
                    {items.length}
                  </Badge>
                  {isProductsOpen ? 'Ocultar' : 'Ver lista'}
                  <ChevronRight className={`h-3 w-3 transition-transform duration-200 ${isProductsOpen ? 'rotate-90' : ''}`} />
                </Button>
              </CollapsibleTrigger>
            </div>

            <CollapsibleContent className="space-y-2 animate-in transition-all">
              {items.map((item, index) => (
                <div
                  key={index}
                  className="p-2 border border-border rounded-lg space-y-1 bg-white hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="space-y-0.5 flex-1">
                      <p className="font-semibold text-xs text-gray-800">{item.product}</p>
                      <div className="flex items-center gap-2 text-[10px] text-muted-foreground flex-wrap">
                        <span className="font-medium text-gray-900">{item.quantity} un.</span>
                        <span>•</span>
                        <span className="font-medium text-destructive">
                          €{(item.value * 0.051).toFixed(2)}
                        </span>
                        {item.expirationDate && (
                          <>
                            <span>•</span>
                            <span className="text-orange-600 font-medium whitespace-nowrap">Caduca: {item.expirationDate}</span>
                          </>
                        )}
                      </div>
                      {item.salesProbability && (
                        <div className="mt-1 flex items-center gap-1">
                          <span className="text-[9px] text-gray-500">Prob. Venta:</span>
                          <Badge variant={item.salesProbability === 'None' || item.salesProbability === 'Very Low' ? 'destructive' : 'secondary'} className="text-[9px] h-3 px-1">
                            {item.salesProbability}
                          </Badge>
                        </div>
                      )}
                    </div>
                    <Badge variant={getCauseBadge(item.cause)} className="text-[9px] h-4 px-1 max-w-[80px] truncate">
                      {item.cause}
                    </Badge>
                  </div>
                </div>
              ))}
            </CollapsibleContent>
          </Collapsible>
        </div>

        {/* Recommendations */}
        <div className="p-3 bg-primary/5 border border-primary/20 rounded-lg space-y-2">
          <p className="text-xs font-semibold text-foreground flex items-center gap-2">
            <TrendingDown className="h-3 w-3 text-primary" />
            Recommendations
          </p>
          <ul className="space-y-1.5 text-[10px] text-muted-foreground">
            <li className="flex items-start gap-2">
              <span className="text-primary mt-0.5">•</span>
              <span>Reduce French Bread orders by 30% next week</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary mt-0.5">•</span>
              <span>Create 2-for-1 promotion on dairy products expiring soon</span>
            </li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

export default WastePredictionCard;
