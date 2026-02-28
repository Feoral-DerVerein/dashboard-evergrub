/**
 * Lot Splitter — División de Palé GS1
 *
 * Divide un palé padre (SSCC-18) en N unidades menores,
 * generando un SSCC hijo por unidad.
 *
 * EPCIS: AggregationEvent (DISAGGREGATING)
 * Ref: GS1 EPCIS 2.0 · CBV: bizStep:unpacking
 */

import { useState } from 'react';
import { Package, ChevronRight, Check, Loader2, Copy, RefreshCw, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { supplyChainService, Shipment } from '@/services/supplyChainService';
import { traceabilityService, LotSplitResult } from '@/services/traceabilityService';
import { gs1Utils } from '@/services/gs1Service';
import { useAuth } from '@/context/AuthContext';

export function LotSplitter() {
    const { user } = useAuth();
    const [ssccInput, setSsccInput] = useState('');
    const [shipment, setShipment] = useState<Shipment | null>(null);
    const [childCount, setChildCount] = useState('');
    const [kgPerChild, setKgPerChild] = useState('');
    const [operator, setOperator] = useState('');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<LotSplitResult | null>(null);

    const lookupShipment = async () => {
        if (!user?.uid || !ssccInput) return;
        setLoading(true);
        try {
            const found = await supplyChainService.lookupBySSCC(ssccInput.replace(/\D/g, ''), user.uid);
            if (found) {
                setShipment(found);
                // Auto-suggest: equal split into 10 units
                const suggested = Math.floor(found.quantity_kg / 10);
                setChildCount('10');
                setKgPerChild(String(suggested));
                toast.success(`Palé encontrado: ${found.product_name} · ${found.quantity_kg} kg`);
            } else {
                toast.warning('SSCC no encontrado');
            }
        } finally { setLoading(false); }
    };

    const doSplit = async () => {
        if (!shipment?.id || !user?.uid) return;
        const n = parseInt(childCount);
        const kg = parseFloat(kgPerChild);
        if (isNaN(n) || n < 2 || n > 100) { toast.error('Número de unidades inválido (2-100)'); return; }
        if (isNaN(kg) || kg <= 0) { toast.error('Kg por unidad inválido'); return; }
        if (n * kg > shipment.quantity_kg * 1.05) { toast.error('El total de kg supera el palé padre (más del 5%)'); return; }

        setLoading(true);
        try {
            const res = await traceabilityService.splitLot({
                parentShipmentId: shipment.id,
                parentSSCC: shipment.sscc || ssccInput.replace(/\D/g, ''),
                childCount: n,
                kgPerChild: kg,
                companyGS1Prefix: '8414141',
                tenantId: user.uid,
                operator: operator || user.email || 'Almacén',
            });
            setResult(res);
            toast.success(`✓ ${n} unidades generadas con SSCC únicos`);
        } catch (e: any) { toast.error(e.message); }
        finally { setLoading(false); }
    };

    const totalKg = parseInt(childCount) * parseFloat(kgPerChild);
    const diff = shipment ? totalKg - shipment.quantity_kg : 0;

    return (
        <div className="space-y-5">
            {/* Find parent pallet */}
            <div className="bg-white/60 border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">1. Palé origen</div>
                <div className="flex gap-2">
                    <Input
                        placeholder="SSCC del palé padre (18 dígitos)"
                        className="font-mono text-sm h-9 flex-1"
                        value={ssccInput}
                        onChange={e => setSsccInput(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') lookupShipment(); }}
                    />
                    <Button size="sm" onClick={lookupShipment} disabled={loading || !ssccInput} className="h-9">
                        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Buscar'}
                    </Button>
                </div>

                {shipment && (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-xs">
                        <div className="flex items-center gap-2 mb-2">
                            <Check className="h-4 w-4 text-emerald-600" />
                            <span className="font-semibold text-emerald-800">{shipment.product_name}</span>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                            {[
                                ['Lote', shipment.batch_number],
                                ['Total', `${shipment.quantity_kg} kg`],
                                ['Proveedor', shipment.supplier_name],
                            ].map(([l, v]) => (
                                <div key={l as string}><div className="text-slate-400">{l}</div><div className="font-semibold">{v}</div></div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Split parameters */}
            {shipment && !result && (
                <div className="bg-white/60 border border-slate-200 rounded-xl p-4 space-y-3">
                    <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">2. Parámetros del split</div>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-700">Nº de unidades</label>
                            <Input type="number" min="2" max="100" placeholder="10" className="h-9"
                                value={childCount} onChange={e => setChildCount(e.target.value)} />
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-700">Kg por unidad</label>
                            <Input type="number" step="0.1" placeholder="45.0" className="h-9"
                                value={kgPerChild} onChange={e => setKgPerChild(e.target.value)} />
                        </div>
                    </div>

                    {!isNaN(totalKg) && totalKg > 0 && (
                        <div className={`rounded-lg p-2 text-xs text-center font-semibold ${Math.abs(diff) < 2 ? 'bg-emerald-50 text-emerald-700' : diff > 0 ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>
                            Total: {totalKg.toFixed(1)} kg / {shipment.quantity_kg} kg
                            {Math.abs(diff) < 2 ? ' ✓' : diff > 0 ? ' ✗ Supera el padre' : ` — ${Math.abs(diff).toFixed(1)} kg sin asignar`}
                        </div>
                    )}

                    <Input placeholder="Operario responsable del split" className="h-9"
                        value={operator} onChange={e => setOperator(e.target.value)} />

                    <Button onClick={doSplit} disabled={loading || !childCount || !kgPerChild}
                        className="w-full bg-violet-600 hover:bg-violet-500 text-white gap-2">
                        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Package className="h-4 w-4" />}
                        Dividir palé en {childCount || 'N'} unidades
                    </Button>
                </div>
            )}

            {/* Results */}
            {result && (
                <div className="bg-white/60 border border-slate-200 rounded-xl p-4 space-y-4">
                    <div className="flex items-center gap-2">
                        <Check className="h-5 w-5 text-emerald-600" />
                        <span className="font-semibold text-emerald-800">
                            {result.childSSCCs.length} SSCCs generados correctamente
                        </span>
                    </div>

                    <div className="text-xs text-slate-500 mb-2">
                        SSCC padre: <span className="font-mono font-bold">{gs1Utils.formatSSCC(result.parentSSCC)}</span>
                    </div>

                    <div className="space-y-1.5 max-h-64 overflow-y-auto">
                        {result.childSSCCs.map((sscc, i) => (
                            <div key={i} className="flex items-center gap-2 bg-slate-50 rounded-lg px-3 py-2">
                                <span className="text-[10px] text-slate-400 w-6 shrink-0">{i + 1}.</span>
                                <span className="font-mono text-xs font-semibold flex-1">{gs1Utils.formatSSCC(sscc)}</span>
                                <span className="text-xs text-slate-400">{result.kgPerChild} kg</span>
                                <button
                                    onClick={() => navigator.clipboard.writeText(sscc).then(() => toast.success('SSCC copiado'))}
                                    className="text-slate-400 hover:text-slate-600">
                                    <Copy className="h-3 w-3" />
                                </button>
                            </div>
                        ))}
                    </div>

                    <div className="text-[10px] text-slate-400 text-center">
                        Eventos EPCIS AggregationEvent (unpacking) registrados en Firestore
                    </div>

                    <Button variant="outline" size="sm" onClick={() => { setResult(null); setShipment(null); setSsccInput(''); }}
                        className="w-full gap-2">
                        <RefreshCw className="h-3.5 w-3.5" />Nuevo split
                    </Button>
                </div>
            )}
        </div>
    );
}
