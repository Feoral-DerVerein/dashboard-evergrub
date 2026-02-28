import React, { useState, useEffect } from 'react';
import { Leaf, Loader2, Package, Recycle, Heart, TrendingDown, Euro } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';

// Import Operational Modals
import { OperationalDonationModal } from '@/components/chat/OperationalDonationModal';
import { OperationalWasteModal } from '@/components/chat/OperationalWasteModal';
import { OperationalMarketplaceModal } from '@/components/chat/OperationalMarketplaceModal';
import { OperationalRelocationModal } from '@/components/chat/OperationalRelocationModal';
import { LightGBMForecastChart } from '@/components/sustainability/LightGBMForecastChart';
import { TablaProductosPorExpirar, ProductoExpirando } from '@/components/sustainability/TablaProductosPorExpirar';
import { expiringProductsService } from '@/services/expiringProductsService';
import { Button } from '@/components/ui/button';
import { RecommendedOrderCard, RecomendacionPedido } from '@/components/sustainability/RecommendedOrderCard';
import { recommendationService } from '@/services/recommendationService';
import { TraceabilityCard } from '@/components/sustainability/TraceabilityCard';
import { AIInsightsSummaryCard } from '@/components/sustainability/AIInsightsSummaryCard';
import { ChatSplitLayout } from '@/components/layout/ChatSplitLayout';
import { useDonations } from '@/hooks/useDonations';
import { complianceService } from '@/services/complianceService';


