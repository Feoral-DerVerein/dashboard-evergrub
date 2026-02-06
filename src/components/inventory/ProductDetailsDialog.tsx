import { useState, useEffect } from "react";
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
  Heart,
  AlertTriangle
} from "lucide-react";
import { InventoryProduct } from "@/services/inventoryProductsService";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { useAuth } from "@/context/AuthContext";
import { inventoryBatchesService, InventoryBatch } from "@/services/inventoryBatchesService";
import { DonationDialog } from './DonationDialog';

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
  const { user } = useAuth();

  // State
  const [loading, setLoading] = useState(false);
  const [showAddBatch, setShowAddBatch] = useState(false);
  const [newBatchDate, setNewBatchDate] = useState<string>('');
  const [newBatchQty, setNewBatchQty] = useState<number>(0);
  const [showDonationDialog, setShowDonationDialog] = useState(false);

  // Marketplace State (Moved from below)
  const [view, setView] = useState<'details' | 'marketplaces'>('details');
  const [selectedMarketplaces, setSelectedMarketplaces] = useState<string[]>(['Desig', 'Too Good To Go']);

  // Real Batches
  const [batches, setBatches] = useState<InventoryBatch[]>([]);

  useEffect(() => {
    if (product && open) {
      loadBatches();
    }
  }, [product, open]);

  const loadBatches = async () => {
    if (!product) return;
    setLoading(true);
    try {
      const loadedBatches = await inventoryBatchesService.getBatchesByProduct(product.id);
      setBatches(loadedBatches);
    } finally {
      setLoading(false);
    }
  };

  if (!product) return null;

  const handleAddBatch = async () => {
    if (!newBatchQty || !newBatchDate) return;
    setLoading(true);
    try {
      await inventoryBatchesService.addBatch({
        product_id: product.id,
        sku: product.barcode || '',
        expiration_date: newBatchDate,
        reception_date: new Date().toISOString(),
        initial_quantity: newBatchQty,
        current_quantity: newBatchQty,
        status: 'active'
      });

      await loadBatches(); // Reload list

      setNewBatchQty(0);
      setNewBatchDate('');
      setShowAddBatch(false);
      toast({ title: t('inventory.batch_added', 'Lote añadido correctamente') });
    } catch (error) {
      toast({ title: "Error", description: "No se pudo añadir el lote", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const getDaysUntilExpiration = (expirationDate: string | null) => {
    if (!expirationDate) return null;
    const today = new Date();
    const expDate = new Date(expirationDate);
    const diffTime = expDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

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

  const handleDonate = () => {
    // Open the donation dialog instead of directly creating proposal
    setShowDonationDialog(true);
  };

  const handleDonateOld = async (organization: string = 'Banco de Alimentos') => {
    setLoading(true);
    try {
      const { donationService } = await import("@/services/donationService");

      // Get current user from auth context (now available via top-level hook)
      const userId = user?.uid;

      if (!userId) {
        throw new Error('Usuario no autenticado');
      }

      // Create donation record
      await donationService.createProposal({
        product_id: product.id,
        quantity: product.stock_quantity,
        ngo: organization,
        pickup_time: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        observations: `${product.product_name} - ${product.category}`,
        value_eur: product.price * product.stock_quantity,
        kg: product.stock_quantity * 0.5, // Estimate: 0.5kg per unit
        expiration_date: product.expiration_date,
      }, userId);

      toast({
        title: "¡Éxito!",
        description: `${product.product_name} registrado para donación a ${organization}`,
      });
      onOpenChange(false);
      onRefresh?.();
    } catch (error: any) {
      console.error('Error creating donation:', error);
      toast({
        title: "Error",
        description: `Error al procesar la donación: ${error.message}`,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };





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
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-sm max-h-[85vh] overflow-y-auto">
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
                  <DollarSign className="w-5 h-5 text-green-600 dark:text-green-400" />
                  <div>
                    <p className="text-sm text-muted-foreground">{t('product_details.price', 'Precio')}</p>
                    <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                      ${product.price.toFixed(2)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-4 bg-secondary/50 rounded-lg">
                  <Package className="w-5 h-5 text-primary" />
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

                  {/* SHELF LIFE SETTING (USER REQUEST) */}
                  <div className="col-span-1 pt-2 border-t mt-2">
                    <label className="text-xs font-semibold text-blue-600 flex items-center gap-1 mb-1">
                      <TrendingUp className="w-3 h-3" /> Configuración de Vida Útil (Días)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        className="flex h-8 w-24 rounded-md border border-input bg-transparent px-3 text-sm"
                        defaultValue={product.shelf_life_days || ""}
                        placeholder="Ej: 30"
                        onBlur={async (e) => {
                          const val = Number(e.target.value);
                          if (val > 0 && val !== product.shelf_life_days) {
                            // Save setting
                            const { inventoryProductsService } = await import("@/services/inventoryProductsService");
                            await inventoryProductsService.updateProduct(product.id, { shelf_life_days: val });
                            toast({ title: "Configuración Actualizada", description: `Vida útil establecida en ${val} días` });
                            if (onRefresh) onRefresh();
                          }
                        }}
                      />
                      <p className="text-[10px] text-muted-foreground leading-tight my-auto">
                        Define los días para auto-calcular caducidad al recibir.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Batch Management (FIFO) */}
              <div className="space-y-4">
                {/* Stock Reconciliation Alert & Logic */}
                {(() => {
                  const totalBatchStock = batches.reduce((acc, b) => acc + b.current_quantity, 0);
                  const unassignedStock = (product.stock_quantity || 0) - totalBatchStock;
                  const isStockFullyAssigned = unassignedStock <= 0;

                  return (
                    <>
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold text-lg flex items-center gap-2">
                          <Calendar className="w-5 h-5" />
                          {t('product_details.batches', 'Gestión de Lotes (FIFO)')}
                        </h3>
                        {isStockFullyAssigned ? (
                          <Badge
                            variant="outline"
                            className="bg-green-50 text-green-700 border-green-200 px-4 py-1 text-center justify-center"
                          >
                            {t('inventory.all_assigned', 'Todo asignado')}
                          </Badge>
                        ) : (
                          <Button variant="outline" size="sm" onClick={() => setShowAddBatch(!showAddBatch)}>
                            {showAddBatch ? t('common.cancel', 'Cancelar') : t('inventory.add_batch', '+ Nuevo Lote')}
                          </Button>
                        )}
                      </div>

                      {unassignedStock > 0 && (
                        <div className="bg-yellow-50 dark:bg-yellow-950/20 border-l-4 border-yellow-500 p-4 rounded-r-md">
                          <div className="flex items-start">
                            <AlertTriangle className="h-5 w-5 text-yellow-500 mt-0.5 mr-2" />
                            <div className="flex-1">
                              <h4 className="text-sm font-bold text-yellow-700 dark:text-yellow-400">
                                🔍 Nuevo Stock Detectado
                              </h4>
                              <p className="text-sm text-yellow-600 dark:text-yellow-500 mt-1">
                                Hay <strong>{unassignedStock} unidades</strong> recientes que aún no tienen fecha de vencimiento.
                              </p>
                              <Button
                                variant="link"
                                className="text-yellow-700 dark:text-yellow-400 h-auto p-0 mt-2 font-semibold"
                                onClick={() => {
                                  setNewBatchQty(unassignedStock);
                                  setShowAddBatch(true);
                                }}
                              >
                                → Asignar fecha a estas {unassignedStock} unidades
                              </Button>
                            </div>
                          </div>
                        </div>
                      )}

                      {showAddBatch && (
                        <div className="bg-muted/30 p-4 rounded-lg space-y-3 animate-in fade-in slide-in-from-top-2">
                          <h4 className="text-sm font-medium">{t('inventory.new_stock_entry', 'Entrada de Mercancía')}</h4>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="text-xs text-muted-foreground">
                                {t('inventory.quantity', 'Cantidad')} (Máx: {unassignedStock})
                              </label>
                              <input
                                type="number"
                                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                value={newBatchQty || ''}
                                max={unassignedStock}
                                onChange={(e) => {
                                  const val = Number(e.target.value);
                                  if (val <= unassignedStock) setNewBatchQty(val);
                                }}
                                placeholder="0"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-xs text-muted-foreground">{t('inventory.expiration', 'Caducidad')}</label>
                              <input
                                type="date"
                                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                value={newBatchDate}
                                onChange={(e) => setNewBatchDate(e.target.value)}
                              />
                            </div>
                          </div>
                          <Button size="sm" className="w-full" onClick={handleAddBatch} disabled={!newBatchQty || !newBatchDate || loading}>
                            {loading ? <span className="animate-spin mr-2">⏳</span> : null}
                            {t('inventory.confirm_entry', 'Confirmar Entrada')}
                          </Button>
                        </div>
                      )}
                    </>
                  );
                })()}

                <div className="space-y-2">
                  {batches.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-2">
                      {t('inventory.no_batches', 'No hay lotes registrados.')}
                    </p>
                  ) : (
                    batches.map((batch, index) => {
                      const days = getDaysUntilExpiration(batch.expiration_date);
                      return (
                        <div key={batch.id} className="flex items-center justify-between p-3 border rounded-md bg-white dark:bg-card">
                          <div className="flex items-center gap-3">
                            <div className={`w-2 h-8 rounded-full ${days !== null && days <= 3 ? 'bg-red-500' : days !== null && days <= 7 ? 'bg-yellow-500' : 'bg-green-500'}`} />
                            <div>
                              <p className="font-medium text-sm">Lote #{index + 1} <span className="text-xs text-muted-foreground">({batch.reception_date.split('T')[0]})</span></p>
                              <p className="text-xs text-muted-foreground">Exp: {batch.expiration_date}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-bold">{batch.current_quantity} un.</p>
                            <Badge variant="outline" className="text-xs scale-90">
                              {days !== null ? `${days} días` : 'N/A'}
                            </Badge>
                          </div>
                        </div>
                      );
                    })
                  )}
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

      {/* Donation Dialog */}
      {
        product && (
          <DonationDialog
            open={showDonationDialog}
            onOpenChange={setShowDonationDialog}
            product={{
              id: product.id,
              name: product.product_name,
              category: product.category || 'General',
              stock: product.stock_quantity,
              price: product.price,
              expirationDate: product.expiration_date
            }}
            onSuccess={() => {
              toast({
                title: "Donación preparada",
                description: "La donación ha sido registrada correctamente",
              });
              if (onRefresh) onRefresh();
            }}
          />
        )
      }
    </>
  );
}
