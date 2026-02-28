import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp, Brain } from 'lucide-react';
import { Badge } from "@/components/ui/badge";

interface ComplianceForecastChartProps {
    data: any[];
    loading?: boolean;
    scenario?: 'base' | 'optimistic' | 'crisis';
}

export const ComplianceForecastChart: React.FC<ComplianceForecastChartProps> = ({ 
    data, 
    loading = false, 
    scenario = 'base' 
}) => {
    return (
        <Card className="border-blue-200 bg-blue-50/50">
            <CardHeader>
                <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-blue-900">
                        <Brain className="h-5 w-5 text-blue-600" />
                        AI Waste Prevention Forecast
                    </CardTitle>
                    <Badge variant="outline" className="bg-blue-100 text-blue-800 border-blue-200">
                        LightGBM Model
                    </Badge>
                </div>
                <CardDescription className="text-blue-700">
                    Projected inventory needs to minimize waste and ensure compliance with Law 1/2025.
                </CardDescription>
            </CardHeader>
            <CardContent className="h-[300px]">
                {loading ? (
                    <div className="h-full flex items-center justify-center text-blue-400">
                        Generating AI forecast...
                    </div>
                ) : data.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-blue-400">
                        No forecast data available for this period.
                    </div>
                ) : (
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={data}>
                            <defs>
                                <linearGradient id="colorComplianceDemand" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
                                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#dbeafe" />
                            <XAxis
                                dataKey="date"
                                tickFormatter={(str) => new Date(str).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                stroke="#1e40af"
                                tick={{ fill: '#1e40af' }}
                            />
                            <YAxis stroke="#1e40af" tick={{ fill: '#1e40af' }} />
                            <Tooltip
                                labelFormatter={(label) => new Date(label).toLocaleDateString()}
                                contentStyle={{ backgroundColor: 'white', borderRadius: '8px', border: '1px solid #e2e8f0' }}
                            />
                            <Area
                                type="monotone"
                                dataKey="predicted_demand"
                                stroke="#2563eb"
                                fillOpacity={1}
                                fill="url(#colorComplianceDemand)"
                                name="Projected Demand"
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                )}
            </CardContent>
        </Card>
    );
};
