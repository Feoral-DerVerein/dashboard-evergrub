import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HelpTooltip } from '@/components/dashboard/HelpTooltip';
import { Badge } from '@/components/ui/badge';
import { Package, Search, Loader2, User } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/context/AuthContext';
import { inventoryProductsService, type InventoryProduct } from '@/services/inventoryProductsService';
import { useToast } from '@/hooks/use-toast';
import { InventoryProductCard } from '@/components/inventory/InventoryProductCard';
import { ProductDetailsDialog } from '@/components/inventory/ProductDetailsDialog';
import { useTranslation } from 'react-i18next';
import { CardSkeleton } from '@/components/skeleton/CardSkeleton';
import { EmptyState } from '@/components/empty/EmptyState';
import { SuppliersManager } from '@/components/inventory/SuppliersManager';
import { InventoryProductTable } from '@/components/inventory/InventoryProductTable';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { PlusCircle } from "lucide-react";
import { BatchIngestDialog } from '@/components/inventory/BatchIngestDialog';

export default function InventoryProducts() {
  const [products, setProducts] = useState<InventoryProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<InventoryProduct | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [ingestDialogOpen, setIngestDialogOpen] = useState(false);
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

        <Button onClick={() => setIngestDialogOpen(true)} className="w-full md:w-auto">
          <PlusCircle className="mr-2 h-4 w-4" />
          Recepcionar Pedido / Escanear
        </Button>
      </div>

      <Tabs defaultValue="products" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="products" className="gap-2">
            <Package className="h-4 w-4" />
            Productos
          </TabsTrigger>
          <TabsTrigger value="suppliers" className="gap-2">
            <User className="h-4 w-4" />
            Proveedores
          </TabsTrigger>
        </TabsList>

        <TabsContent value="products">
          {/* Responsive View Switcher */}
          {products.length === 0 && !searchQuery ? (
            <EmptyState
              icon={Package}
              title={t('inventory.empty_title')}
              description={t('inventory.empty_description')}
              action={{
                label: t('inventory.add_product'),
                onClick: () => setIngestDialogOpen(true)
              }}
            />
          ) : (
            <>
              {/* Desktop View: Table */}
              <div className="hidden md:block">
                <InventoryProductTable
                  products={products.filter(p =>
                    p.product_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    p.barcode?.includes(searchQuery)
                  )}
                  onProductClick={handleProductClick}
                  onRefresh={loadProducts}
                />
              </div>

              {/* Mobile View: Cards */}
              <div className="md:hidden space-y-4 pb-20">
                {products
                  .filter(p =>
                    p.product_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    p.barcode?.includes(searchQuery)
                  )
                  .map((product) => (
                    <InventoryProductCard
                      key={product.id}
                      product={product}
                      daysLeft={getDaysUntilExpiration(product.expiration_date)}
                      onClick={() => handleProductClick(product)}
                    />
                  ))}
              </div>
            </>
          )}
        </TabsContent>

        <TabsContent value="suppliers">
          <SuppliersManager />
        </TabsContent>
      </Tabs>

      <ProductDetailsDialog
        product={selectedProduct}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        daysLeft={selectedProduct ? getDaysUntilExpiration(selectedProduct.expiration_date || null) : null}
        onRefresh={loadProducts}
      />

      <BatchIngestDialog
        open={ingestDialogOpen}
        onOpenChange={setIngestDialogOpen}
        onSuccess={loadProducts}
      />
    </div >
  );
}
