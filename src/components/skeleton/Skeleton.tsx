import { cn } from '@/lib/utils';

interface SkeletonProps {
    className?: string;
    variant?: 'text' | 'circular' | 'rectangular';
}

/**
 * Skeleton - Base loading skeleton component
 * 
 * @description
 * Creates animated skeleton placeholders for loading states.
 * Prevents flash of empty content while data loads.
 * 
 * @example
 * ```tsx
 * <Skeleton className="h-4 w-32" />
 * <Skeleton variant="circular" className="w-12 h-12" />
 * ```
 */
export function Skeleton({ className, variant = 'rectangular' }: SkeletonProps) {
    return (
        <div
            className={cn(
                'animate-pulse bg-gray-200',
                variant === 'text' && 'h-4 rounded',
                variant === 'circular' && 'rounded-full',
                variant === 'rectangular' && 'rounded-lg',
                className
            )}
        />
    );
}
