import { Skeleton } from './Skeleton';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

/**
 * CardSkeleton - Loading skeleton for card components
 */
export function CardSkeleton() {
    return (
        <Card>
            <CardHeader>
                <Skeleton className="h-6 w-1/3" />
                <Skeleton className="h-4 w-1/2 mt-2" />
            </CardHeader>
            <CardContent>
                <Skeleton className="h-20 w-full" />
            </CardContent>
        </Card>
    );
}

/**
 * MetricCardSkeleton - Loading skeleton for KPI metric cards
 */
export function MetricCardSkeleton() {
    return (
        <div className="bg-white rounded-xl p-6 border border-gray-200">
            <div className="flex items-center justify-between mb-4">
                <Skeleton className="h-4 w-24" />
                <Skeleton variant="circular" className="w-8 h-8" />
            </div>
            <Skeleton className="h-8 w-20 mb-2" />
            <Skeleton className="h-3 w-16" />
        </div>
    );
}

/**
 * SustainabilityCardSkeleton - Loading skeleton for sustainability metric cards
 */
export function SustainabilityCardSkeleton() {
    return (
        <div className="bg-white rounded-xl p-4 border border-gray-200">
            <Skeleton className="h-3 w-20 mb-3" />
            <Skeleton className="h-6 w-16 mb-1" />
            <Skeleton className="h-3 w-12" />
        </div>
    );
}
