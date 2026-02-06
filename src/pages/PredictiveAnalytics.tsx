
import { useState, useEffect, Suspense, lazy, memo, useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { predictiveAnalyticsService } from '@/services/predictiveAnalyticsService';
import { useAuth } from '@/context/AuthContext';
import { useTranslation } from 'react-i18next';
import { ChartSkeleton } from '@/components/ui/chart-skeleton';

// Eager load: Primary chart (above the fold)
import SalesPredictionChart from '@/components/analytics/SalesPredictionChart';

// Lazy load: Secondary charts (below the fold)
const ProductLifecycleCard = lazy(() => import('@/components/analytics/ProductLifecycleCard'));
const WastePredictionCard = lazy(() => import('@/components/analytics/WastePredictionCard'));
const ClimateFactorsCard = lazy(() => import('@/components/analytics/ClimateFactorsCard'));
const EventsCalendar = lazy(() => import('@/components/analytics/EventsCalendar'));
const DailyProductionPlan = lazy(() => import('@/components/analytics/DailyProductionPlan'));

const PredictiveAnalytics = memo(() => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [lifecycleData, setLifecycleData] = useState<any>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (user?.uid) {
        // Fetch lifecycle data asynchronously
        const lifecycle = await predictiveAnalyticsService.getProductLifecycle(user.uid);
        setLifecycleData(lifecycle);
      }
    };
    fetchData();
  }, [user?.uid]);

  return (
    <div className="h-full w-full p-4 md:p-8 space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent">
          {t('predictive.title')}
        </h1>
      </div>

      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">

        {/* Top Row: Sales Prediction Chart - Full Width - EAGER LOAD */}
        <div className="w-full lg:min-h-[450px]">
          <SalesPredictionChart />
        </div>

        {/* Middle Row: Product Lifecycle & Waste - 2 Columns - LAZY LOAD */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 auto-rows-fr">
          <Suspense fallback={<ChartSkeleton />}>
            <ProductLifecycleCard data={lifecycleData} />
          </Suspense>

          <Suspense fallback={<ChartSkeleton />}>
            <WastePredictionCard />
          </Suspense>
        </div>

        {/* Bottom Row: Context & External Factors - LAZY LOAD */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 auto-rows-fr">
          <Suspense fallback={<ChartSkeleton />}>
            <ClimateFactorsCard />
          </Suspense>

          <Suspense fallback={<ChartSkeleton />}>
            <EventsCalendar />
          </Suspense>
        </div>

      </div>
    </div>
  );
});

PredictiveAnalytics.displayName = 'PredictiveAnalytics';

export default PredictiveAnalytics;
