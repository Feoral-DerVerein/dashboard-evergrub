import React, { memo } from 'react';
import { ChatProductCard } from '@/components/chat/ChatProductCard';
import { ChatActionCard } from '@/components/chat/ChatActionCard';
import { ChatChartCard } from '@/components/chat/ChatChartCard';
import { ChatAlertCard } from '@/components/chat/ChatAlertCard';
import { ChatMoneyCard } from '@/components/chat/ChatMoneyCard';
import { ChatBatchActionCard } from '@/components/chat/ChatBatchActionCard';
import { ChatPredictorCard } from '@/components/chat/ChatPredictorCard';
import { ChatComplianceCard } from '@/components/chat/ChatComplianceCard';
import { ChatWastePredictionCard } from '@/components/chat/ChatWastePredictionCard';
import { ChatDashboardSummaryCard } from '@/components/chat/ChatDashboardSummaryCard';
import { ChatRiskEngineCard } from '@/components/chat/ChatRiskEngineCard';
import { ChatTopProductsCard } from '@/components/chat/ChatTopProductsCard';
import { ChatAlertsCard } from '@/components/chat/ChatAlertsCard';
import { ChatProductSalesPredictionCard } from '@/components/chat/ChatProductSalesPredictionCard';
import { ChatProductList } from '@/components/chat/ChatProductList';
import { OperationalTasksCard } from '@/components/chat/OperationalTasksCard';
import { ChatAuditRouteCard } from '@/components/chat/ChatAuditRouteCard';
import { ChatDemandForecastCard } from '@/components/chat/ChatDemandForecastCard';
import { ChatOptimalPricingCard } from '@/components/chat/ChatOptimalPricingCard';
import { AutoDiagnosisCard } from '@/components/chat/AutoDiagnosisCard';
import { ChatProductLifecycleCard } from '@/components/chat/ChatProductLifecycleCard';
import { ChatInventoryOptimizerCard } from '@/components/chat/ChatInventoryOptimizerCard';
import { ChatAnalyticsDashboardCard } from '@/components/chat/ChatAnalyticsDashboardCard';
// import { DemandPredictionDashboard } from '@/components/dashboard/demand/DemandPredictionDashboard';
import { SalesPredictionCard } from '@/components/chat/SalesPredictionCard';
import { AuditRouteCard } from '@/components/chat/AuditRouteCard';
import ChatEnvironmentalImpactCard from '@/components/chat/ChatEnvironmentalImpactCard';
import ChatProductCarbonFootprintCard from '@/components/chat/ChatProductCarbonFootprintCard';
import ChatSustainabilityDashboardCard from '@/components/chat/ChatSustainabilityDashboardCard';
import { AlmeRecommendationsCard } from '@/components/chat/AlmeRecommendationsCard';
import { GlobalReportsCard } from '@/components/chat/GlobalReportsCard';
import { AISupplyChainInsights } from '@/components/supply-chain/AISupplyChainInsights';

interface ChatMessageComponentProps {
    type: string;
    data: any;
    onAction: (action: string, data: any) => void;
    onGenerateCert?: (data: any) => void;
}

export const ChatMessageComponent = memo(({ type, data, onAction, onGenerateCert }: ChatMessageComponentProps) => {
    switch (type) {
        case 'product_card':
            return <ChatProductCard product={data} onAction={onAction} />;
        case 'action_card':
            return <ChatActionCard action={data} onExecute={(val) => onAction(data.actionValue === val ? data.type : val, data)} />;
        case 'chart_card':
            return <ChatChartCard chartData={data} />;
        case 'alert_card':
            return <ChatAlertCard data={data} onAction={(act) => onAction(act, data)} />;
        case 'money_card':
            return <ChatMoneyCard data={data} />;
        case 'batch_action':
            return <ChatBatchActionCard data={data} onConfirm={() => onAction('batch_confirm', data)} />;
        case 'predictor_card':
            return <ChatPredictorCard data={data} />;
        case 'compliance_card':
            return <ChatComplianceCard data={data} onGenerateCert={onGenerateCert ? (d) => onGenerateCert(d) : undefined} />;
        case 'waste_prediction':
            return <ChatWastePredictionCard data={data} />;
        case 'waste_card':
            return <ChatWastePredictionCard data={data} />;
        case 'dashboard_summary':
            return <ChatDashboardSummaryCard data={data} />;
        case 'risk_engine':
            return <ChatRiskEngineCard data={data} />;
        case 'top_products':
            return <ChatTopProductsCard data={data} />;
        case 'alerts_card':
            return <ChatAlertsCard data={data} />;
        case 'product_prediction':
            return <ChatProductSalesPredictionCard
                productName={data.productName}
                forecast={data.forecast}
                totalUnits={data.totalUnits}
                avgDaily={data.avgDaily}
                trend={data.trend}
            />;
        case 'product_list':
            return <ChatProductList products={data.products} onAction={onAction} />;
        case 'operational_tasks':
            return <OperationalTasksCard tasks={data.tasks} />;
        case 'audit_route_card':
            return <ChatAuditRouteCard data={data} />;
        case 'demand_forecast':
            return <ChatDemandForecastCard
                forecast={data.forecast}
                totalDemand={data.totalDemand}
                avgDaily={data.avgDaily}
                peakDay={data.peakDay}
            />;
        case 'optimal_pricing_card':
            return <ChatOptimalPricingCard
                recommendations={data.recommendations}
                totalProducts={data.totalProducts}
                avgDiscount={data.avgDiscount}
                potentialRevenue={data.potentialRevenue}
            />;
        case 'auto_diagnosis':
            return <AutoDiagnosisCard data={data} />;
        case 'product_lifecycle':
            return <ChatProductLifecycleCard data={data} />;
        case 'inventory_optimizer':
            return <ChatInventoryOptimizerCard data={data} />;
        case 'analytics_dashboard':
            return <ChatAnalyticsDashboardCard data={data} />;
        case 'demand_dashboard':
            return <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-slate-500 italic">Panel de predicción de demanda no disponible</div>;
        case 'product_sales_prediction':
            return <SalesPredictionCard productName={data.productName} data={data.data} />;
        case 'environmental_impact':
            return <ChatEnvironmentalImpactCard data={data} />;
        case 'product_carbon_footprint':
            return <ChatProductCarbonFootprintCard data={data} />;
        case 'sustainability_dashboard':
            return <ChatSustainabilityDashboardCard data={data} />;
        case 'alme_recommendations':
            return <AlmeRecommendationsCard data={data} />;
        case 'global_reports':
            return <GlobalReportsCard />;
        case 'ai_supply_chain':
            return <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-sm"><AISupplyChainInsights /></div>;
        default:
            return null;
    }
});
