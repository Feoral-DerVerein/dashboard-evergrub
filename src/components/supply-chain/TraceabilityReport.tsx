/**
 * Traceability Report — Informe CE 178/2002
 * Trazabilidad un paso atrás + un paso adelante
 * Con generación de alerta de retirada (RECALL) imprimible
 */

import { useState } from 'react';
import { Search, Printer, AlertTriangle, CheckCircle2, ArrowRight, ArrowLeft, Package, Truck, Building2, ShoppingCart, Heart, Loader2, Copy, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { traceabilityService, TraceabilityResult, RecallAlert } from '@/services/traceabilityService';
import { gs1Utils } from '@/services/gs1Service';
import { useAuth } from '@/context/AuthContext';

const NODE_ICONS: Record<string, any> = {
    supplier: Package, transport: Truck, warehouse: Building2, store: ShoppingCart, donation: Heart, consumer: ShoppingCart,
};
const NODE_COLORS: Record<string, string> = {
    supplier: 'bg-violet-100 border-violet-300 text-violet-800',
    transport: 'bg-blue-100 border-blue-300 text-blue-800',
    warehouse: 'bg-amber-100 border-amber-300 text-amber-800',
    store: 'bg-emerald-100 border-emerald-300 text-emerald-800',
    donation: 'bg-rose-100 border-rose-300 text-rose-800',
    consumer: 'bg-slate-100 border-slate-300 text-slate-700',
};

const EVENT_LABELS: Record<string, string> = {
    dispatched: 'Expedición', warehouse_arrival: 'Llegada almacén', warehouse_departure: 'Salida almacén',
    in_transit: 'En tránsito', quality_check: 'Control calidad', delivered: 'Entregado',
    donated: 'Donación', incident: 'Incidencia',
};

export function TraceabilityReport({ tenantIdOverride }: { tenantIdOverride?: string }) {
    const { user } = useAuth();
    const tid = tenantIdOverride || user?.uid || '';
    const [mode, setMode] = useState<'lot' | 'sscc'>('lot');
    const [gtin, setGtin] = useState('');
    const [lot, setLot] = useState('');
    const [sscc, setSscc] = useState('');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<TraceabilityResult | null>(null);
    const [recall, setRecall] = useState<RecallAlert | null>(null);
    const [showRecall, setShowRecall] = useState(false);

    const runTrace = async () => {
        if (!tid) { toast.error('No hay sesión activa'); return; }
        setLoading(true);
        setResult(null); setRecall(null);
        try {
            const res = mode === 'sscc'
                ? await traceabilityService.traceBySSCC(sscc, tid)
                : await traceabilityService.traceByLot(gtin, lot, tid);
            setResult(res);
            if (!res.found) toast.warning('No se encontraron registros para este lote');
        } catch (e: any) { toast.error(e.message); }
        finally { setLoading(false); }
    };

    const generateRecall = async () => {
        if (!result || !tid) return;
        setLoading(true);
        try {
            const alert = await traceabilityService.generateRecallAlert(
                result.query.gtin || gtin, result.query.batchLot || lot, tid
            );
            setRecall(alert);
            setShowRecall(true);
        } catch (e: any) { toast.error(e.message); }
        finally { setLoading(false); }
    };

    const printReport = () => {
        if (!result) return;
        const html = buildPrintHTML(result, recall);
        const w = window.open('', '_blank', 'width=900,height=700');
        if (!w) { toast.error('Activa ventanas emergentes para imprimir'); return; }
        w.document.write(html);
        w.document.close();
        w.focus();
        setTimeout(() => { w.print(); }, 600);
    };

    return (
        <div className="space-y-5">
            {/* Query panel */}
            <div className="bg-white/60 border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex gap-2">
                    <button onClick={() => setMode('lot')}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition-all ${mode === 'lot' ? 'bg-violet-100 border-violet-400 text-violet-800' : 'border-slate-200 text-slate-500'}`}>
                        Por GTIN + Lote
                    </button>
                    <button onClick={() => setMode('sscc')}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition-all ${mode === 'sscc' ? 'bg-violet-100 border-violet-400 text-violet-800' : 'border-slate-200 text-slate-500'}`}>
                        Por SSCC del palé
                    </button>
                </div>

                {mode === 'lot' ? (
                    <div className="grid grid-cols-2 gap-2">
                        <Input placeholder="GTIN-14: 08415028000014" className="h-9 font-mono text-sm"
                            value={gtin} onChange={e => setGtin(e.target.value)} />
                        <Input placeholder="Lote: ALM-2026-02-001" className="h-9 font-mono text-sm"
                            value={lot} onChange={e => setLot(e.target.value)} />
                    </div>
                ) : (
                    <Input placeholder="SSCC-18: 38414141..." className="h-9 font-mono text-sm"
                        value={sscc} onChange={e => setSscc(e.target.value)} />
                )}

                <Button onClick={runTrace} disabled={loading || (!lot && !sscc)}
                    className="w-full bg-violet-600 hover:bg-violet-500 text-white gap-2">
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                    Consultar trazabilidad
                </Button>
            </div>

            {/* Results */}
            {result && result.found && (
                <div className="space-y-4">
                    {/* Compliance badge */}
                    <div className={`rounded-xl p-4 border-2 ${result.compliance.complete ? 'bg-emerald-50 border-emerald-300' : 'bg-amber-50 border-amber-300'}`}>
                        <div className="flex items-center justify-between flex-wrap gap-2">
                            <div className="flex items-center gap-2">
                                {result.compliance.complete
                                    ? <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                                    : <AlertTriangle className="h-5 w-5 text-amber-600" />}
                                <div>
                                    <div className={`font-bold text-sm ${result.compliance.complete ? 'text-emerald-800' : 'text-amber-800'}`}>
                                        {result.compliance.complete ? 'Trazabilidad completa ✓' : 'Trazabilidad incompleta ⚠'}
                                    </div>
                                    <div className="text-xs text-slate-500">{result.compliance.regulation}</div>
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <Badge variant="outline" className="text-[10px]">
                                    {result.compliance.hasOneStepBack ? '✓' : '✗'} Paso atrás — {result.compliance.hasOneStepForward ? '✓' : '✗'} Paso adelante
                                </Badge>
                            </div>
                        </div>
                        {result.compliance.missingData.length > 0 && (
                            <ul className="mt-2 space-y-0.5">
                                {result.compliance.missingData.map((m, i) => (
                                    <li key={i} className="text-xs text-amber-700 flex items-center gap-1.5">
                                        <AlertTriangle className="h-3 w-3" />{m}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    {/* Summary */}
                    <div className="grid grid-cols-3 gap-3">
                        {[
                            { label: 'Producto', value: result.product_name || '—' },
                            { label: 'Envíos', value: String(result.shipments.length) },
                            { label: 'Kg totales', value: result.shipments.reduce((s, x) => s + x.quantity_kg, 0) + ' kg' },
                        ].map(f => (
                            <div key={f.label} className="bg-white/60 border border-slate-200 rounded-xl p-3 text-center">
                                <div className="text-[10px] text-slate-400 uppercase">{f.label}</div>
                                <div className="font-bold text-slate-800 text-sm">{f.value}</div>
                            </div>
                        ))}
                    </div>

                    {/* Timeline */}
                    <div className="bg-white/60 border border-slate-200 rounded-xl p-4">
                        <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
                            Cadena de custodia completa
                        </div>
                        <div className="space-y-2">
                            {result.timeline.map((node, i) => {
                                const Icon = NODE_ICONS[node.type] || Package;
                                return (
                                    <div key={i} className="flex items-start gap-3">
                                        <div className={`h-7 w-7 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${NODE_COLORS[node.type]}`}>
                                            <Icon className="h-3.5 w-3.5" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="text-xs font-semibold text-slate-700">
                                                    {EVENT_LABELS[node.event_type] || node.event_type}
                                                </span>
                                                <span className="text-[10px] text-slate-400">
                                                    {new Date(node.timestamp).toLocaleString('es-ES')}
                                                </span>
                                                {node.temperature_c !== undefined && (
                                                    <Badge variant="outline" className="text-[9px] bg-blue-50 text-blue-700 border-blue-200">
                                                        {node.temperature_c}°C
                                                    </Badge>
                                                )}
                                                {node.event_type === 'donated' && (
                                                    <Badge variant="outline" className="text-[9px] bg-rose-50 text-rose-700 border-rose-200">
                                                        Donación
                                                    </Badge>
                                                )}
                                            </div>
                                            <div className="text-[11px] text-slate-500 truncate">{node.label}</div>
                                            {node.operator && <div className="text-[10px] text-slate-400">{node.operator}</div>}
                                            {node.notes && <div className="text-[10px] text-slate-400 mt-0.5 line-clamp-2">{node.notes}</div>}
                                        </div>
                                        {i < result.timeline.length - 1 && (
                                            <div className="absolute ml-3.5 mt-7 h-4 w-0 border-l border-dashed border-slate-300" />
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Donation info */}
                    {result.hasDonation && result.donationEvent && (
                        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4">
                            <div className="flex items-center gap-2 mb-1">
                                <Heart className="h-4 w-4 text-rose-600" />
                                <span className="text-sm font-semibold text-rose-800">Donación registrada</span>
                            </div>
                            <p className="text-xs text-rose-700">{result.donationEvent.donation_recipient}</p>
                            <p className="text-[10px] text-rose-500 mt-0.5">
                                Ley 1/2025 · EPCIS: urn:epcglobal:cbv:disp:donated
                            </p>
                        </div>
                    )}

                    {/* Actions */}
                    <div className="flex gap-2 flex-wrap">
                        <Button onClick={printReport} variant="outline" size="sm" className="gap-1.5">
                            <Printer className="h-3.5 w-3.5" />Imprimir informe CE 178/2002
                        </Button>
                        <Button onClick={generateRecall} variant="outline" size="sm" className="gap-1.5 border-red-300 text-red-700 hover:bg-red-50" disabled={loading}>
                            <AlertTriangle className="h-3.5 w-3.5" />Generar alerta RECALL
                        </Button>
                    </div>

                    {/* Recall alert */}
                    {recall && showRecall && (
                        <div className="bg-red-50 border-2 border-red-400 rounded-xl p-4 space-y-3">
                            <div className="flex items-center justify-between">
                                <span className="font-bold text-red-800 flex items-center gap-2">
                                    <AlertTriangle className="h-5 w-5" />
                                    ALERTA RECALL — {recall.batchLot}
                                </span>
                                <Button size="sm" variant="ghost" className="h-6 text-[10px]"
                                    onClick={() => navigator.clipboard.writeText(recall.notificationText).then(() => toast.success('Copiado'))}>
                                    <Copy className="h-3 w-3 mr-1" />Copiar
                                </Button>
                            </div>
                            <div className="grid grid-cols-3 gap-2 text-xs">
                                {[
                                    ['Envíos afectados', recall.affectedShipments],
                                    ['Kg afectados', recall.affectedKg + ' kg'],
                                    ['Ubicaciones', recall.locations.length],
                                ].map(([l, v]) => (
                                    <div key={l as string} className="bg-white/60 rounded-lg p-2">
                                        <div className="text-slate-400">{l}</div>
                                        <div className="font-bold text-red-700">{v}</div>
                                    </div>
                                ))}
                            </div>
                            <div className="space-y-1">
                                {recall.mandatoryActions.map((a, i) => (
                                    <div key={i} className="text-xs text-red-700 flex items-start gap-1.5">
                                        <span className="shrink-0 mt-0.5">•</span>{a}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {result && !result.found && (
                <div className="text-center py-8 text-slate-400">
                    <Package className="h-10 w-10 mx-auto mb-3 opacity-40" />
                    <p className="text-sm">No se encontraron registros para este lote</p>
                </div>
            )}
        </div>
    );
}

// ─── Print HTML builder ───────────────────────────────────────────────────────

function buildPrintHTML(result: TraceabilityResult, recall: RecallAlert | null): string {
    const now = new Date().toLocaleString('es-ES');
    const statusColor = result.compliance.complete ? '#16a34a' : '#d97706';

    const rows = result.timeline.map(n => `
        <tr>
            <td>${new Date(n.timestamp).toLocaleString('es-ES')}</td>
            <td>${n.event_type}</td>
            <td>${n.stage}</td>
            <td>${n.label}</td>
            <td>${n.operator || '—'}</td>
            <td>${n.temperature_c !== undefined ? n.temperature_c + '°C' : '—'}</td>
            <td>${n.notes ? n.notes.slice(0, 100) + (n.notes.length > 100 ? '…' : '') : '—'}</td>
        </tr>`).join('');

    return `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8">
    <title>Informe Trazabilidad CE 178/2002</title>
    <style>
        body { font-family: Arial, sans-serif; font-size: 11px; color: #1e293b; margin: 20mm; }
        h1 { font-size: 16px; margin: 0; } h2 { font-size: 12px; margin-top: 16px; color: #334155; }
        .header { display:flex; justify-content:space-between; align-items:flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 8px; margin-bottom: 12px; }
        .badge { display:inline-block; padding: 2px 8px; border-radius: 4px; font-size: 10px; font-weight:bold; color:white; background: ${statusColor}; }
        table { width: 100%; border-collapse: collapse; margin-top: 8px; }
        th { background: #1e293b; color: white; padding: 5px 6px; text-align: left; font-size: 9px; }
        td { border-bottom: 1px solid #e2e8f0; padding: 4px 6px; vertical-align: top; font-size: 9px; }
        tr:nth-child(even) td { background: #f8fafc; }
        .kv { display: grid; grid-template-columns: 140px 1fr; gap: 2px 12px; }
        .kv .k { color: #64748b; }
        .kv .v { font-weight: bold; }
        .recall { background: #fef2f2; border: 2px solid #dc2626; padding: 10px; margin-top: 12px; border-radius: 4px; }
        .recall h2 { color: #dc2626; margin-top: 0; }
        @media print { body { margin: 10mm; } }
    </style></head><body>
    <div class="header">
        <div>
            <h1>Informe de Trazabilidad Alimentaria</h1>
            <p style="margin:4px 0 0; color:#64748b; font-size:10px;">
                ${result.compliance.regulation} · Generado: ${now}
            </p>
        </div>
        <div>
            <div class="badge">${result.compliance.complete ? '✓ TRAZABILIDAD COMPLETA' : '⚠ TRAZABILIDAD INCOMPLETA'}</div>
            <p style="text-align:right;margin:4px 0 0;font-size:9px;color:#94a3b8;">Negentropy AI</p>
        </div>
    </div>

    <h2>Identificación del Producto</h2>
    <div class="kv">
        <span class="k">Producto:</span><span class="v">${result.product_name || '—'}</span>
        <span class="k">GTIN:</span><span class="v">${result.query.gtin || '—'}</span>
        <span class="k">Lote / Batch:</span><span class="v">${result.query.batchLot || '—'}</span>
        <span class="k">SSCC (palé):</span><span class="v">${result.shipments[0]?.sscc ? result.shipments[0].sscc : '—'}</span>
        <span class="k">Envíos registrados:</span><span class="v">${result.shipments.length}</span>
        <span class="k">Kg totales:</span><span class="v">${result.shipments.reduce((s, x) => s + x.quantity_kg, 0)} kg</span>
    </div>

    <h2>Proveedores (Un paso atrás)</h2>
    <div class="kv">
        ${result.upstream.map(u => `<span class="k">Proveedor:</span><span class="v">${u.supplier_name} — ${u.location}</span>`).join('')}
    </div>

    <h2>Destinos (Un paso adelante)</h2>
    <div class="kv">
        ${result.downstream.map(d => `<span class="k">${d.event_type}:</span><span class="v">${d.location} — ${new Date(d.timestamp).toLocaleString('es-ES')}</span>`).join('')}
    </div>

    ${result.hasDonation ? `<h2>Donación</h2><div class="kv">
        <span class="k">Receptor:</span><span class="v">${result.donationEvent?.donation_recipient || '—'}</span>
        <span class="k">Ref. legal:</span><span class="v">Ley 1/2025 · Art. 5 · EPCIS disposition:donated</span></div>` : ''}

    <h2>Cadena de Custodia Completa</h2>
    <table>
        <tr><th>Fecha/Hora</th><th>Evento</th><th>Fase</th><th>Ubicación</th><th>Operador</th><th>Temp.</th><th>Notas</th></tr>
        ${rows}
    </table>

    <h2>Estado de Cumplimiento</h2>
    <div class="kv">
        <span class="k">Un paso atrás:</span><span class="v">${result.compliance.hasOneStepBack ? '✓ Verificado' : '✗ No verificado'}</span>
        <span class="k">Un paso adelante:</span><span class="v">${result.compliance.hasOneStepForward ? '✓ Verificado' : '✗ No verificado'}</span>
        ${result.compliance.missingData.length > 0 ? `<span class="k">Datos faltantes:</span><span class="v" style="color:#dc2626">${result.compliance.missingData.join(' · ')}</span>` : ''}
    </div>

    ${recall ? `<div class="recall">
        <h2>⚠ ALERTA RECALL — ${recall.batchLot}</h2>
        <div class="kv">
            <span class="k">Fecha alerta:</span><span class="v">${new Date(recall.alertDate).toLocaleString('es-ES')}</span>
            <span class="k">Kg afectados:</span><span class="v">${recall.affectedKg} kg</span>
            <span class="k">Ubicaciones:</span><span class="v">${recall.locations.join(' · ') || '—'}</span>
        </div>
        <p style="margin-top:8px; font-weight:bold;">Acciones obligatorias:</p>
        <ul style="margin:4px 0; padding-left:16px;">${recall.mandatoryActions.map(a => `<li>${a}</li>`).join('')}</ul>
        <p style="font-size:9px; color:#64748b; margin-top:8px;">Base legal: Reglamento (CE) 178/2002 — Art. 19</p>
    </div>` : ''}

    <p style="margin-top:20px; font-size:9px; color:#94a3b8; border-top:1px solid #e2e8f0; padding-top:6px;">
        Este informe ha sido generado automáticamente por Negentropy AI el ${now}.
        Los datos reflejan los registros de Firestore en tiempo real.
        CONFIDENCIAL — Uso exclusivo para auditorías alimentarias y autoridades competentes.
    </p>
    </body></html>`;
}
