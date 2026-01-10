import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HelpTooltip } from '@/components/dashboard/HelpTooltip';
import { Badge } from '@/components/ui/badge';
import { Package, Search, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/context/AuthContext';
import { inventoryProductsService, type InventoryProduct } from '@/services/inventoryProductsService';
import { useToast } from '@/hooks/use-toast';
import { InventoryProductCard } from '@/components/inventory/InventoryProductCard';
import { ProductDetailsDialog } from '@/components/inventory/ProductDetailsDialog';
import { useTranslation } from 'react-i18next';
import { CardSkeleton } from '@/components/skeleton/CardSkeleton';
import { EmptyState } from '@/components/empty/EmptyState';

export default function InventoryProducts() {
  const [products, setProducts] = useState<InventoryProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<InventoryProduct | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const { user } = useAuth();
  const { toast } = useToast();
  const { t } = useTranslation();

  const loadProducts = async () => {
    if (!user?.uid) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const data = await inventoryProductsService.getInventoryProducts(user.uid);
      setProducts(data);
    } catch (error) {
      console.error('Error loading inventory products:', error);
      toast({
        title: 'Error',
        description: 'Failed to load inventory products',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, [user?.uid, toast]);

  const getDaysUntilExpiration = (expirationDate: string | null) => {
    if (!expirationDate) return null;
    const today = new Date();
    const expDate = new Date(expirationDate);
    const diffTime = expDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getAlertColor = (days: number | null) => {
    if (days === null) return 'border-border';
    if (days <= 3) return 'border-destructive bg-destructive/10';
    if (days <= 7) return 'border-yellow-500 bg-yellow-50 dark:bg-yellow-950/20';
    return 'border-green-500 bg-green-50 dark:bg-green-950/20';
  };

  const handleProductClick = (product: InventoryProduct) => {
    setSelectedProduct(product);
    setDialogOpen(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
          <p className="mt-4 text-muted-foreground">{t('inventory.loading')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            {t('inventory.title')}
            <HelpTooltip kpiName="Inventario de Productos" />
          </h1>
          <div className="flex gap-4 mt-2">
            <p className="text-muted-foreground">
              {t('inventory.stats.total', { count: products.length + 1 })}
            </p>
            <Badge variant="secondary" className="text-sm">
              {t('inventory.stats.available', { count: products.length + 1 })}
            </Badge>
          </div>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Buscar productos..."
            className="pl-8"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {/* Demo Product Card - Always shown first */}


        {/* Real Products - Filtered */}
        {products
          .filter(product =>
            product.product_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            product.barcode?.includes(searchQuery)
          )
          .map((product) => {
            const daysLeft = getDaysUntilExpiration(product.expiration_date || null);

            return (
              <InventoryProductCard
                key={product.id}
                product={product}
                daysLeft={daysLeft}
                onClick={() => handleProductClick(product)}
                onRefresh={loadProducts}
              />
            );
          })}
      </div>

      <ProductDetailsDialog
        product={selectedProduct}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        daysLeft={selectedProduct ? getDaysUntilExpiration(selectedProduct.expiration_date || null) : null}
        onRefresh={loadProducts}
      />

      {products.length === 0 && !loading && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">{t('inventory.empty')}</p>
        </div>
      )}
    </div>
  );
}
