/**
 * Supplier Portal — Portal de Proveedores Negentropy
 *
 * Página accesible para que los proveedores (Almetllet y otros)
 * registren sus expediciones sin necesidad de EDI ni ERP.
 *
 * Flujo:
 *  1. Proveedor completa el formulario (GTIN, lote, kg, caducidad)
 *  2. Negentropy genera el SSCC + etiqueta GS1-128
 *  3. El proveedor imprime y pega la etiqueta en el palé
 *  4. Se crea un envío "pending" en Firestore visible para la tienda
 */

import { useState } from 'react';
import { Package, CheckCircle2, Printer, Loader2, Tag, ArrowRight, Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { supplyChainService } from '@/services/supplyChainService';
import { gs1Utils } from '@/services/gs1Service';
import { GS1LabelGenerator } from '@/components/supply-chain/GS1LabelGenerator';
import { useAuth } from '@/context/AuthContext';

interface PortalForm {
    supplierName: string;
    supplierGln: string;
    productName: string;
    gtin: string;
    lot: string;
    expiryDate: string;       // ISO date for input
    expiryGS1: string;        // YYMMDD for GS1
    weightKg: string;
    category: string;
    requiresColdChain: boolean;
    maxTempC: string;
    carrier: string;
    expectedArrival: string;  // ISO date
}

const CATEGORIES = ['Frutas', 'Verduras', 'Cítricos', 'Frutos Secos', 'Carne', 'Pescado', 'Lácteos', 'Panadería', 'Conservas', 'Otros'];

export function SupplierPortal({ tenantId }: { tenantId?: string }) {
    const { user } = useAuth();
    const tid = tenantId || user?.uid || '';

    const [f, setF] = useState<PortalForm>({
        supplierName: '', supplierGln: '',
        productName: '', gtin: '', lot: '',
        expiryDate: '', expiryGS1: '',
        weightKg: '', category: '',
        requiresColdChain: false, maxTempC: '',
        carrier: '', expectedArrival: '',
    });
    const up = (p: Partial<PortalForm>) => setF(s => ({ ...s, ...p }));

    const [step, setStep] = useState<'form' | 'label' | 'done'>('form');
    const [sscc, setSscc] = useState('');
    const [shipmentId, setShipmentId] = useState('');
    const [loading, setLoading] = useState(false);

    const handleExpiryChange = (iso: string) => {
        if (!iso) { up({ expiryDate: '', expiryGS1: '' }); return; }
        const d = new Date(iso);
        const yy = d.getFullYear().toString().slice(-2);
        const mm = (d.getMonth() + 1).toString().padStart(2, '0');
        const dd = d.getDate().toString().padStart(2, '0');
        up({ expiryDate: iso, expiryGS1: yy + mm + dd });
    };

    const handleSubmit = async () => {
        if (!f.supplierName || !f.productName || !f.lot || !f.weightKg) {
            toast.error('Completa los campos obligatorios');
            return;
        }
        if (!tid) { toast.error('No hay sesión activa — contacta con el supermercado'); return; }

        setLoading(true);
        try {
            // Generate SSCC for this pallet
            const prefix = f.supplierGln.slice(0, 7) || '8414141';
            const generatedSSCC = gs1Utils.generateSSCC(prefix, Date.now().toString().slice(-9), 3);
            setSscc(generatedSSCC);

            // Create pending shipment
            const id = await supplyChainService.addShipment({
                tenant_id: tid,
                supplier_id: 'portal',
                supplier_name: f.supplierName,
                product_name: f.productName,
                product_category: f.category || 'General',
                quantity_kg: parseFloat(f.weightKg),
                batch_number: f.lot,
                lot_number: f.lot,
                sscc: generatedSSCC,
                gtin: f.gtin ? f.gtin.padStart(14, '0') : undefined,
                origin_date: new Date().toISOString().split('T')[0],
                estimated_arrival: f.expectedArrival || new Date(Date.now() + 86400000).toISOString().split('T')[0],
                status: 'pending',
                current_stage: 'supplier',
                requires_cold_chain: f.requiresColdChain,
                max_temp_c: f.requiresColdChain && f.maxTempC ? parseFloat(f.maxTempC) : undefined,
                carrier: f.carrier || 'A confirmar',
                destination_name: 'Supermercado Negentropy',
                destination_city: 'Lleida',
                pos_system: 'Comerzzia',
                notes: `Creado desde Portal Proveedores. GLN proveedor: ${f.supplierGln || 'N/A'}`,
            });

            setShipmentId(id);

            // Create dispatched event
            await supplyChainService.addEvent({
                shipment_id: id,
                tenant_id: tid,
                event_type: 'dispatched',
                stage: 'supplier',
                location: f.supplierName,
                timestamp: new Date().toISOString(),
                operator: f.supplierName,
                notes: `Expedición registrada por el proveedor vía portal web. SSCC: ${generatedSSCC}`,
                epcis_biz_step: 'urn:epcglobal:cbv:bizstep:shipping',
                epcis_disposition: 'urn:epcglobal:cbv:disp:in_transit',
            });

            setStep('label');
            toast.success('Expedición registrada correctamente');
        } catch (e: any) {
            toast.error('Error: ' + e.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-2xl mx-auto space-y-6">
            {/* Header */}
            <div className="bg-gradient-to-br from-violet-900 to-slate-900 text-white rounded-2xl p-6">
                <div className="flex items-center gap-3 mb-3">
                    <div className="h-10 w-10 bg-emerald-400/20 rounded-xl flex items-center justify-center">
                        <Building2 className="h-5 w-5 text-emerald-400" />
                    </div>
                    <div>
                        <h2 className="font-bold text-lg">Portal de Proveedores</h2>
                        <p className="text-slate-400 text-xs">Negentropy AI · Supermercado Lleida</p>
                    </div>
                </div>
                <p className="text-sm text-slate-300">
                    Registra tu expedición y genera la etiqueta GS1-128 para el palé.
                    El supermercado recibirá la notificación automáticamente.
                </p>
            </div>

            {/* Progress */}
            <div className="flex items-center gap-2 text-xs">
                {[
                    { key: 'form', label: '1. Datos' },
                    { key: 'label', label: '2. Etiqueta' },
                    { key: 'done', label: '3. Listo' },
                ].map(({ key, label }) => (
                    <div key={key} className="flex items-center gap-2 flex-1">
                        <div className={`flex-1 py-1.5 rounded-lg text-center font-semibold border transition-all ${step === key ? 'bg-violet-600 border-violet-600 text-white' : ['label', 'done'].includes(step) && ['form'].includes(key) ? 'bg-emerald-100 border-emerald-300 text-emerald-700' : 'border-slate-200 text-slate-400'}`}>
                            {label}
                        </div>
                        {key !== 'done' && <ArrowRight className="h-3 w-3 text-slate-300 shrink-0" />}
                    </div>
                ))}
            </div>

            {/* Form */}
            {step === 'form' && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                    <h3 className="font-semibold text-slate-800">Datos de la expedición</h3>

                    <div className="grid grid-cols-2 gap-3">
                        <div className="col-span-2 space-y-1.5">
                            <label className="text-xs font-semibold text-slate-700">Nombre de tu empresa *</label>
                            <Input placeholder="Cooperativa Almetllet" className="h-9"
                                value={f.supplierName} onChange={e => up({ supplierName: e.target.value })} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-slate-700">GLN de tu empresa (GS1)</label>
                            <Input placeholder="0841502800001" className="h-9 font-mono"
                                value={f.supplierGln} onChange={e => up({ supplierGln: e.target.value })} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-slate-700">Categoría</label>
                            <Select value={f.category} onValueChange={v => up({ category: v })}>
                                <SelectTrigger className="h-9"><SelectValue placeholder="Selecciona..." /></SelectTrigger>
                                <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                            </Select>
                        </div>
                        <div className="col-span-2 space-y-1.5">
                            <label className="text-xs font-semibold text-slate-700">Nombre del producto *</label>
                            <Input placeholder="Almendra Marcona Extra" className="h-9"
                                value={f.productName} onChange={e => up({ productName: e.target.value })} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-slate-700">GTIN-14 / EAN-13</label>
                            <Input placeholder="08415028000014" className="h-9 font-mono"
                                value={f.gtin} onChange={e => up({ gtin: e.target.value.replace(/\D/g, '') })} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-slate-700">Número de lote *</label>
                            <Input placeholder="ALM-2026-02-001" className="h-9 font-mono"
                                value={f.lot} onChange={e => up({ lot: e.target.value.toUpperCase() })} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-slate-700">Fecha de caducidad</label>
                            <Input type="date" className="h-9"
                                value={f.expiryDate} onChange={e => handleExpiryChange(e.target.value)} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-slate-700">Peso neto (kg) *</label>
                            <Input type="number" placeholder="450" className="h-9"
                                value={f.weightKg} onChange={e => up({ weightKg: e.target.value })} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-slate-700">Transportista</label>
                            <Input placeholder="Transports Lleida S.L." className="h-9"
                                value={f.carrier} onChange={e => up({ carrier: e.target.value })} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-slate-700">Fecha de entrega prevista</label>
                            <Input type="date" className="h-9"
                                value={f.expectedArrival} onChange={e => up({ expectedArrival: e.target.value })} />
                        </div>

                        {/* Cold chain toggle */}
                        <div className="col-span-2 flex items-center gap-3 bg-slate-50 rounded-xl p-3">
                            <input type="checkbox" id="coldchain" className="h-4 w-4"
                                checked={f.requiresColdChain}
                                onChange={e => up({ requiresColdChain: e.target.checked })} />
                            <label htmlFor="coldchain" className="text-sm font-medium text-slate-700 cursor-pointer">
                                Requiere cadena de frío
                            </label>
                            {f.requiresColdChain && (
                                <div className="flex items-center gap-2 ml-auto">
                                    <span className="text-xs text-slate-500">Máx.:</span>
                                    <Input type="number" placeholder="4" className="h-7 w-16 text-xs"
                                        value={f.maxTempC} onChange={e => up({ maxTempC: e.target.value })} />
                                    <span className="text-xs text-slate-500">°C</span>
                                </div>
                            )}
                        </div>
                    </div>

                    <Button onClick={handleSubmit} disabled={loading}
                        className="w-full bg-violet-600 hover:bg-violet-500 text-white h-11 font-semibold gap-2">
                        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Tag className="h-4 w-4" />}
                        Registrar expedición y generar etiqueta
                    </Button>
                </div>
            )}

            {/* Label */}
            {step === 'label' && sscc && (
                <div className="space-y-4">
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-start gap-3">
                        <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                        <div>
                            <p className="font-semibold text-emerald-800 text-sm">Expedición registrada en Negentropy</p>
                            <p className="text-xs text-emerald-600 mt-0.5">
                                SSCC generado: <span className="font-mono font-bold">{gs1Utils.formatSSCC(sscc)}</span>
                            </p>
                            <p className="text-xs text-emerald-600">
                                Imprime la etiqueta de abajo y pégala en el palé antes de entregarlo.
                            </p>
                        </div>
                    </div>

                    <GS1LabelGenerator
                        initialData={{
                            gtin: f.gtin,
                            batchLot: f.lot,
                            expiryDate: f.expiryGS1,
                            netWeightKg: f.weightKg,
                            sscc: sscc,
                            productName: f.productName,
                            supplierName: f.supplierName,
                            supplierGln: f.supplierGln,
                        }}
                        storeGLN="0841414100001"
                        companyGS1Prefix={f.supplierGln.slice(0, 7) || '8414141'}
                    />

                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs space-y-1 text-amber-700">
                        <p className="font-semibold">⚠ Instrucciones importantes:</p>
                        <ol className="list-decimal list-inside space-y-0.5">
                            <li>Imprime esta etiqueta en papel adhesivo (A6 / 10×15 cm)</li>
                            <li>Pégala en un lugar visible del palé, sin dañar otros códigos</li>
                            <li>El supermercado escaneará este código al recibir la mercancía</li>
                            <li>En caso de incidencia, llama al teléfono de logística</li>
                        </ol>
                    </div>

                    <Button onClick={() => setStep('done')} className="w-full gap-2">
                        <CheckCircle2 className="h-4 w-4" />Confirmar — etiqueta impresa y pegada
                    </Button>
                </div>
            )}

            {/* Done */}
            {step === 'done' && (
                <div className="text-center py-10 space-y-4 bg-white rounded-2xl border border-slate-200">
                    <div className="h-20 w-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto">
                        <CheckCircle2 className="h-10 w-10 text-emerald-600" />
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-slate-800">¡Todo listo!</h3>
                        <p className="text-sm text-slate-500 mt-1">La expedición está en el sistema Negentropy.</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                            El equipo de logística del supermercado recibirá la notificación.
                        </p>
                    </div>
                    <div className="text-xs text-slate-400 font-mono p-3 bg-slate-50 rounded-lg mx-6">
                        SSCC: {gs1Utils.formatSSCC(sscc)}<br />
                        Lote: {f.lot}<br />
                        {f.weightKg} kg · {f.productName}
                    </div>
                    <Button variant="outline" onClick={() => {
                        setStep('form');
                        setF({ supplierName: f.supplierName, supplierGln: f.supplierGln, productName: '', gtin: '', lot: '', expiryDate: '', expiryGS1: '', weightKg: '', category: f.category, requiresColdChain: false, maxTempC: '', carrier: f.carrier, expectedArrival: '' });
                        setSscc('');
                    }}>
                        Registrar otra expedición
                    </Button>
                </div>
            )}
        </div>
    );
}
