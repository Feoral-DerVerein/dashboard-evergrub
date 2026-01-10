import { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface EmptyStateProps {
    icon: LucideIcon;
    title: string;
    description: string;
    action?: {
        label: string;
        onClick: () => void;
    };
    secondaryAction?: {
        label: string;
        onClick: () => void;
    };
}

/**
 * EmptyState - Reusable empty state component
 * 
 * @description
 * Displays friendly empty state with icon, title, description and CTAs.
 * Helps guide users when there's no data to display.
 * 
 * @example
 * ```tsx
 * <EmptyState
 *   icon={Package}
 *   title="No products found"
 *   description="Get started by adding your first product"
 *   action={{
 *     label: "Add Product",
 *     onClick: () => navigate('/add-product')
 *   }}
 * />
 * ```
 */
export function EmptyState({
    icon: Icon,
    title,
    description,
    action,
    secondaryAction
}: EmptyStateProps) {
    return (
        <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            {/* Icon */}
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                <Icon className="w-8 h-8 text-gray-400" />
            </div>

            {/* Title */}
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {title}
            </h3>

            {/* Description */}
            <p className="text-sm text-gray-600 mb-6 max-w-sm">
                {description}
            </p>

            {/* Actions */}
            {(action || secondaryAction) && (
                <div className="flex gap-3 flex-wrap justify-center">
                    {action && (
                        <Button onClick={action.onClick} className="button-press">
                            {action.label}
                        </Button>
                    )}

                    {secondaryAction && (
                        <Button onClick={secondaryAction.onClick} variant="outline" className="button-press">
                            {secondaryAction.label}
                        </Button>
                    )}
                </div>
            )}
        </div>
    );
}
