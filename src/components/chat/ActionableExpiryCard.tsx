import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSub, DropdownMenuSubTrigger, DropdownMenuSubContent } from '@/components/ui/dropdown-menu';
import { ChevronDown, Check, AlertTriangle, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';

interface ExpiringProduct {
    id: number;
    name: string;
    brand: string;
    price: number;
    image: string;
    category: string;
    expirationDate: string;
    quantity: number;
    daysUntilExpiry: number;
}

interface ActionableExpiryCardProps {
    product: ExpiringProduct;
    onActionComplete?: (productId: number, action: string, destination: string) => void;
}

const categoryIcons: Record<string, string> = {
    'dairy': '🥛',
    'bakery': '🍞',
    'meat': '🥩',
    'vegetables': '🥬',
    'fruits': '🍎',
    'beverages': '🥤',
    'default': '📦'
};

export const ActionableExpiryCard = ({ product, onActionComplete }: ActionableExpiryCardProps) => {
    const { user } = useAuth();
    const [status, setStatus] = useState<'pending' | 'sent'>('pending');
    const [sentTo, setSentTo] = useState<string>('');

    const getCategoryIcon = (category: string) => {
        const normalizedCategory = category.toLowerCase();
        return categoryIcons[normalizedCategory] || categoryIcons['default'];
    };

    const handleAction = async (actionType: string, destination: string) => {
        try {
            if (!user) {
                toast.error('User not authenticated');
                return;
            }

            console.log(`Invoking ${actionType} (Mocked)`, {
                product_id: product.id,
                destination: destination,
                user_id: user.uid
            });

            // Simulate network delay
            await new Promise(resolve => setTimeout(resolve, 800));

            setStatus('sent');
            setSentTo(destination);
            toast.success(`✅ ${product.name} - Action: ${actionType} to ${destination}`, {
                description: 'Action completed successfully'
            });

            if (onActionComplete) {
                onActionComplete(product.id, actionType, destination);
            }
        } catch (error) {
            console.error(`Error processing ${actionType}:`, error);
            toast.error('⚠️ Error processing action', {
                description: 'Please try again'
            });
        }
    };

    // Apple Weather-style Urgency Bar logic
    const getUrgencyMetrics = () => {
        const maxDays = 10; // View range similar to 10-day forecast
        const days = Math.max(0, product.daysUntilExpiry);
        const percentage = Math.min(100, Math.max(0, (days / maxDays) * 100));

        // Color gradient based on days
        if (days <= 1) return { color: 'bg-gradient-to-r from-red-600 to-red-400', label: 'Critical', bg: 'bg-red-950/30' };
        if (days <= 3) return { color: 'bg-gradient-to-r from-orange-500 to-yellow-400', label: 'High Priority', bg: 'bg-orange-950/30' };
        return { color: 'bg-gradient-to-r from-green-500 to-emerald-400', label: 'Low Risk', bg: 'bg-green-950/30' };
    };

    const urgency = getUrgencyMetrics();

    return (
        <Card className="overflow-hidden border-0 bg-black/40 backdrop-blur-md shadow-xl text-white mb-3">
            <CardContent className="p-0">
                <div className="flex flex-col">
                    {/* Main Row */}
                    <div className="flex items-center p-3 gap-3">

                        {/* Icon */}
                        <div className="flex-shrink-0">
                            {product.image && product.image !== '' ? (
                                <img src={product.image} alt={product.name} className="w-10 h-10 rounded-full object-cover ring-2 ring-white/10" />
                            ) : (
                                <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-xl backdrop-blur-sm">
                                    {getCategoryIcon(product.category)}
                                </div>
                            )}
                        </div>

                        {/* Product Details */}
                        <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-baseline">
                                <h4 className="font-medium text-sm text-white truncate pr-2">
                                    {product.name}
                                </h4>
                                <div className="text-right">
                                    <span className="text-sm font-semibold text-white">${product.price}</span>
                                    {product.quantity > 1 && <span className="text-xs text-white/50 ml-1">x{product.quantity}</span>}
                                </div>
                            </div>

                            <div className="flex justify-between items-center mt-1">
                                <span className="text-xs text-white/60">{product.brand}</span>
                                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${days <= 1 ? 'bg-red-500/20 text-red-200' : 'bg-white/10 text-white/70'}`}>
                                    {new Date(product.expirationDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                </span>
                            </div>
                        </div>

                        {/* Quick Action Button (if not sent) */}
                        {status === 'pending' && (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button size="icon" variant="ghost" className="h-8 w-8 rounded-full hover:bg-white/10 text-white/70">
                                        <ChevronDown className="w-4 h-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-56 bg-zinc-900 border-zinc-800 text-zinc-100">
                                    <DropdownMenuSub>
                                        <DropdownMenuSubTrigger className="hover:bg-zinc-800 focus:bg-zinc-800 cursor-pointer">
                                            📱 Marketplace
                                        </DropdownMenuSubTrigger>
                                        <DropdownMenuSubContent className="bg-zinc-900 border-zinc-800 text-zinc-100">
                                            {['Doordash', 'TooGoodToGo', 'UberEats', 'Yume'].map(mp => (
                                                <DropdownMenuItem key={mp} onClick={() => handleAction('marketplace', mp)} className="hover:bg-zinc-800 focus:bg-zinc-800 cursor-pointer">
                                                    {mp}
                                                </DropdownMenuItem>
                                            ))}
                                        </DropdownMenuSubContent>
                                    </DropdownMenuSub>

                                    <DropdownMenuSub>
                                        <DropdownMenuSubTrigger className="hover:bg-zinc-800 focus:bg-zinc-800 cursor-pointer">
                                            ❤️ Donation
                                        </DropdownMenuSubTrigger>
                                        <DropdownMenuSubContent className="bg-zinc-900 border-zinc-800 text-zinc-100">
                                            {['Oz Harvest', 'Food Bank', 'SecondBite'].map(org => (
                                                <DropdownMenuItem key={org} onClick={() => handleAction('donation', org)} className="hover:bg-zinc-800 focus:bg-zinc-800 cursor-pointer">
                                                    {org}
                                                </DropdownMenuItem>
                                            ))}
                                        </DropdownMenuSubContent>
                                    </DropdownMenuSub>
                                    <DropdownMenuItem onClick={() => handleAction('discount', '30% Off')} className="hover:bg-zinc-800 focus:bg-zinc-800 cursor-pointer">
                                        🏷️ Apply 30% Discount
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        )}
                    </div>

                    {/* New Urgency Bar Row (Apple Weather Style) */}
                    <div className="px-3 pb-3 pt-0">
                        <div className="flex items-center gap-3 text-xs text-white/50 mb-1">
                            <Clock className="w-3 h-3" />
                            <span>{product.daysUntilExpiry} days left</span>
                            <div className="flex-1" />
                            <span className={days <= 3 ? 'text-red-300' : 'text-green-300'}>{urgency.label}</span>
                        </div>

                        {/* The Bar Container */}
                        <div className="relative h-2 w-full bg-white/10 rounded-full overflow-hidden">
                            {/* The Filled Bar */}
                            <div
                                className={`absolute top-0 left-0 h-full rounded-full ${urgency.color}`}
                                style={{ width: `${Math.max(5, 100 - (product.daysUntilExpiry / 10 * 100))}%`, transition: 'width 1s ease-out' }}
                            />
                        </div>
                    </div>

                    {/* Success State Overlay */}
                    {status === 'sent' && (
                        <div className="absolute inset-0 bg-black/60 backdrop-blur-[1px] flex items-center justify-center z-10 animate-in fade-in duration-300">
                            <div className="bg-zinc-800/90 text-zinc-100 px-4 py-2 rounded-full flex items-center gap-2 shadow-2xl border border-white/5">
                                <Check className="w-4 h-4 text-green-400" />
                                <span className="text-sm font-medium">Sent to {sentTo}</span>
                            </div>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
};
