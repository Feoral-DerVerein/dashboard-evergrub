import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { memo } from 'react';

/**
 * Reusable chart skeleton for loading states
 * Provides visual feedback while charts are loading
 */
export const ChartSkeleton = memo(() => (
    <Card className="h-full">
        <CardHeader className="pb-2">
            <div className="h-5 bg-gray-200 rounded w-1/3 animate-pulse" />
        </CardHeader>
        <CardContent>
            <div className="space-y-3 animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-1/4" />
                <div className="h-48 bg-gray-100 rounded mt-4" />
                <div className="flex gap-2 mt-4">
                    <div className="h-3 bg-gray-200 rounded w-16" />
                    <div className="h-3 bg-gray-200 rounded w-16" />
                </div>
            </div>
        </CardContent>
    </Card>
));

ChartSkeleton.displayName = 'ChartSkeleton';
