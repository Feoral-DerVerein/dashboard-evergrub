import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
    ArrowLeft, Truck, Factory, Store, Wheat, Plus, RefreshCw,
    CheckCircle2, Clock, AlertTriangle, ThermometerSnowflake,
    Package, MapPin, Building2, Phone, Mail, ChevronDown, ChevronUp,
    Sparkles, Filter, Download, Shield, BarChart3, Leaf, Scan, Brain
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { ChatSplitLayout } from '@/components/layout/ChatSplitLayout';
import { GS1Scanner } from '@/components/supply-chain/GS1Scanner';
import { GS1LabelGenerator } from '@/components/supply-chain/GS1LabelGenerator';
import { ReceivingWorkflow } from '@/components/supply-chain/ReceivingWorkflow';
import { TraceabilityReport } from '@/components/supply-chain/TraceabilityReport';
import { LotSplitter } from '@/components/supply-chain/LotSplitter';
import { SupplierPortal } from '@/components/supply-chain/SupplierPortal';
import { AISupplyChainInsights } from '@/components/supply-chain/AISupplyChainInsights';
import { GS1ScanResult, scanResultToChainEvent } from '@/services/gs1Service';
import {
    supplyChainService, Supplier, Shipment, ChainEvent,
    ShipmentStatus, ChainStage
} from '@/services/supplyChainService';