export default function Sustainability() {
    const { user } = useAuth();
    const { t } = useTranslation();

    const { donations, pendingProposals } = useDonations();
    const [wasteEntries, setWasteEntries] = useState<any[]>([]);
    const [loadingImpact, setLoadingImpact] = useState(true);

    // Products & recommendations
    const [products, setProducts] = useState<ProductoExpirando[]>([]);
    const [recommendations, setRecommendations] = useState<RecomendacionPedido[]>([]);
    const [loadingProducts, setLoadingProducts] = useState(true);

    // Shared selected product between forecast chart and recommendation card
    const [forecastSelectedProduct, setForecastSelectedProduct] = useState<string>('');
    // On-demand recommendation for products not in the pre-calculated list
    const [onDemandRecommendation, setOnDemandRecommendation] = useState<RecomendacionPedido | null>(null);
    const [loadingOnDemand, setLoadingOnDemand] = useState(false);

    // Modal States
    const [selectedTableProduct, setSelectedTableProduct] = useState<ProductoExpirando | null>(null);
    const [isDonationModalOpen, setIsDonationModalOpen] = useState(false);
    const [isWasteModalOpen, setIsWasteModalOpen] = useState(false);
    const [isFlashSaleModalOpen, setIsFlashSaleModalOpen] = useState(false);
    const [isRelocationModalOpen, setIsRelocationModalOpen] = useState(false);

    useEffect(() => {
        if (user?.uid) {
            // Load waste entries
            complianceService.getWasteEntries(user.uid)
                .then(setWasteEntries)
                .catch(err => console.error('Waste entries error:', err))
                .finally(() => setLoadingImpact(false));

            loadProducts();
            loadRecommendations();
        }
    }, [user?.uid]);

    const loadProducts = async () => {
        if (!user?.uid) return;
        setLoadingProducts(true);
        try {
            const data = await expiringProductsService.getExpiringProducts(user.uid);
            setProducts(data);
        } catch (error) {
            console.error("Error loading products:", error);
            toast.error("Error al cargar productos");
        } finally {
            setLoadingProducts(false);
        }
    };

    const loadRecommendations = async () => {
        if (!user?.uid) return;
        try {
            const data = await recommendationService.getRecommendedOrders(user.uid);
            setRecommendations(data);
        } catch (error) {
            console.error("Error loading recommendations:", error);
        }
    };

    // When the user selects a product in the forecast chart, check if it already
    // has a pre-calculated recommendation. If not, fetch one on-demand from Firebase.
    useEffect(() => {
        if (!forecastSelectedProduct || !user?.uid) {
            setOnDemandRecommendation(null);
            return;
        }
        const alreadyExists = recommendations.some(r =>
            r.producto.toLowerCase().includes(forecastSelectedProduct.toLowerCase()) ||
            forecastSelectedProduct.toLowerCase().includes(r.producto.toLowerCase())
        );
        if (alreadyExists) {
            setOnDemandRecommendation(null);
            return;
        }
        // Fetch on-demand
        setLoadingOnDemand(true);
        recommendationService
            .getRecommendationForProduct(user.uid, forecastSelectedProduct)
            .then(rec => setOnDemandRecommendation(rec))
            .catch(err => { console.error('On-demand rec error:', err); setOnDemandRecommendation(null); })
            .finally(() => setLoadingOnDemand(false));
    }, [forecastSelectedProduct, recommendations, user?.uid]);

    const handleFlashSale = (item: ProductoExpirando) => { setSelectedTableProduct(item); setIsFlashSaleModalOpen(true); };
    const handleDonate = (item: ProductoExpirando) => { setSelectedTableProduct(item); setIsDonationModalOpen(true); };
    const handleRegisterWaste = (item: ProductoExpirando) => { setSelectedTableProduct(item); setIsWasteModalOpen(true); };
    const handleRelocation = (item: ProductoExpirando) => { setSelectedTableProduct(item); setIsRelocationModalOpen(true); };

    const handleActionSuccess = async () => {
        if (selectedTableProduct) {
            toast.success(`✅ Acción registrada para ${selectedTableProduct.nombre}`);
            await loadProducts();
            // Refresh waste entries after action
            if (user?.uid) {
                complianceService.getWasteEntries(user.uid).then(setWasteEntries).catch(console.error);
            }
        }
    };

    const getProductData = () => {
        if (!selectedTableProduct) return null;
        return {
            id: String(selectedTableProduct.id),
            product_name: selectedTableProduct.nombre,
            quantity: selectedTableProduct.cantidad,
            price: parseFloat(selectedTableProduct.precio.replace('$', '').replace('€', '')) || 2.0,
            location: selectedTableProduct.categoria,
            lot: 'L-TABLE',
            sku: selectedTableProduct.sku || 'SKU-TABLE',
        };
    };

    // --- COMPLIANCE METRICS (Real-time from Firestore) ---
    const allDonations = [...pendingProposals, ...donations];
    const nowMetrics = new Date();
    const currentMonth = nowMetrics.getMonth();
    const currentYear = nowMetrics.getFullYear();

    // 1. Current Month Donations
    const thisMonthDonations = allDonations.filter((d) => {
        const dDate = new Date(d.created_at);
        return dDate.getMonth() === currentMonth && dDate.getFullYear() === currentYear;
    });

    // 2. Current Month Waste
    const thisMonthWaste = wasteEntries.filter((w) => {
        const wDate = new Date(w.date || w.created_at);
        return wDate.getMonth() === currentMonth && wDate.getFullYear() === currentYear;
    });

    // 3. Totals for KPI Cards
    const totalDonationKg = thisMonthDonations.reduce((sum, d) => sum + (Number(d.kg) || Number(d.quantity) || 0), 0);
    const totalWasteKg = thisMonthWaste.reduce((sum, w) => sum + (Number(w.kg) || 0), 0);
    const totalRescuedValue = thisMonthDonations.reduce((sum, d) => sum + (Number(d.value_eur) || 0), 0);

    // CO2 estimate: 1kg food waste avoided ≈ 2.5kg CO2eq (FAO standard)
    const co2Saved = Math.round((totalDonationKg + totalWasteKg) * 2.5 * 10) / 10;

    // KPI cards config (Styled for premium look, i18n-driven)
    const kpiCards = [
        {
            label: t('sustainability_page.kpi.co2_label'),
            value: `${co2Saved} kg`,
            icon: <Leaf className="h-4 w-4 text-emerald-600" />,
            iconBg: 'bg-emerald-50',
            tip: t('sustainability_page.kpi.co2_tip'),
        },
        {
            label: t('sustainability_page.kpi.waste_label'),
            value: `${totalWasteKg.toFixed(1)} kg`,
            icon: <Recycle className="h-4 w-4 text-amber-600" />,
            iconBg: 'bg-amber-50',
            tip: t('sustainability_page.kpi.waste_tip'),
        },
        {
            label: t('sustainability_page.kpi.donations_label'),
            value: `${totalDonationKg.toFixed(1)} kg`,
            icon: <Heart className="h-4 w-4 text-pink-600" />,
            iconBg: 'bg-pink-50',
            tip: t('sustainability_page.kpi.donations_tip'),
        },
        {
            label: t('sustainability_page.kpi.value_label'),
            value: `${totalRescuedValue.toFixed(2)} €`,
            icon: <Euro className="h-4 w-4 text-blue-600" />,
            iconBg: 'bg-blue-50',
            tip: t('sustainability_page.kpi.value_tip'),
        },
    ];

    return (
        <ChatSplitLayout>
            <div className="p-8 space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto">

                {/* Header — Tarea: título "Sostenibilidad", sin subtítulo */}
                <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
                    <Leaf className="w-8 h-8 text-emerald-600" />
                    {t('sustainability_page.title')}
                </h1>

                {/* KPI Impact Cards — Real-time from Legal Registry */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {kpiCards.map((card) => (
                        <Card key={card.label} className="border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                            <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                                <CardTitle className="text-[10px] font-bold text-slate-500 tracking-wider">
                                    {card.label}
                                </CardTitle>
                                <div className={`p-1.5 ${card.iconBg} rounded-lg`}>
                                    {card.icon}
                                </div>
                            </CardHeader>
                            <CardContent>
                                {loadingImpact ? (
                                    <div className="h-8 w-16 bg-slate-100 rounded animate-pulse" />
                                ) : (
                                    <div className="text-2xl font-bold text-slate-800">{card.value}</div>
                                )}
                                <p className="text-[10px] text-slate-500 mt-1 line-clamp-1">{card.tip}</p>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                {/* Predicción de Demanda Inteligente — passes selectedProduct up to parent */}
                <LightGBMForecastChart
                    selectedProduct={forecastSelectedProduct}
                    onProductChange={setForecastSelectedProduct}
                />

                {/* Cantidades de Pedido Recomendadas — highlights/ injects product selected above */}
                <div className="grid grid-cols-1 gap-8">
                    <RecommendedOrderCard
                        recomendaciones={recommendations}
                        selectedProduct={forecastSelectedProduct || undefined}
                        onDemandRecommendation={onDemandRecommendation}
                        loadingOnDemand={loadingOnDemand}
                    />
                </div>

                {/* Trazabilidad — connected to forecast product selector */}
                <TraceabilityCard selectedProduct={forecastSelectedProduct || undefined} />

                {/* Productos por Expirar */}
                <div className="mb-8">
                    {loadingProducts ? (
                        <Card className="border-emerald-100 bg-white shadow-sm h-[300px] flex items-center justify-center">
                            <div className="flex flex-col items-center gap-4 text-emerald-600">
                                <Loader2 className="h-10 w-10 animate-spin" />
                                <p className="font-medium animate-pulse">{t('sustainability_page.loading_inventory')}</p>
                            </div>
                        </Card>
                    ) : products.length === 0 ? (
                        <Card className="border-dashed border-2 border-slate-200 bg-slate-50/50 h-[300px] flex items-center justify-center">
                            <div className="text-center space-y-4">
                                <Package className="h-12 w-12 text-slate-300 mx-auto" />
                                <p className="text-slate-700 font-semibold text-lg">{t('sustainability_page.no_expiring')}</p>
                                <p className="text-sm text-slate-500 max-w-md">
                                    {t('sustainability_page.no_expiring_desc')}
                                </p>
                            </div>
                        </Card>
                    ) : (
                        <TablaProductosPorExpirar
                            productos={products}
                            onDonar={handleDonate}
                            onMerma={handleRegisterWaste}
                            onVentaFlash={handleFlashSale}
                            onReubicar={handleRelocation}
                            selectedProduct={forecastSelectedProduct || undefined}
                        />
                    )}
                </div>

                {/* ── Resumen IA — synthesis of all cards above ── */}
                <AIInsightsSummaryCard
                    productos={products}
                    recomendaciones={recommendations}
                    selectedProduct={forecastSelectedProduct || undefined}
                    loading={loadingProducts}
                />

                {/* Modals */}
                <OperationalDonationModal open={isDonationModalOpen} onOpenChange={setIsDonationModalOpen} product={getProductData()} onSuccess={handleActionSuccess} />
                <OperationalWasteModal open={isWasteModalOpen} onOpenChange={setIsWasteModalOpen} product={getProductData()} onSuccess={handleActionSuccess} />
                <OperationalMarketplaceModal open={isFlashSaleModalOpen} onOpenChange={setIsFlashSaleModalOpen} product={getProductData()} onSuccess={handleActionSuccess} />
                <OperationalRelocationModal open={isRelocationModalOpen} onOpenChange={setIsRelocationModalOpen} product={getProductData()} onSuccess={handleActionSuccess} />
            </div>
        </ChatSplitLayout>
    );
}
