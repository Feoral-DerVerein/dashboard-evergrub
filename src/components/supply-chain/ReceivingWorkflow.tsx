import { useState, useCallback } from 'react';
import { CheckCircle2, XCircle, AlertTriangle, Thermometer, Weight, Camera, ClipboardList, ChevronRight, ChevronLeft, Scan, Check, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { supplyChainService, Shipment, ChainEvent } from '@/services/supplyChainService';
import { productCatalogService, Product } from '@/services/productCatalogService';
import { GS1Scanner } from './GS1Scanner';
import { GS1ScanResult } from '@/services/gs1Service';
import { useAuth } from '@/context/AuthContext';

type ReceivingDecision = 'accepted' | 'partial' | 'rejected';
type VisualResult = 'ok' | 'minor_damage' | 'major_damage';

interface State {
    sscc: string; shipment: Shipment | null; product: Product | null;
    expectedKg: number; actualKg: string;
    measuredTemp: string;
    visual: VisualResult; visualNotes: string;
    decision: ReceivingDecision; partialKg: string; incidentNotes: string; operator: string;
}

const STEPS = [
    { n: 1, label: 'Identificar', icon: Scan },
    { n: 2, label: 'Peso', icon: Weight },
    { n: 3, label: 'Temperatura', icon: Thermometer },
    { n: 4, label: 'Visual', icon: Camera },
    { n: 5, label: 'Decisión', icon: ClipboardList },
    { n: 6, label: 'Completado', icon: CheckCircle2 },
];

export function ReceivingWorkflow({ onComplete }: { onComplete?: (e: Omit<ChainEvent, 'id'>) => void }) {
    const { user } = useAuth();
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [s, set] = useState<State>({
        sscc: '', shipment: null, product: null,
        expectedKg: 0, actualKg: '',
        measuredTemp: '',
        visual: 'ok', visualNotes: '',
        decision: 'accepted', partialKg: '', incidentNotes: '', operator: '',
    });
    const up = (p: Partial<State>) => set(prev => ({ ...prev, ...p }));

    const loadShipment = useCallback(async (sscc: string) => {
        if (!user?.uid || sscc.replace(/\D/g, '').length < 10) return;
        setLoading(true);
        try {
            const found = await supplyChainService.lookupBySSCC(sscc.replace(/\D/g, ''), user.uid);
            if (found) {
                const product = found.gtin ? await productCatalogService.getProductByGTIN(found.gtin, user.uid) : null;
                up({ shipment: found, product, expectedKg: found.quantity_kg, sscc });
                toast.success(`✓ ${found.product_name} · ${found.quantity_kg} kg`);
            } else toast.warning('SSCC no encontrado en el sistema');
        } finally { setLoading(false); }
    }, [user?.uid]);

    const handleScan = (result: GS1ScanResult) => {
        if (!result.isValid) return;
        if (result.sscc) loadShipment(result.sscc);
        else if (result.batchLot) {
            up({ sscc: result.sscc || '' });
            toast.info('Código sin SSCC. Busca el palé manualmente.');
        }
    };

    const registerEvent = async () => {
        if (!s.shipment?.id || !user?.uid) return;
        setLoading(true);
        try {
            const actualKg = parseFloat(s.actualKg) || s.expectedKg;
            const temp = parseFloat(s.measuredTemp);
            const maxTemp = s.product?.max_temp_c ?? s.shipment.max_temp_c;
            const tempOk = maxTemp === undefined || isNaN(temp) || temp <= maxTemp;

            const event: Omit<ChainEvent, 'id'> = {
                shipment_id: s.shipment.id,
                tenant_id: user.uid,
                event_type: s.decision === 'rejected' ? 'incident' : 'warehouse_arrival',
                stage: 'warehouse',
                location: s.shipment.warehouse_name || s.shipment.destination_name || 'Almacén',
                timestamp: new Date().toISOString(),
                temperature_c: isNaN(temp) ? undefined : temp,
                operator: s.operator || user.email || 'Almacén',
                notes: [
                    `Recepción: ${s.decision === 'accepted' ? 'CONFORME' : s.decision === 'partial' ? 'PARCIAL' : 'RECHAZADO'}`,
                    `Peso esperado: ${s.expectedKg} kg · Real: ${actualKg} kg`,
                    !isNaN(temp) ? `Temperatura: ${temp}°C (máx ${maxTemp}°C) — ${tempOk ? 'OK' : 'EXCEDIDA'}` : null,
                    `Embalaje: ${s.visual === 'ok' ? 'OK' : s.visual === 'minor_damage' ? 'Daño leve' : 'Daño grave'}`,
                    s.visualNotes || null, s.incidentNotes || null,
                ].filter(Boolean).join(' · '),
                epcis_biz_step: s.decision === 'rejected' ? 'urn:epcglobal:cbv:bizstep:holding' : 'urn:epcglobal:cbv:bizstep:receiving',
                epcis_disposition: s.decision === 'accepted' ? 'urn:epcglobal:cbv:disp:conformant' : s.decision === 'partial' ? 'urn:epcglobal:cbv:disp:in_progress' : 'urn:epcglobal:cbv:disp:non_conformant',
            } as Omit<ChainEvent, 'id'>;

            await supplyChainService.addEvent(event);
            if (s.decision !== 'rejected') await supplyChainService.updateShipmentStage(s.shipment.id, 'warehouse', 'at_warehouse');
            onComplete?.(event);
            setStep(6);
            toast.success('Recepción registrada (EPCIS warehouse_arrival)');
        } catch (e: any) { toast.error(e.message); }
        finally { setLoading(false); }
    };

    const reset = () => { setStep(1); set({ sscc: '', shipment: null, product: null, expectedKg: 0, actualKg: '', measuredTemp: '', visual: 'ok', visualNotes: '', decision: 'accepted', partialKg: '', incidentNotes: '', operator: '' }); };

    const actual = parseFloat(s.actualKg);
    const diff = s.expectedKg > 0 && !isNaN(actual) ? actual - s.expectedKg : null;
    const tempNum = parseFloat(s.measuredTemp);
    const maxTempNum = s.product?.max_temp_c ?? s.shipment?.max_temp_c;
    const tempOk = maxTempNum === undefined || isNaN(tempNum) || tempNum <= maxTempNum;
    const isCold = s.product?.requires_cold_chain || s.shipment?.requires_cold_chain;

    const canProceed = () => {
        if (step === 1) return !!s.shipment;
        if (step === 2) return !!s.actualKg;
        if (step === 3) return !isCold || !!s.measuredTemp;
        if (step === 5) return !!s.operator;
        return true;
    };

    return (
        <div className="space-y-5">
            {/* Progress */}
            <div className="flex items-center">
                {STEPS.map((st, i) => (
                    <div key={st.n} className="flex items-center flex-1">
                        <div className="flex flex-col items-center gap-1 flex-1">
                            <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${step > st.n ? 'bg-emerald-500 text-white' : step === st.n ? 'bg-violet-600 text-white ring-4 ring-violet-100' : 'bg-slate-100 text-slate-400'}`}>
                                {step > st.n ? <Check className="h-4 w-4" /> : st.n}
                            </div>
                            <span className={`text-[9px] hidden sm:block text-center leading-tight ${step === st.n ? 'text-violet-700 font-semibold' : 'text-slate-400'}`}>{st.label}</span>
                        </div>
                        {i < STEPS.length - 1 && <div className={`h-0.5 w-full -mx-2 mt-[-18px] ${step > st.n ? 'bg-emerald-400' : 'bg-slate-200'}`} />}
                    </div>
                ))}
            </div>

            {/* Step 1: Identify */}
            {step === 1 && (
                <div className="space-y-4">
                    <div className="bg-violet-50 border border-violet-200 rounded-xl p-3">
                        <p className="text-sm font-semibold text-violet-800">📦 Escanea el SSCC del palé</p>
                        <p className="text-xs text-violet-600 mt-0.5">Usa la cámara, el lector USB, o escribe el código manualmente</p>
                    </div>
                    <GS1Scanner storeGLN="0841414100001" autoCapture onScanComplete={handleScan} />
                    <div className="flex gap-2">
                        <Input placeholder="SSCC-18 manual..." className="font-mono text-sm h-9 flex-1"
                            value={s.sscc} onChange={e => up({ sscc: e.target.value })} />
                        <Button size="sm" onClick={() => loadShipment(s.sscc)} disabled={loading} className="h-9">
                            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Buscar'}
                        </Button>
                    </div>
                    {s.shipment && (
                        <div className="bg-emerald-50 border-2 border-emerald-300 rounded-xl p-4">
                            <div className="flex items-center gap-2 mb-2">
                                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                                <span className="font-semibold text-emerald-800 text-sm">Palé identificado</span>
                            </div>
                            <div className="grid grid-cols-2 gap-2 text-xs">
                                {[
                                    ['Producto', s.shipment.product_name],
                                    ['Proveedor', s.shipment.supplier_name],
                                    ['Lote', s.shipment.batch_number],
                                    ['Esperado', `${s.shipment.quantity_kg} kg`],
                                    ['Cadena frío', s.shipment.requires_cold_chain ? `≤${s.shipment.max_temp_c}°C` : 'No'],
                                    ['Estado', s.shipment.status],
                                ].map(([l, v]) => (
                                    <div key={l as string}><div className="text-slate-400">{l}</div><div className="font-semibold text-slate-700">{v || '—'}</div></div>
                                ))}
                            </div>
                            {s.product?.allergens && s.product.allergens.length > 0 && (
                                <p className="text-[11px] text-amber-700 mt-2">⚠ Alergenos: {s.product.allergens.join(', ')}</p>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Step 2: Weight */}
            {step === 2 && (
                <div className="space-y-4">
                    <div className="bg-blue-50 border border-blue-200 rounded-xl p-3">
                        <p className="text-sm font-semibold text-blue-800">⚖️ Verifica el peso en báscula</p>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-slate-50 rounded-xl p-4 text-center">
                            <div className="text-xs text-slate-400 mb-1">Albarán</div>
                            <div className="text-2xl font-bold">{s.expectedKg} kg</div>
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-700">Báscula *</label>
                            <Input type="number" step="0.1" placeholder="450.0" className="h-12 text-xl font-bold text-center"
                                value={s.actualKg} onChange={e => up({ actualKg: e.target.value })} />
                        </div>
                    </div>
                    {diff !== null && (
                        <div className={`rounded-xl p-3 text-sm font-bold text-center ${Math.abs(diff) < 2 ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : Math.abs(diff) < 10 ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-red-50 text-red-700 border-2 border-red-300'}`}>
                            {diff >= 0 ? '+' : ''}{diff.toFixed(1)} kg {Math.abs(diff) < 2 ? '✓ Conforme' : Math.abs(diff) < 10 ? '⚠ Diferencia notable' : '✗ Registrar incidencia'}
                        </div>
                    )}
                </div>
            )}

            {/* Step 3: Temperature */}
            {step === 3 && (
                <div className="space-y-4">
                    <div className={`rounded-xl p-3 border ${isCold ? 'bg-cyan-50 border-cyan-200' : 'bg-slate-50 border-slate-200'}`}>
                        <p className={`text-sm font-semibold ${isCold ? 'text-cyan-800' : 'text-slate-600'}`}>🌡 Control de temperatura</p>
                        {!isCold && <p className="text-xs text-slate-400 mt-0.5">Producto sin cadena de frío — continúa al siguiente paso</p>}
                    </div>
                    {isCold && (
                        <div className="space-y-3">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-slate-50 rounded-xl p-4 text-center">
                                    <div className="text-xs text-slate-400 mb-1">Máximo permitido</div>
                                    <div className="text-2xl font-bold">{maxTempNum}°C</div>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-semibold text-slate-700">Medida *</label>
                                    <Input type="number" step="0.1" placeholder="1.8" className="h-12 text-xl font-bold text-center"
                                        value={s.measuredTemp} onChange={e => up({ measuredTemp: e.target.value })} />
                                </div>
                            </div>
                            {s.measuredTemp && (
                                <div className={`rounded-xl p-3 text-sm font-bold text-center ${tempOk ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border-2 border-red-400'}`}>
                                    {tempOk ? `✓ ${tempNum}°C — OK (≤${maxTempNum}°C)` : `✗ TEMPERATURA EXCEDIDA: ${tempNum}°C > ${maxTempNum}°C`}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Step 4: Visual */}
            {step === 4 && (
                <div className="space-y-4">
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                        <p className="text-sm font-semibold text-amber-800">📸 Inspección visual del embalaje</p>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                        {([
                            { val: 'ok' as VisualResult, label: 'Sin daños', icon: '✅' },
                            { val: 'minor_damage' as VisualResult, label: 'Daño leve', icon: '⚠️' },
                            { val: 'major_damage' as VisualResult, label: 'Daño grave', icon: '❌' },
                        ]).map(opt => (
                            <button key={opt.val} onClick={() => up({ visual: opt.val })}
                                className={`rounded-xl p-3 border-2 text-center transition-all text-sm font-semibold ${s.visual === opt.val ? 'bg-violet-100 border-violet-400 shadow' : 'bg-white border-slate-200 hover:border-slate-300'}`}>
                                <div className="text-2xl mb-1">{opt.icon}</div>{opt.label}
                            </button>
                        ))}
                    </div>
                    <Input placeholder="Observaciones (opcional)" className="h-9"
                        value={s.visualNotes} onChange={e => up({ visualNotes: e.target.value })} />
                </div>
            )}

            {/* Step 5: Decision */}
            {step === 5 && (
                <div className="space-y-4">
                    <div className="bg-white border rounded-xl p-4 text-xs space-y-1.5">
                        <div className="font-bold text-slate-600 mb-2">Resumen de recepción</div>
                        {[
                            ['Producto', s.shipment?.product_name],
                            ['Peso esperado / real', `${s.expectedKg} kg / ${s.actualKg || '?'} kg`],
                            isCold ? ['Temperatura', `${s.measuredTemp || '?'}°C (máx ${maxTempNum}°C) ${tempOk ? '✓' : '✗ EXCEDIDA'}`] : null,
                            ['Embalaje', s.visual === 'ok' ? '✓ OK' : s.visual === 'minor_damage' ? '⚠ Daño leve' : '✗ Daño grave'],
                        ].filter(Boolean).map(([l, v]) => (
                            <div key={l as string} className="flex justify-between">
                                <span className="text-slate-400">{l}</span><span className="font-semibold">{v}</span>
                            </div>
                        ))}
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                        {(['accepted', 'partial', 'rejected'] as ReceivingDecision[]).map(d => (
                            <button key={d} onClick={() => up({ decision: d })}
                                className={`rounded-xl p-3 border-2 text-center text-xs font-bold transition-all ${s.decision === d ? d === 'accepted' ? 'bg-emerald-100 border-emerald-400' : d === 'partial' ? 'bg-amber-100 border-amber-400' : 'bg-red-100 border-red-400' : 'bg-white border-slate-200'}`}>
                                {d === 'accepted' ? '✅ Aceptar' : d === 'partial' ? '⚠️ Parcial' : '❌ Rechazar'}
                            </button>
                        ))}
                    </div>
                    {s.decision !== 'accepted' && (
                        <Input placeholder={s.decision === 'partial' ? 'Kg aceptados' : 'Motivo de rechazo *'} className="h-9"
                            value={s.decision === 'partial' ? s.partialKg : s.incidentNotes}
                            onChange={e => up(s.decision === 'partial' ? { partialKg: e.target.value } : { incidentNotes: e.target.value })} />
                    )}
                    <Input placeholder="Nombre del responsable *" className="h-9"
                        value={s.operator} onChange={e => up({ operator: e.target.value })} />
                </div>
            )}

            {/* Step 6: Done */}
            {step === 6 && (
                <div className="text-center space-y-5 py-8">
                    <div className="h-20 w-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto">
                        <CheckCircle2 className="h-10 w-10 text-emerald-600" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-slate-800">Recepción registrada</h3>
                        <p className="text-xs text-slate-400 mt-1">EPCIS warehouse_arrival · Regl. (CE) 178/2002</p>
                    </div>
                    <Button onClick={reset} variant="outline">Nueva recepción</Button>
                </div>
            )}

            {/* Navigation */}
            {step < 6 && (
                <div className="flex justify-between pt-3 border-t border-slate-100">
                    <Button variant="outline" size="sm" onClick={() => setStep(n => n - 1)} disabled={step === 1}>
                        <ChevronLeft className="h-4 w-4 mr-1" />Atrás
                    </Button>
                    {step < 5 ? (
                        <Button size="sm" onClick={() => setStep(n => n + 1)} disabled={!canProceed()}
                            className="bg-violet-600 hover:bg-violet-500 text-white">
                            Siguiente<ChevronRight className="h-4 w-4 ml-1" />
                        </Button>
                    ) : (
                        <Button size="sm" onClick={registerEvent} disabled={!canProceed() || loading}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white">
                            {loading ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Check className="h-4 w-4 mr-1" />}
                            Registrar
                        </Button>
                    )}
                </div>
            )}
        </div>
    );
}
