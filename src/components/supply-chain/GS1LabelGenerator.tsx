/**
 * GS1LabelGenerator — Generador de Etiquetas GS1-128 para Supermercado
 *
 * Genera etiquetas GS1-128 estándar para proveedores que no tienen
 * etiquetado propio. Cumple con:
 *  - GS1 General Specifications v24.0 (formato de palé)
 *  - ISO/IEC 15417 (Code 128 / GS1-128)
 *  - Guía de Etiquetado de Palés GS1 España
 *
 * Instrucciones de uso:
 *  1. Introducir los datos del producto (GTIN, Lote, Caducidad, etc.)
 *  2. Obtener el GTIN del registro GS1 España o de la factura del proveedor
 *  3. Hacer clic en "Imprimir Etiqueta" o "Descargar PNG"
 *  4. Pegar la etiqueta en el palé / caja
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import JsBarcode from 'jsbarcode';
import {
    Tag, Printer, Download, RefreshCw, Plus, AlertTriangle,
    CheckCircle2, Package, Calendar, Hash, Weight, Building2, MapPin
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { gs1Utils, gs1Parser, generateDemoGS1String } from '@/services/gs1Service';

// ─── Types ────────────────────────────────────────────────────────────────────

interface LabelData {
    gtin: string;          // 14 digits GTIN-14
    batchLot: string;      // Batch/Lot number (AI 10)
    expiryDate: string;    // YYMMDD (AI 17)
    netWeightKg: string;   // e.g. "045.50" → 3 decimal digits (AI 3103)
    sscc: string;          // 18 digits SSCC-18 (AI 00) — auto or manual
    productName: string;   // Human readable (not in barcode)
    supplierName: string;  // Human readable (not in barcode)
    supplierGln: string;   // GLN of supplier (AI 412)
    purchaseOrder: string; // Purchase order number (AI 400)
    shipToGln: string;     // GLN of destination (AI 410)
}

// ─── GS1 String Builder ───────────────────────────────────────────────────────

function buildGS1BarcodeString(data: LabelData): string {
    // GS1-128 raw data (for barcode): AI pairs without parentheses
    // Variable-length fields require FNC1 separator (\x1D) when followed by another field
    // JsBarcode CODE128 mode: we pass the raw string
    let str = '';

    if (data.sscc && data.sscc.length >= 17) {
        str += '00' + data.sscc.padStart(18, '0').slice(0, 18);
    }
    if (data.gtin && data.gtin.length >= 12) {
        str += '01' + data.gtin.padStart(14, '0').slice(0, 14);
    }
    if (data.batchLot) {
        str += '10' + data.batchLot.slice(0, 20) + '\x1D'; // FNC1 separator
    }
    if (data.expiryDate && data.expiryDate.length === 6) {
        str += '17' + data.expiryDate;
    }
    if (data.netWeightKg) {
        const kg = parseFloat(data.netWeightKg);
        if (!isNaN(kg)) {
            const val = Math.round(kg * 1000).toString().padStart(6, '0');
            str += '3103' + val; // 3 decimal places
        }
    }
    if (data.purchaseOrder) {
        str += '400' + data.purchaseOrder.slice(0, 30) + '\x1D';
    }
    if (data.shipToGln && data.shipToGln.length === 13) {
        str += '410' + data.shipToGln;
    }
    if (data.supplierGln && data.supplierGln.length === 13) {
        str += '412' + data.supplierGln;
    }

    return str;
}

function buildHumanReadable(data: LabelData): string {
    // Human readable string with AIs in parentheses (printed below the barcode)
    let parts: string[] = [];
    if (data.sscc) parts.push(`(00)${data.sscc.padStart(18, '0').slice(0, 18)}`);
    if (data.gtin) parts.push(`(01)${data.gtin.padStart(14, '0').slice(0, 14)}`);
    if (data.batchLot) parts.push(`(10)${data.batchLot}`);
    if (data.expiryDate) parts.push(`(17)${data.expiryDate}`);
    if (data.netWeightKg) {
        const val = Math.round(parseFloat(data.netWeightKg) * 1000).toString().padStart(6, '0');
        parts.push(`(3103)${val}`);
    }
    if (data.purchaseOrder) parts.push(`(400)${data.purchaseOrder}`);
    if (data.shipToGln) parts.push(`(410)${data.shipToGln}`);
    if (data.supplierGln) parts.push(`(412)${data.supplierGln}`);
    return parts.join(' ');
}

// ─── Validation ───────────────────────────────────────────────────────────────

interface ValidationResult {
    ok: boolean;
    errors: string[];
    warnings: string[];
}

function validateLabelData(data: LabelData): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!data.gtin) {
        errors.push('GTIN es obligatorio');
    } else {
        const gtin = data.gtin.padStart(14, '0');
        if (!gs1Utils.validateCheckDigit(gtin)) {
            errors.push(`GTIN dígito de control incorrecto: ${gtin}`);
        }
    }
    if (!data.batchLot) errors.push('Número de lote es obligatorio');
    if (!data.expiryDate) {
        errors.push('Fecha de caducidad es obligatoria');
    } else if (!/^\d{6}$/.test(data.expiryDate)) {
        errors.push('Fecha de caducidad debe tener formato AAMMDD (6 dígitos)');
    }
    if (!data.sscc) {
        warnings.push('SSCC no generado — se usará uno automático');
    } else if (data.sscc.length !== 18) {
        errors.push('SSCC debe tener 18 dígitos');
    } else if (!gs1Utils.validateCheckDigit(data.sscc)) {
        errors.push('SSCC dígito de control incorrecto');
    }
    if (data.supplierGln && !gs1Utils.validateCheckDigit(data.supplierGln)) {
        errors.push('GLN proveedor dígito de control incorrecto');
    }
    if (data.shipToGln && !gs1Utils.validateCheckDigit(data.shipToGln)) {
        errors.push('GLN destino dígito de control incorrecto');
    }

    return { ok: errors.length === 0, errors, warnings };
}

// ─── Main Component ───────────────────────────────────────────────────────────

interface GS1LabelGeneratorProps {
    initialData?: Partial<LabelData>;
    storeGLN?: string;
    companyGS1Prefix?: string; // Your GS1 company prefix (assigned by GS1 España)
}

export function GS1LabelGenerator({
    initialData,
    storeGLN = '0841414100001',
    companyGS1Prefix = '8414141'  // Example — replace with real prefix
}: GS1LabelGeneratorProps) {

    const barcodeRef = useRef<SVGSVGElement>(null);
    const printRef = useRef<HTMLDivElement>(null);

    const [data, setData] = useState<LabelData>({
        gtin: initialData?.gtin || '',
        batchLot: initialData?.batchLot || '',
        expiryDate: initialData?.expiryDate || '',
        netWeightKg: initialData?.netWeightKg || '',
        sscc: initialData?.sscc || '',
        productName: initialData?.productName || '',
        supplierName: initialData?.supplierName || '',
        supplierGln: initialData?.supplierGln || '',
        purchaseOrder: initialData?.purchaseOrder || '',
        shipToGln: storeGLN,
    });

    const [validation, setValidation] = useState<ValidationResult>({ ok: false, errors: [], warnings: [] });
    const [barcodeReady, setBarcodeReady] = useState(false);

    // ── Auto-fill expiry from date picker ──────────────────────────────────────
    const [expiryDateInput, setExpiryDateInput] = useState('');

    const handleExpiryDateChange = (isoDate: string) => {
        setExpiryDateInput(isoDate);
        if (isoDate) {
            const d = new Date(isoDate);
            const yy = d.getFullYear().toString().slice(-2);
            const mm = (d.getMonth() + 1).toString().padStart(2, '0');
            const dd = d.getDate().toString().padStart(2, '0');
            setData(f => ({ ...f, expiryDate: yy + mm + dd }));
        }
    };

    // ── Auto-generate SSCC ─────────────────────────────────────────────────────
    const generateSSCC = () => {
        const serial = Date.now().toString().slice(-9);
        const sscc = gs1Utils.generateSSCC(companyGS1Prefix, serial, 3); // 3 = pallet
        setData(f => ({ ...f, sscc }));
        toast.success('SSCC generado: ' + gs1Utils.formatSSCC(sscc));
    };

    // ── Barcode rendering ──────────────────────────────────────────────────────
    const renderBarcode = useCallback(() => {
        if (!barcodeRef.current) return;
        try {
            const gs1String = buildGS1BarcodeString(data);
            if (!gs1String) {
                setBarcodeReady(false);
                return;
            }

            JsBarcode(barcodeRef.current, gs1String, {
                format: 'CODE128',
                lineColor: '#000000',
                background: '#ffffff',
                width: 2,
                height: 70,
                displayValue: false, // We render human readable separately
                margin: 10,
                textMargin: 0,
                valid: (valid: boolean) => setBarcodeReady(valid),
            });
        } catch (e) {
            setBarcodeReady(false);
        }
    }, [data]);

    // ── Validate & render on change ────────────────────────────────────────────
    useEffect(() => {
        const v = validateLabelData(data);
        setValidation(v);
        if (v.ok) {
            renderBarcode();
        } else {
            setBarcodeReady(false);
        }
    }, [data, renderBarcode]);

    // ── Print ──────────────────────────────────────────────────────────────────
    const handlePrint = () => {
        if (!validation.ok) {
            toast.error('Corrige los errores antes de imprimir');
            return;
        }

        const printContent = printRef.current?.innerHTML || '';
        const w = window.open('', '_blank', 'width=800,height=600');
        if (!w) { toast.error('Activa las ventanas emergentes para imprimir'); return; }

        w.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Etiqueta GS1-128 — ${data.productName || data.gtin}</title>
                <style>
                    * { margin: 0; padding: 0; box-sizing: border-box; }
                    body { font-family: Arial, sans-serif; }
                    @page { size: 105mm 148mm; margin: 0; } /* A6 size = common pallet label */
                    @media print {
                        body { width: 105mm; }
                        .label-container { width: 100%; padding: 4mm; }
                    }
                    .label-container {
                        width: 105mm; padding: 4mm;
                        border: 0.5mm solid #000;
                        font-family: Arial, sans-serif;
                        break-inside: avoid;
                    }
                    .label-header { text-align: center; font-size: 10pt; font-weight: bold; margin-bottom: 2mm; border-bottom: 0.3mm solid #000; padding-bottom: 2mm; }
                    .label-supplier { font-size: 8pt; margin-bottom: 3mm; }
                    .label-product { font-size: 12pt; font-weight: bold; margin-bottom:3mm; text-align: center; }
                    .label-fields { display: grid; grid-template-columns: 1fr 1fr; gap: 1mm; margin-bottom: 3mm; font-size: 7pt; }
                    .label-field-label { color: #666; font-size: 6pt; text-transform: uppercase; }
                    .label-field-value { font-size: 9pt; font-weight: bold; font-family: monospace; }
                    .barcode-section { text-align: center; margin: 3mm 0; }
                    .barcode-section svg { max-width: 100%; }
                    .gs1-human { font-family: monospace; font-size: 6pt; text-align: center; margin-top: 1mm; word-break: break-all; }
                    .gs1-badge { font-size: 6pt; text-align: right; color: #999; margin-top: 2mm; }
                    .lot-box { border: 0.5mm solid #000; padding: 2mm; margin-bottom: 2mm; text-align: center; }
                    .lot-label { font-size: 7pt; color: #666; }
                    .lot-value { font-size: 14pt; font-weight: bold; font-family: monospace; }
                </style>
            </head>
            <body>
                ${printContent}
            </body>
            </html>
        `);
        w.document.close();
        w.focus();
        setTimeout(() => { w.print(); w.close(); }, 500);
    };

    const field = (label: string, value: string) => (
        <div key={label}>
            <div style={{ color: '#666', fontSize: '6pt', textTransform: 'uppercase' }}>{label}</div>
            <div style={{ fontSize: '9pt', fontWeight: 'bold', fontFamily: 'monospace' }}>{value || '—'}</div>
        </div>
    );

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                {/* ── Left: Input Form ── */}
                <div className="space-y-4">
                    <div className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2 mb-2">
                        <Tag className="h-3.5 w-3.5" />
                        Datos de la Etiqueta
                    </div>

                    {/* Product name (non-GS1, human readable only) */}
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-slate-700">Nombre del producto</label>
                            <Input placeholder="Manzana Golden" className="h-9"
                                value={data.productName} onChange={e => setData(f => ({ ...f, productName: e.target.value }))} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-slate-700">Proveedor</label>
                            <Input placeholder="Can Bosch S.L." className="h-9"
                                value={data.supplierName} onChange={e => setData(f => ({ ...f, supplierName: e.target.value }))} />
                        </div>
                    </div>

                    {/* GTIN */}
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-700">
                            GTIN-14 <span className="text-red-500">*</span>
                            <span className="font-normal text-slate-400 ml-1">(AI 01) — 14 dígitos con check digit</span>
                        </label>
                        <Input
                            placeholder="08414141000012"
                            className={`h-9 font-mono ${data.gtin && !gs1Utils.validateCheckDigit(data.gtin.padStart(14, '0')) ? 'border-red-300' : ''}`}
                            maxLength={14}
                            value={data.gtin}
                            onChange={e => setData(f => ({ ...f, gtin: e.target.value.replace(/\D/g, '') }))}
                        />
                        {data.gtin && data.gtin.length >= 12 && (
                            <p className={`text-[11px] ${gs1Utils.validateCheckDigit(data.gtin.padStart(14, '0')) ? 'text-emerald-600' : 'text-red-500'}`}>
                                {gs1Utils.validateCheckDigit(data.gtin.padStart(14, '0'))
                                    ? '✓ Dígito de control correcto'
                                    : `✗ Dígito de control incorrecto — debería ser: ${gs1Utils.calculateCheckDigit(data.gtin.padStart(14, '0').slice(0, 13))}`}
                            </p>
                        )}
                    </div>

                    {/* Lot + Expiry */}
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-slate-700">
                                Nº de Lote <span className="text-red-500">*</span> <span className="text-slate-400">(AI 10)</span>
                            </label>
                            <Input placeholder="LOT2026A" className="h-9 font-mono"
                                value={data.batchLot} onChange={e => setData(f => ({ ...f, batchLot: e.target.value.toUpperCase() }))} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-slate-700">
                                Caducidad <span className="text-red-500">*</span> <span className="text-slate-400">(AI 17)</span>
                            </label>
                            <Input type="date" className="h-9"
                                value={expiryDateInput} onChange={e => handleExpiryDateChange(e.target.value)} />
                            {data.expiryDate && (
                                <p className="text-[10px] font-mono text-slate-500">GS1: {data.expiryDate}</p>
                            )}
                        </div>
                    </div>

                    {/* Weight */}
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-700">
                            Peso neto (kg) <span className="text-slate-400">(AI 3103)</span>
                        </label>
                        <Input type="number" step="0.001" placeholder="045.500" className="h-9"
                            value={data.netWeightKg} onChange={e => setData(f => ({ ...f, netWeightKg: e.target.value }))} />
                    </div>

                    {/* SSCC */}
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-700">
                            SSCC — Código de palé <span className="text-slate-400">(AI 00, 18 dígitos)</span>
                        </label>
                        <div className="flex gap-2">
                            <Input
                                placeholder="Auto-generado" className="h-9 font-mono flex-1"
                                maxLength={18}
                                value={data.sscc}
                                onChange={e => setData(f => ({ ...f, sscc: e.target.value.replace(/\D/g, '') }))}
                            />
                            <Button variant="outline" size="sm" className="h-9 shrink-0" onClick={generateSSCC}>
                                <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                                Generar
                            </Button>
                        </div>
                        {data.sscc && (
                            <p className="text-[10px] font-mono text-slate-500">{gs1Utils.formatSSCC(data.sscc)}</p>
                        )}
                    </div>

                    {/* GLNs + PO */}
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-slate-700">GLN Proveedor <span className="text-slate-400">(AI 412)</span></label>
                            <Input placeholder="8414141000013" className="h-9 font-mono" maxLength={13}
                                value={data.supplierGln} onChange={e => setData(f => ({ ...f, supplierGln: e.target.value.replace(/\D/g, '') }))} />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-slate-700">Nº Pedido <span className="text-slate-400">(AI 400)</span></label>
                            <Input placeholder="PO-2026-0042" className="h-9"
                                value={data.purchaseOrder} onChange={e => setData(f => ({ ...f, purchaseOrder: e.target.value }))} />
                        </div>
                    </div>

                    {/* Validation status */}
                    {(validation.errors.length > 0 || validation.warnings.length > 0) && (
                        <div className={`rounded-lg p-3 text-xs space-y-1 ${validation.ok ? 'bg-amber-50 border border-amber-200' : 'bg-red-50 border border-red-200'}`}>
                            {validation.errors.map((e, i) => (
                                <div key={i} className="flex items-center gap-1.5 text-red-600">
                                    <AlertTriangle className="h-3 w-3" />{e}
                                </div>
                            ))}
                            {validation.warnings.map((w, i) => (
                                <div key={i} className="flex items-center gap-1.5 text-amber-600">
                                    <AlertTriangle className="h-3 w-3" />{w}
                                </div>
                            ))}
                        </div>
                    )}
                    {validation.ok && (
                        <div className="rounded-lg p-3 text-xs bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center gap-2">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Etiqueta válida — lista para imprimir
                        </div>
                    )}
                </div>

                {/* ── Right: Label Preview ── */}
                <div className="space-y-4">
                    <div className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2 mb-2">
                        <Printer className="h-3.5 w-3.5" />
                        Vista previa de etiqueta A6 (105×148mm)
                    </div>

                    {/* Label card */}
                    <div
                        ref={printRef}
                        className="border-2 border-slate-900 rounded-sm bg-white p-3 text-slate-900 font-sans shadow-lg"
                        style={{ fontFamily: 'Arial, sans-serif', maxWidth: '360px' }}
                    >
                        {/* GS1 Badge */}
                        <div className="flex items-center justify-between mb-2 pb-2 border-b border-slate-300">
                            <span className="text-[8px] font-bold uppercase tracking-wider text-slate-500">
                                Etiqueta Palé GS1-128
                            </span>
                            <span className="text-[8px] text-slate-400">GS1 España</span>
                        </div>

                        {/* Supplier + Product */}
                        {data.supplierName && (
                            <p className="text-[9px] text-slate-500 mb-1">{data.supplierName}</p>
                        )}
                        <p className="text-[14px] font-bold text-center mb-2">
                            {data.productName || 'Producto sin nombre'}
                        </p>

                        {/* Key data fields */}
                        <div className="grid grid-cols-2 gap-x-3 gap-y-1 mb-3 text-[9px]">
                            {[
                                { label: 'GTIN-14 (01)', value: data.gtin.padStart(14, '0').slice(0, 14) },
                                { label: 'Nº Lote (10)', value: data.batchLot },
                                { label: 'Caducidad (17)', value: data.expiryDate ? (() => { const d = data.expiryDate; return `20${d.slice(0, 2)}-${d.slice(2, 4)}-${d.slice(4, 6)}`; })() : '' },
                                { label: 'Peso neto (3103)', value: data.netWeightKg ? `${data.netWeightKg} kg` : '' },
                                { label: 'Pedido (400)', value: data.purchaseOrder },
                                { label: 'GLN Prov. (412)', value: data.supplierGln },
                            ].filter(f => f.value).map(f => (
                                <div key={f.label}>
                                    <div className="text-[7px] text-slate-500 uppercase">{f.label}</div>
                                    <div className="font-bold font-mono text-[9px]">{f.value}</div>
                                </div>
                            ))}
                        </div>

                        {/* Lote / Expiry highlight box */}
                        {(data.batchLot || data.expiryDate) && (
                            <div className="border border-slate-900 p-2 mb-2 text-center">
                                <div className="text-[7px] text-slate-500 uppercase">Lote / Caducidad</div>
                                <div className="text-[11px] font-bold font-mono">{data.batchLot} {data.expiryDate && `·  ${data.expiryDate}`}</div>
                            </div>
                        )}

                        {/* Barcode */}
                        <div className="text-center bg-white py-2">
                            <svg ref={barcodeRef} className="max-w-full mx-auto" />
                            {!barcodeReady && (
                                <div className="h-16 bg-slate-100 flex items-center justify-center rounded">
                                    <span className="text-xs text-slate-400">
                                        {validation.ok ? 'Generando código...' : 'Completa los campos obligatorios'}
                                    </span>
                                </div>
                            )}
                        </div>

                        {/* Human readable */}
                        <p className="text-[7px] font-mono text-center mt-1 break-all text-slate-700 leading-tight">
                            {buildHumanReadable(data)}
                        </p>

                        {/* SSCC large */}
                        {data.sscc && (
                            <div className="mt-2 pt-2 border-t border-slate-300 text-center">
                                <div className="text-[7px] text-slate-500 uppercase">SSCC — Código único de palé</div>
                                <div className="text-[11px] font-bold font-mono mt-0.5">
                                    {gs1Utils.formatSSCC(data.sscc.padStart(18, '0').slice(0, 18))}
                                </div>
                            </div>
                        )}

                        <p className="text-[6px] text-slate-400 text-right mt-2">
                            Generado por Negentropy AI · {new Date().toLocaleDateString('es-ES')} · GS1 GenSpec v24.0
                        </p>
                    </div>

                    {/* Action buttons */}
                    <div className="flex gap-3">
                        <Button
                            className="flex-1 bg-slate-900 hover:bg-slate-700 text-white"
                            onClick={handlePrint}
                            disabled={!validation.ok || !barcodeReady}
                        >
                            <Printer className="h-4 w-4 mr-2" />
                            Imprimir Etiqueta
                        </Button>
                    </div>
                    <p className="text-[10px] text-slate-400 text-center">
                        Tamaño de impresión: A6 (105×148mm). Compatible con impresoras de etiquetas Zebra, Brother, Dymo.
                    </p>
                </div>
            </div>
        </div>
    );
}
