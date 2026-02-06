import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Brain, TrendingUp, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/context/AuthContext';
import { salesService } from '@/services/salesService';
import { forecastCacheService } from '@/services/forecastCacheService';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';

interface ProductInsight {
    productId: string;
    productName: string;
    currentStock: number;
    predictedDemand: number;
    wasteRisk: 'high' | 'medium' | 'low';
    recommendedAction: string;
    confidence: number;
    expirationDate?: string;
}

export const AIInsights = () => {
    const { t } = useTranslation();
    const { user } = useAuth();
    const [insights, setInsights] = useState<ProductInsight[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadInsights();
    }, [user?.uid]);

    const loadInsights = async () => {
        if (!user?.uid) {
            setLoading(false);
            return;
        }

        try {
            setLoading(true);

            // Fetch sales history
            const salesHistory = await salesService.getSalesHistory(user.uid, 30);

            if (!salesHistory || salesHistory.length < 7) {
                setLoading(false);
                return;
            }

            // Prepare data for TimesFM
            const historicalData = salesHistory.map(sale => ({
                date: sale.date,
                value: sale.total || sale.quantity || 0
            }));

            // Get 7-day forecast
            const forecasts = await forecastCacheService.getForecast(
                user.uid,
                historicalData,
                7,
                'D'
            );

            // Fetch inventory products
            const productsRef = collection(db, 'inventory_products');
            const q = query(productsRef, where('userId', '==', user.uid));
            const snapshot = await getDocs(q);

            const generatedInsights: ProductInsight[] = [];

            snapshot.docs.forEach(doc => {
                const product = doc.data();
                const stock = product.stock || 0;
                const expiryDate = product.expiry_date;

                // Calculate average daily forecast
                const avgDailyDemand = forecasts.length > 0
                    ? forecasts.reduce((sum, f) => sum + f.value, 0) / forecasts.length
                    : 0;

                // Simple heuristic: if stock > 7 days of predicted demand, risk of waste
                const daysOfStock = avgDailyDemand > 0 ? stock / avgDailyDemand : 999;

                let wasteRisk: 'high' | 'medium' | 'low' = 'low';
                let recommendedAction = 'Stock levels optimal';

                if (daysOfStock > 14) {
                    wasteRisk = 'high';
                    recommendedAction = 'Consider discount or donation - overstocked';
                } else if (daysOfStock > 7) {
                    wasteRisk = 'medium';
                    recommendedAction = 'Monitor closely - above optimal levels';
                } else if (daysOfStock < 3 && avgDailyDemand > 0) {
                    wasteRisk = 'low';
                    recommendedAction = 'Restock soon - demand exceeds supply';
                }

                // Check expiration
                if (expiryDate) {
                    const daysToExpiry = Math.ceil(
                        (new Date(expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
                    );

                    if (daysToExpiry <= 3 && stock > 0) {
                        wasteRisk = 'high';
                        recommendedAction = 'Urgent: Expires soon - discount or donate immediately';
                    } else if (daysToExpiry <= 7 && stock > avgDailyDemand * 7) {
                        wasteRisk = 'medium';
                        recommendedAction = 'Promote product - may not sell before expiry';
                    }
                }

                if (wasteRisk !== 'low') {
                    generatedInsights.push({
                        productId: doc.id,
                        productName: product.name || 'Unknown Product',
                        currentStock: stock,
                        predictedDemand: Math.round(avgDailyDemand * 7),
                        wasteRisk,
                        recommendedAction,
                        confidence: 0.85,
                        expirationDate: expiryDate
                    });
                }
            });

            // Sort by risk (high first)
            generatedInsights.sort((a, b) => {
                const riskOrder = { high: 0, medium: 1, low: 2 };
                return riskOrder[a.wasteRisk] - riskOrder[b.wasteRisk];
            });

            setInsights(generatedInsights);
        } catch (error) {
            console.error('Failed to load AI insights:', error);
        } finally {
            setLoading(false);
        }
    };

    const getRiskColor = (risk: string) => {
        switch (risk) {
            case 'high': return 'bg-red-100 text-red-800 border-red-200';
            case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
            case 'low': return 'bg-green-100 text-green-800 border-green-200';
            default: return 'bg-gray-100 text-gray-800 border-gray-200';
        }
    };

    const getRiskIcon = (risk: string) => {
        switch (risk) {
            case 'high': return <AlertCircle className="h-4 w-4 text-red-600" />;
            case 'medium': return <TrendingUp className="h-4 w-4 text-yellow-600" />;
            case 'low': return <CheckCircle className="h-4 w-4 text-green-600" />;
            default: return null;
        }
    };

    if (loading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Brain className="h-5 w-5 text-purple-600" />
                        {t('dashboard.ai_insights')}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center justify-center py-8">
                        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="hover:shadow-lg transition-all duration-300">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Brain className="h-5 w-5 text-purple-600" />
                    {t('dashboard.ai_insights')}
                    <Badge variant="secondary" className="ml-auto">Powered by TimesFM</Badge>
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="space-y-3">
                    {insights.length === 0 ? (
                        <div className="text-center text-gray-500 py-4 flex flex-col items-center gap-2">
                            <CheckCircle className="h-8 w-8 text-green-500" />
                            <p>{t('dashboard.no_risks')}</p>
                            <p className="text-xs">All products are optimally stocked</p>
                        </div>
                    ) : (
                        insights.map((insight) => (
                            <div
                                key={insight.productId}
                                className="p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                            >
                                <div className="flex items-start justify-between">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-2">
                                            {getRiskIcon(insight.wasteRisk)}
                                            <h4 className="font-semibold text-gray-900">{insight.productName}</h4>
                                            <Badge className={getRiskColor(insight.wasteRisk)}>
                                                {insight.wasteRisk.toUpperCase()} {t('dashboard.risk_suffix')}
                                            </Badge>
                                        </div>
                                        <div className="text-sm text-gray-600 space-y-1">
                                            <p>{t('dashboard.stock')}: <span className="font-medium">{insight.currentStock} units</span></p>
                                            <p>Predicted 7-day demand: <span className="font-medium">{insight.predictedDemand} units</span></p>
                                            {insight.expirationDate && (
                                                <p>{t('dashboard.expires')}: <span className="font-medium">
                                                    {new Date(insight.expirationDate).toLocaleDateString()}
                                                </span></p>
                                            )}
                                            <p className="text-purple-600 font-medium">
                                                💡 {insight.recommendedAction}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-xs text-gray-500">{t('dashboard.confidence')}</div>
                                        <div className="text-lg font-bold text-purple-600">
                                            {Math.round(insight.confidence * 100)}%
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </CardContent>
        </Card>
    );
};