// ─── Stage config ─────────────────────────────────────────────────────────────
const STAGES: { key: ChainStage; label: string; icon: any; color: string; bg: string }[] = [
    { key: 'supplier', label: 'Proveedor', icon: Wheat, color: 'text-amber-600', bg: 'bg-amber-50 border-amber-200' },
    { key: 'warehouse', label: 'Almacén', icon: Building2, color: 'text-blue-600', bg: 'bg-blue-50 border-blue-200' },
    { key: 'transport', label: 'Transporte', icon: Truck, color: 'text-violet-600', bg: 'bg-violet-50 border-violet-200' },
    { key: 'store', label: 'Tienda', icon: Store, color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-200' },
];

const STATUS_CONFIG: Record<ShipmentStatus, { label: string; color: string; icon: any }> = {
    pending: { label: 'Pendiente', color: 'bg-slate-100 text-slate-700 border-slate-200', icon: Clock },
    in_transit: { label: 'En Tránsito', color: 'bg-violet-100 text-violet-700 border-violet-200', icon: Truck },
    at_warehouse: { label: 'En Almacén', color: 'bg-blue-100 text-blue-700 border-blue-200', icon: Building2 },
    delivered: { label: 'Entregado', color: 'bg-emerald-100 text-emerald-700 border-emerald-200', icon: CheckCircle2 },
    delayed: { label: 'Retrasado', color: 'bg-red-100 text-red-700 border-red-200', icon: AlertTriangle },
};

const CERT_LABELS: Record<string, string> = {
    organic: '🌿 Ecológico', global_gap: '🌍 Global G.A.P.', ifs: '🏭 IFS Food',
    brc: '🔒 BRC', rainforest: '🌳 Rainforest', none: 'Sin certificación',
};

const CAT_LABELS: Record<string, string> = {
    farmer: '🌾 Agricultor', distributor: '🚛 Distribuidor',
    manufacturer: '🏭 Fabricante', cooperative: '🤝 Cooperativa',
};

// ─── Supply Chain Flow Visualizer ─────────────────────────────────────────────
function ChainFlow({ currentStage, status }: { currentStage: ChainStage; status: ShipmentStatus }) {
    const stageOrder: ChainStage[] = ['supplier', 'warehouse', 'transport', 'store'];
    const currentIdx = stageOrder.indexOf(currentStage);

    return (
        <div className="flex items-center gap-0 w-full">
            {STAGES.map((stage, i) => {
                const isDone = i < currentIdx || status === 'delivered';
                const isCurrent = i === currentIdx && status !== 'delivered';
                const isPending = i > currentIdx && status !== 'delivered';
                const StageIcon = stage.icon;

                return (
                    <div key={stage.key} className="flex items-center flex-1 min-w-0">
                        <div className="flex flex-col items-center gap-1 flex-shrink-0">
                            <div className={`h-8 w-8 rounded-full flex items-center justify-center border-2 transition-all ${isDone
                                ? 'bg-emerald-500 border-emerald-500 text-white'
                                : isCurrent
                                    ? `${stage.bg} border-2 ${stage.color} ring-2 ring-offset-1 ring-current`
                                    : 'bg-slate-100 border-slate-200 text-slate-400'
                                }`}>
                                {isDone
                                    ? <CheckCircle2 className="h-4 w-4" />
                                    : <StageIcon className="h-3.5 w-3.5" />}
                            </div>
                            <span className={`text-[10px] font-medium whitespace-nowrap ${isDone ? 'text-emerald-600' : isCurrent ? stage.color : 'text-slate-400'}`}>
                                {stage.label}
                            </span>
                        </div>
                        {i < STAGES.length - 1 && (
                            <div className={`h-0.5 flex-1 mx-1 mb-4 rounded ${isDone ? 'bg-emerald-400' : 'bg-slate-200'}`} />
                        )}
                    </div>
                );
            })}
        </div>
    );
}

// ─── Shipment detail timeline ─────────────────────────────────────────────────
function EventTimeline({ events }: { events: ChainEvent[] }) {
    const typeLabels: Record<string, string> = {
        dispatched: 'Expedición desde proveedor', warehouse_arrival: 'Llegada al almacén',
        warehouse_departure: 'Salida del almacén', in_transit: 'En tránsito',
        quality_check: 'Control de calidad', delivered: 'Entregado en tienda', incident: '⚠ Incidencia',
    };

    if (events.length === 0) return (
        <p className="text-sm text-slate-400 italic py-4 text-center">No hay eventos registrados para este envío.</p>
    );

    return (
        <div className="relative pl-6">
            <div className="absolute left-2 top-2 bottom-2 w-0.5 bg-slate-200 rounded" />
            {events.map((ev, i) => {
                const stage = STAGES.find(s => s.key === ev.stage);
                const StageIcon = stage?.icon || Package;
                return (
                    <div key={i} className="relative mb-5 last:mb-0">
                        <div className={`absolute -left-4 h-5 w-5 rounded-full flex items-center justify-center border-2 border-white ${stage?.bg || 'bg-slate-100'}`}>
                            <StageIcon className={`h-2.5 w-2.5 ${stage?.color || 'text-slate-500'}`} />
                        </div>
                        <div className="bg-white border border-slate-100 rounded-lg p-3 shadow-sm">
                            <div className="flex items-start justify-between gap-2 flex-wrap">
                                <span className="text-sm font-semibold text-slate-800">
                                    {typeLabels[ev.event_type] || ev.event_type}
                                </span>
                                <span className="text-xs text-slate-400">
                                    {new Date(ev.timestamp).toLocaleString('es-ES', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                </span>
                            </div>
                            <div className="flex flex-wrap gap-3 mt-1.5 text-xs text-slate-500">
                                {ev.location && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{ev.location}</span>}
                                {ev.temperature_c !== undefined && (
                                    <span className={`flex items-center gap-1 font-medium ${ev.temperature_c > 5 ? 'text-red-500' : 'text-blue-600'}`}>
                                        <ThermometerSnowflake className="h-3 w-3" />{ev.temperature_c}°C
                                    </span>
                                )}
                                {ev.operator && <span>👤 {ev.operator}</span>}
                            </div>
                            {ev.notes && <p className="text-xs text-slate-500 mt-1.5 italic">{ev.notes}</p>}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function SupplyChain() {
    const { user } = useAuth();
    const [shipments, setShipments] = useState<Shipment[]>([]);
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [events, setEvents] = useState<Record<string, ChainEvent[]>>({});
    const [loading, setLoading] = useState(true);
    const [seeding, setSeeding] = useState(false);
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [filterStatus, setFilterStatus] = useState<string>('all');

    // New shipment form
    const [showNewShipment, setShowNewShipment] = useState(false);
    const [newShipment, setNewShipment] = useState({
        supplier_id: '', product_name: '', product_category: '',
        quantity_kg: '', batch_number: '', origin_date: '',
        estimated_arrival: '', requires_cold_chain: 'false', max_temp_c: '',
        carrier: '', warehouse_name: '',
    });

    // New supplier form
    const [showNewSupplier, setShowNewSupplier] = useState(false);
    const [newSupplier, setNewSupplier] = useState({
        name: '', location: '', category: 'farmer', certification: 'none',
        contact_email: '', contact_phone: '', products: '',
    });

    // GS1 label generator pre-fill state
    const [labelInitialData, setLabelInitialData] = useState<any>({});

    // Auto-fill Nuevo Envío form from GS1 scan result
    const handleScanToForm = (result: GS1ScanResult) => {
        if (!result.isValid) return;
        setNewShipment(f => ({
            ...f,
            batch_number: result.batchLot || f.batch_number,
            quantity_kg: result.netWeightKg !== undefined ? String(result.netWeightKg) : f.quantity_kg,
            origin_date: result.productionDate
                ? result.productionDate.toISOString().split('T')[0] : f.origin_date,
            estimated_arrival: result.expirationDate
                ? result.expirationDate.toISOString().split('T')[0] : f.estimated_arrival,
        }));
        // Pre-fill label generator too
        setLabelInitialData({
            gtin: result.gtin || '',
            batchLot: result.batchLot || '',
            expiryDate: result.expirationDate
                ? (() => { const d = result.expirationDate!; const yy = d.getFullYear().toString().slice(-2); const mm = (d.getMonth() + 1).toString().padStart(2, '0'); const dd = d.getDate().toString().padStart(2, '0'); return yy + mm + dd; })()
                : '',
            netWeightKg: result.netWeightKg !== undefined ? String(result.netWeightKg) : '',
            sscc: result.sscc || '',
        });
        setShowNewShipment(true);
        toast.success('Formulario completado desde el escaneo GS1', {
            description: `Lote: ${result.batchLot || '—'} · ${result.netWeightKg !== undefined ? result.netWeightKg + ' kg' : ''}`,
        });
    };

    const load = async () => {
        if (!user?.uid) return;
        setLoading(true);
        try {
            const [s, sup] = await Promise.all([
                supplyChainService.getShipments(user.uid),
                supplyChainService.getSuppliers(user.uid),
            ]);
            setShipments(s);
            setSuppliers(sup);
        } catch (e) {
            toast.error('Error cargando datos de trazabilidad');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { load(); }, [user?.uid]);

    const loadEvents = async (shipmentId: string) => {
        if (events[shipmentId]) return; // already loaded
        const evs = await supplyChainService.getEvents(shipmentId);
        setEvents(prev => ({ ...prev, [shipmentId]: evs }));
    };

    const handleExpand = async (id: string) => {
        if (expandedId === id) {
            setExpandedId(null);
        } else {
            setExpandedId(id);
            await loadEvents(id);
        }
    };

    const handleSeed = async () => {
        if (!user?.uid) return;
        setSeeding(true);
        try {
            await supplyChainService.seedDemoData(user.uid);
            toast.success('Datos de demostración cargados correctamente');
            await load();
        } catch (e) {
            toast.error('Error al cargar datos demo');
        } finally {
            setSeeding(false);
        }
    };

    const handleAddShipment = async () => {
        if (!user?.uid || !newShipment.supplier_id || !newShipment.product_name || !newShipment.quantity_kg) {
            toast.error('Por favor completa los campos obligatorios');
            return;
        }
        const sup = suppliers.find(s => s.id === newShipment.supplier_id);
        await supplyChainService.addShipment({
            tenant_id: user.uid,
            supplier_id: newShipment.supplier_id,
            supplier_name: sup?.name || '',
            product_name: newShipment.product_name,
            product_category: newShipment.product_category,
            quantity_kg: parseFloat(newShipment.quantity_kg),
            batch_number: newShipment.batch_number || `BATCH-${Date.now().toString().slice(-8)}`,
            origin_date: newShipment.origin_date || new Date().toISOString().split('T')[0],
            estimated_arrival: newShipment.estimated_arrival || new Date().toISOString().split('T')[0],
            status: 'pending', current_stage: 'supplier',
            requires_cold_chain: newShipment.requires_cold_chain === 'true',
            max_temp_c: newShipment.max_temp_c ? parseFloat(newShipment.max_temp_c) : undefined,
            carrier: newShipment.carrier, warehouse_name: newShipment.warehouse_name,
        });
        toast.success('Envío registrado correctamente');
        setShowNewShipment(false);
        setNewShipment({ supplier_id: '', product_name: '', product_category: '', quantity_kg: '', batch_number: '', origin_date: '', estimated_arrival: '', requires_cold_chain: 'false', max_temp_c: '', carrier: '', warehouse_name: '' });
        await load();
    };

    const handleAddSupplier = async () => {
        if (!user?.uid || !newSupplier.name || !newSupplier.location) {
            toast.error('Nombre y ubicación son obligatorios');
            return;
        }
        await supplyChainService.addSupplier({ ...newSupplier as any, tenant_id: user.uid, active: true });
        toast.success('Proveedor registrado');
        setShowNewSupplier(false);
        setNewSupplier({ name: '', location: '', category: 'farmer', certification: 'none', contact_email: '', contact_phone: '', products: '' });
        await load();
    };

    // Stats
    const activeShipments = shipments.filter(s => s.status !== 'delivered');
    const deliveredThisMonth = shipments.filter(s => {
        if (s.status !== 'delivered' || !s.actual_arrival) return false;
        const d = new Date(s.actual_arrival);
        const n = new Date();
        return d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear();
    });
    const coldChainActive = activeShipments.filter(s => s.requires_cold_chain).length;
    const totalKgInTransit = activeShipments.reduce((s, sh) => s + (sh.quantity_kg || 0), 0);

    const filteredShipments = filterStatus === 'all'
        ? shipments
        : shipments.filter(s => s.status === filterStatus);

    return (
        <ChatSplitLayout>
            <div className="w-full max-w-5xl mx-auto px-6 py-6 space-y-6">

                {/* ── Header ── */}
                <header>
                    <div className="flex items-center gap-2 mb-4">
                        <Link to="/sustainability" className="text-slate-400 hover:text-slate-700 transition-colors">
                            <ArrowLeft className="h-5 w-5" />
                        </Link>
                        <span className="text-slate-300">/</span>
                        <span className="text-sm text-slate-500">Trazabilidad de Cadena</span>
                    </div>
                    <div className="flex items-start justify-between gap-4 flex-wrap">
                        <div>
                            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                                <Wheat className="h-6 w-6 text-amber-500" />
                                Trazabilidad de Cadena de Valor
                            </h1>
                            <p className="text-slate-500 text-sm mt-1">
                                Monitorización end-to-end: Proveedor → Almacén → Transporte → Tienda
                            </p>
                        </div>
                        <div className="flex gap-2 flex-wrap">
                            {shipments.length === 0 && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handleSeed}
                                    disabled={seeding}
                                    className="border-amber-200 text-amber-700 hover:bg-amber-50"
                                >
                                    <Sparkles className="h-4 w-4 mr-2" />
                                    {seeding ? 'Cargando...' : 'Cargar datos demo'}
                                </Button>
                            )}
                            <Button size="sm" variant="outline" onClick={load} disabled={loading}>
                                <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                                Actualizar
                            </Button>
                            <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => setShowNewShipment(true)}>
                                <Plus className="h-4 w-4 mr-2" />
                                Nuevo Envío
                            </Button>
                        </div>
                    </div>
                </header>

                {/* ── KPI Cards ── */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                        { label: 'Envíos activos', value: activeShipments.length, icon: Truck, color: 'text-violet-600', bg: 'bg-violet-50' },
                        { label: 'Kg en tránsito', value: `${totalKgInTransit.toFixed(0)} kg`, icon: Package, color: 'text-amber-600', bg: 'bg-amber-50' },
                        { label: 'Cadena frío activa', value: coldChainActive, icon: ThermometerSnowflake, color: 'text-blue-600', bg: 'bg-blue-50' },
                        { label: 'Proveedores', value: suppliers.length, icon: Building2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
                    ].map((kpi, i) => (
                        <Card key={i} className="bg-white/60 border-slate-200/80 shadow-sm">
                            <CardContent className="p-4">
                                <div className={`h-8 w-8 rounded-lg ${kpi.bg} flex items-center justify-center mb-2`}>
                                    <kpi.icon className={`h-4 w-4 ${kpi.color}`} />
                                </div>
                                <div className="text-xl font-bold text-slate-900">{kpi.value}</div>
                                <div className="text-xs text-slate-500 mt-0.5">{kpi.label}</div>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                {/* ── Tabs ── */}
                {/* ── GS1 State ── */}
                {/* (GLN input and scan-to-event handled inside the GS1 tab content) */}

                <Tabs defaultValue="ai" className="space-y-4">
                    <TabsList className="bg-white/40 border border-white/60 p-1 rounded-xl">
                        <TabsTrigger value="ai" className="text-sm font-bold flex items-center gap-2">
                            <span>🤖</span> Radar de Riesgo IA
                        </TabsTrigger>
                        <TabsTrigger value="gs1" className="text-sm font-bold flex items-center gap-2">
                            <Scan className="h-4 w-4" /> Escáner Operativo GS1
                        </TabsTrigger>
                    </TabsList>

                    {/* ── AI Insights Tab ── */}
                    <TabsContent value="ai" className="mt-4">
                        <AISupplyChainInsights />
                    </TabsContent>
                    <TabsContent value="gs1" className="mt-4">
                        <div className="grid md:grid-cols-2 gap-6">
                            {/* Scanner Side (Reception / Inspection) */}
                            <div className="space-y-4">
                                <Card className="bg-white/50 border-slate-200">
                                    <CardHeader className="pb-3">
                                        <CardTitle className="text-base flex items-center gap-2">
                                            <Scan className="h-5 w-5 text-indigo-600" />
                                            Operativa "Zero-Click"
                                        </CardTitle>
                                        <CardDescription className="text-xs leading-relaxed">
                                            Escanea un palé (SSCC). El sistema detectará automáticamente si es una recepción de almacén o una consulta de trazabilidad.
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <Tabs defaultValue="scanner">
                                            <TabsList className="bg-white/40 mb-4 w-full justify-start">
                                                <TabsTrigger value="scanner" className="text-xs flex-1"><Scan className="h-3.5 w-3.5 mr-1" />Aceptar / Trazar (Entrada)</TabsTrigger>
                                                <TabsTrigger value="generator" className="text-xs flex-1"><Truck className="h-3.5 w-3.5 mr-1" />Etiquetar (Salida)</TabsTrigger>
                                            </TabsList>

                                            <TabsContent value="scanner" className="space-y-4 mt-0">
                                                <GS1Scanner
                                                    storeGLN="0841414100001"
                                                    autoCapture={true}
                                                    onScanComplete={handleScanToForm}
                                                />
                                            </TabsContent>

                                            <TabsContent value="generator" className="mt-0">
                                                <GS1LabelGenerator
                                                    initialData={labelInitialData}
                                                    storeGLN="0841414100001"
                                                    companyGS1Prefix="8414141"
                                                />
                                            </TabsContent>
                                        </Tabs>
                                    </CardContent>
                                </Card>

                                <Card className="bg-indigo-50 border-indigo-100">
                                    <CardContent className="p-4 text-xs text-indigo-800 space-y-2">
                                        <p className="font-semibold flex items-center gap-1.5"><Brain className="h-4 w-4" />¿Cómo funciona el motor predictivo?</p>
                                        <p className="opacity-90 leading-relaxed">
                                            Nuestra IA no predice ventas, "salva lotes individuales". Al escanear un palé, cruzamos el tiempo en tránsito, posibles cortes de cadena de frío y el clima esperado. Si la IA detecta que ese producto va a caducar muy rápido, te avisará en este mismo panel para **Rechazarlo, Bajarle el Precio, o Donarlo hoy**.
                                        </p>
                                    </CardContent>
                                </Card>
                            </div>

                            {/* Deep Action side */}
                            <div className="space-y-4">
                                {/* Flow Reception UI directly linked to scan or manual action */}
                                <Card className="bg-white/50 border-slate-200">
                                    <CardHeader className="pb-3 border-b">
                                        <CardTitle className="text-sm">Flujo Guiado de Operario</CardTitle>
                                        <CardDescription className="text-xs">Resolución guiada manual o post-escáner.</CardDescription>
                                    </CardHeader>
                                    <CardContent className="pt-4">
                                        <Tabs defaultValue="receiving_flow">
                                            <TabsList className="bg-slate-100/50 mb-4 w-full grid grid-cols-2 text-xs h-9">
                                                <TabsTrigger value="receiving_flow" className="text-xs text-slate-600">Recepción Muelle</TabsTrigger>
                                                <TabsTrigger value="trace_report" className="text-xs text-slate-600">Trazabilidad/Split</TabsTrigger>
                                            </TabsList>

                                            <TabsContent value="receiving_flow" className="mt-0">
                                                <ReceivingWorkflow onComplete={() => load()} />
                                            </TabsContent>
                                            <TabsContent value="trace_report" className="mt-0">
                                                <TraceabilityReport />
                                            </TabsContent>
                                        </Tabs>
                                    </CardContent>
                                </Card>
                            </div>
                        </div>

                    </TabsContent>
                </Tabs>
            </div>
        </ChatSplitLayout>
    );
}
