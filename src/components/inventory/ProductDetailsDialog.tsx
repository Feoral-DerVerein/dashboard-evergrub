import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Package,
  DollarSign,
  Calendar,
  TrendingUp,
  Barcode,
  MapPin,
  Store,
  Gift,
  Heart
} from "lucide-react";
import { InventoryProduct } from "@/services/inventoryProductsService";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

interface ProductDetailsDialogProps {
  product: InventoryProduct | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  daysLeft: number | null;
  onRefresh?: () => void;
}

export function ProductDetailsDialog({
  product,
  open,
  onOpenChange,
  daysLeft,
  onRefresh
}: ProductDetailsDialogProps) {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);

  if (!product) return null;

  const getAlertVariant = (days: number | null) => {
    if (days === null) return 'secondary';
    if (days <= 3) return 'destructive';
    if (days <= 7) return 'default';
    return 'secondary';
  };

  const handleSendToMarketplace = async (marketplace: string = 'doordash') => {
    setLoading(true);
    try {
      const { functions } = await import("@/lib/firebase");
      const { httpsCallable } = await import("firebase/functions");
      const publishFn = httpsCallable(functions, 'publishToMarketplace');

      await publishFn({ productId: product.id, marketplaceName: marketplace });

      toast({
        title: "¡Éxito!",
        description: `${product.product_name} enviado a ${marketplace}`,
      });
      onOpenChange(false);
      onRefresh?.();
    } catch (error: any) {
      console.error('Error publishing to marketplace:', error);
      toast({
        title: "Error",
        description: `No se pudo enviar al marketplace: ${error.message}`,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateOffer = () => {
    onOpenChange(false);
    navigate('/dashboard');
  };

  const handleDonate = async (organization: string = 'Oz Harvest') => {
    setLoading(true);
    try {
      const { functions } = await import("@/lib/firebase");
      const { httpsCallable } = await import("firebase/functions");
      const donationFn = httpsCallable(functions, 'sendToDonation');

      await donationFn({ productId: product.id, organizationName: organization });

      toast({
        title: "¡Éxito!",
        description: `${product.product_name} preparado para donación a ${organization}`,
      });
      onOpenChange(false);
      onRefresh?.();
    } catch (error: any) {
      console.error('Error sending to donation:', error);
      toast({
        title: "Error",
        description: `Error al procesar la donación: ${error.message}`,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };



  const [showMarketplaceDialog, setShowMarketplaceDialog] = useState(false); // Deprecated, using view state
  const [view, setView] = useState<'details' | 'marketplaces'>('details');
  const [selectedMarketplaces, setSelectedMarketplaces] = useState<string[]>(['Desig', 'Too Good To Go']);

  const handleSendToSelectedMarketplaces = async () => {
    setLoading(true);
    try {
      const { functions } = await import("@/lib/firebase");
      const { httpsCallable } = await import("firebase/functions");
      const publishFn = httpsCallable(functions, 'publishToMarketplace');

      await Promise.all(selectedMarketplaces.map(marketplace =>
        publishFn({ productId: product.id, marketplaceName: marketplace })
      ));

      toast({
        title: "¡Éxito!",
        description: `${product.product_name} enviado a: ${selectedMarketplaces.join(', ')}`,
      });
      setView('details'); // Go back to details or close
      onOpenChange(false);
      onRefresh?.();
    } catch (error: any) {
      console.error('Error publishing to marketplaces:', error);
      toast({
        title: "Error",
        description: `Error al enviar: ${error.message}`,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleMarketplace = (mp: string) => {
    setSelectedMarketplaces(prev =>
      prev.includes(mp) ? prev.filter(p => p !== mp) : [...prev, mp]
    );
  };

  const marketplaces = [
    { id: 'Desig', label: '🚀 Desig (Mi App)', recommended: true },
    { id: 'Too Good To Go', label: 'Too Good To Go', recommended: true },
    { id: 'Uber Eats', label: 'Uber Eats' },
    { id: 'Glovo', label: 'Glovo' },
    { id: 'DoorDash', label: 'DoorDash' },
  ];

  // Reset view when dialog opens/closes
  if (!open && view !== 'details') {
    setView('details');
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl">
            {view === 'marketplaces' ? 'Seleccionar Plataformas' : product.product_name}
          </DialogTitle>
          <DialogDescription>
            {view === 'marketplaces'
              ? 'Elige en qué marketplaces quieres publicar este producto.'
              : t('product_details.subtitle', 'Detalles del producto y acciones disponibles')
            }
          </DialogDescription>
        </DialogHeader>

        {view === 'details' ? (
          <div className="space-y-6">
            {/* Main Stats */}
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center gap-3 p-4 bg-secondary/50 rounded-lg">
                <DollarSign className="w-8 h-8 text-green-600 dark:text-green-400" />
                <div>
                  <p className="text-sm text-muted-foreground">{t('product_details.price', 'Precio')}</p>
                  <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                    ${product.price.toFixed(2)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-4 bg-secondary/50 rounded-lg">
                <Package className="w-8 h-8 text-primary" />
                <div>
                  <p className="text-sm text-muted-foreground">{t('product_details.stock', 'Stock')}</p>
                  <p className="text-2xl font-bold">{product.stock_quantity}</p>
                </div>
              </div>
            </div>

            <Separator />

            {/* Detailed Information */}
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">{t('product_details.information', 'Información del Producto')}</h3>

              <div className="grid gap-3">
                <div className="flex items-center gap-3">
                  <Store className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">{t('product_details.category', 'Categoría')}</p>
                    <p className="text-sm text-muted-foreground">{product.category}</p>
                  </div>
                </div>

                {product.supplier && (
                  <div className="flex items-center gap-3">
                    <TrendingUp className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">{t('product_details.supplier', 'Proveedor')}</p>
                      <p className="text-sm text-muted-foreground">{product.supplier}</p>
                    </div>
                  </div>
                )}

                {product.barcode && (
                  <div className="flex items-center gap-3">
                    <Barcode className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">{t('product_details.barcode', 'Código de Barras')}</p>
                      <p className="text-sm text-muted-foreground font-mono">{product.barcode}</p>
                    </div>
                  </div>
                )}

                {product.location && (
                  <div className="flex items-center gap-3">
                    <MapPin className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">{t('product_details.location', 'Ubicación')}</p>
                      <p className="text-sm text-muted-foreground">{product.location}</p>
                    </div>
                  </div>
                )}

                {daysLeft !== null && (
                  <div className="flex items-center gap-3">
                    <Calendar className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">{t('product_details.expiration', 'Caducidad')}</p>
                      <div className="flex items-center gap-2">
                        <Badge variant={getAlertVariant(daysLeft) as any}>
                          {daysLeft <= 0 ? t('product_details.expired', '¡CADUCADO!') : `${daysLeft} ${t('product_details.days_left', 'días restantes')}`}
                        </Badge>
                        {product.expiration_date && (
                          <span className="text-xs text-muted-foreground">
                            ({product.expiration_date})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-3">
                  <DollarSign className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">{t('product_details.cost', 'Costo')}</p>
                    <p className="text-sm text-muted-foreground">${product.cost.toFixed(2)}</p>
                  </div>
                </div>
              </div>
            </div>

            <Separator />

            {/* Actions */}
            <div className="space-y-3">
              <h3 className="font-semibold text-lg">{t('product_details.actions', 'Acciones Rápidas')}</h3>

              <div className="grid gap-2">
                <Button
                  className="w-full justify-start"
                  variant="outline"
                  onClick={() => {
                    console.log('Switching to marketplaces view');
                    setView('marketplaces');
                  }}
                  disabled={loading}
                >
                  <Store className="w-4 h-4 mr-2" />
                  {t('product_details.send_marketplace', 'Seleccionar Marketplaces...')}
                </Button>

                <Button
                  className="w-full justify-start"
                  variant="outline"
                  onClick={handleCreateOffer}
                  disabled={loading}
                >
                  <Gift className="w-4 h-4 mr-2" />
                  {t('product_details.create_offer', 'Crear Oferta Especial')}
                </Button>

                <Button
                  className="w-full justify-start"
                  variant="outline"
                  onClick={() => handleDonate()}
                  disabled={loading}
                >
                  <Heart className="w-4 h-4 mr-2" />
                  {t('product_details.donate', 'Preparar para Donación')}
                </Button>
              </div>
            </div>
          </div>
        ) : (
          /* Marketplaces View */
          <div className="space-y-4 py-4 animate-in fade-in slide-in-from-right-4 duration-300">
            <div className="space-y-2">
              {marketplaces.map((mp) => (
                <div
                  key={mp.id}
                  className={`flex items-center space-x-3 p-3 rounded-md border cursor-pointer transition-colors ${selectedMarketplaces.includes(mp.id)
                    ? 'bg-primary/5 border-primary'
                    : 'hover:bg-muted/50 border-transparent bg-secondary/20'
                    }`}
                  onClick={() => toggleMarketplace(mp.id)}
                >
                  <div className={`h-5 w-5 rounded border flex items-center justify-center transition-colors ${selectedMarketplaces.includes(mp.id) ? 'bg-primary border-primary' : 'border-muted-foreground'
                    }`}>
                    {selectedMarketplaces.includes(mp.id) && <span className="text-primary-foreground text-xs">✓</span>}
                  </div>

                  <div className="flex-1">
                    <p className={`font-medium ${mp.id === 'Desig' ? 'text-primary' : ''}`}>
                      {mp.label}
                    </p>
                  </div>
                  {mp.recommended && (
                    <Badge variant="secondary" className="text-xs">Recomendado</Badge>
                  )}
                </div>
              ))}
            </div>

            <Separator className="my-4" />

            <div className="flex justify-between gap-2">
              <Button variant="ghost" onClick={() => setView('details')}>
                ← Volver
              </Button>
              <Button onClick={handleSendToSelectedMarketplaces} disabled={loading || selectedMarketplaces.length === 0}>
                {loading ? "Publicando..." : `Publicar en ${selectedMarketplaces.length} plataforma(s)`}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
