/**
 * GS1Scanner — Escáner GS1 Modo Mixto
 *
 * Soporta TRES modos de entrada, todos compatibles:
 *  1. 📷 Cámara del móvil / webcam (GS1CameraScanner)
 *  2. 🔌 Lector USB/Bluetooth en modo HID (keyboard capture)
 *  3. ⌨️  Entrada manual (para teclear o pegar la cadena)
 *
 * Compatible con:
 *  - GS1-128 (Application Identifiers en texto o raw scanner)
 *  - GS1 Digital Link (URLs QR)
 *  - EAN-13 / GTIN-14
 *  - SSCC-18
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import {
    Scan, Barcode, CheckCircle2, AlertTriangle, XCircle,
    Thermometer, Package, Calendar, MapPin, Hash, Weight,
    ClipboardList, Zap, Building2, RefreshCw, Copy, Camera,
    Usb, Keyboard
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import {
    gs1Parser, gs1Utils, epcisBuilder, getGTINCountry, generateDemoGS1String,
    GS1ScanResult, GS1_CBV
} from '@/services/gs1Service';
import { GS1CameraScanner } from './GS1CameraScanner';

// ─── Props ────────────────────────────────────────────────────────────────────

interface GS1ScannerProps {
    onScanComplete?: (result: GS1ScanResult) => void;
    storeGLN?: string;
    autoCapture?: boolean;
}

// ─── AI display config ────────────────────────────────────────────────────────

const AI_DISPLAY: Record<string, { label: string; icon: any; color: string }> = {
    '00': { label: 'SSCC — Código de palé/caja', icon: Package, color: 'text-violet-700 bg-violet-50 border-violet-200' },
    '01': { label: 'GTIN — Código de producto', icon: Barcode, color: 'text-blue-700 bg-blue-50 border-blue-200' },
    '10': { label: 'Nº de Lote / Batch', icon: Hash, color: 'text-amber-700 bg-amber-50 border-amber-200' },
    '17': { label: 'Fecha de caducidad', icon: Calendar, color: 'text-red-700 bg-red-50 border-red-200' },
    '15': { label: 'Fecha pref. consumo', icon: Calendar, color: 'text-orange-700 bg-orange-50 border-orange-200' },
    '11': { label: 'Fecha de producción', icon: Calendar, color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
    '13': { label: 'Fecha de envasado', icon: Calendar, color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
    '21': { label: 'Nº de serie', icon: Hash, color: 'text-slate-700 bg-slate-50 border-slate-200' },
    '30': { label: 'Cantidad', icon: Package, color: 'text-slate-700 bg-slate-50 border-slate-200' },
    '37': { label: 'Cantidad artículos', icon: Package, color: 'text-slate-700 bg-slate-50 border-slate-200' },
    '3100': { label: 'Peso neto (kg)', icon: Weight, color: 'text-teal-700 bg-teal-50 border-teal-200' },
    '3101': { label: 'Peso neto (kg)', icon: Weight, color: 'text-teal-700 bg-teal-50 border-teal-200' },
    '3102': { label: 'Peso neto (kg)', icon: Weight, color: 'text-teal-700 bg-teal-50 border-teal-200' },
    '3103': { label: 'Peso neto (kg)', icon: Weight, color: 'text-teal-700 bg-teal-50 border-teal-200' },
    '400': { label: 'Nº Pedido de compra', icon: ClipboardList, color: 'text-indigo-700 bg-indigo-50 border-indigo-200' },
    '410': { label: 'GLN destino (Ship-to)', icon: MapPin, color: 'text-rose-700 bg-rose-50 border-rose-200' },
    '412': { label: 'GLN proveedor', icon: Building2, color: 'text-rose-700 bg-rose-50 border-rose-200' },
    '414': { label: 'GLN ubicación física', icon: MapPin, color: 'text-rose-700 bg-rose-50 border-rose-200' },
    '7007': { label: 'Fecha de cosecha / captura', icon: Calendar, color: 'text-lime-700 bg-lime-50 border-lime-200' },
};

type InputMode = 'camera' | 'usb' | 'manual';

// ─── Component ────────────────────────────────────────────────────────────────

export function GS1Scanner({ onScanComplete, storeGLN, autoCapture = true }: GS1ScannerProps) {
    const [inputMode, setInputMode] = useState<InputMode>('camera');
    const [inputValue, setInputValue] = useState('');
    const [scanResult, setScanResult] = useState<GS1ScanResult | null>(null);
    const [cameraOpen, setCameraOpen] = useState(false);
    const [history, setHistory] = useState<GS1ScanResult[]>([]);
    const [showEPCIS, setShowEPCIS] = useState(false);
    const bufferRef = useRef('');
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // ── USB/HID keyboard capture ────────────────────────────────────────────
    useEffect(() => {
        if (inputMode !== 'usb') return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Enter') {
                const val = bufferRef.current;
                bufferRef.current = '';
                if (timerRef.current) clearTimeout(timerRef.current);
                if (val.length > 5) handleParse(val);
                return;
            }
            // Ignore modifier keys
            if (e.key.length > 1) return;
            bufferRef.current += e.key;
            if (timerRef.current) clearTimeout(timerRef.current);
            timerRef.current = setTimeout(() => { bufferRef.current = ''; }, 120);
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [inputMode]);

    const handleParse = useCallback((input: string) => {
        const result = gs1Parser.parse(input.trim());
        setScanResult(result);
        setHistory(prev => [result, ...prev.slice(0, 9)]);
        onScanComplete?.(result);

        if (result.isValid) {
            toast.success('✓ GS1 leído', {
                description: [
                    result.gtinFormatted && `EAN: ${result.gtinFormatted}`,
                    result.batchLot && `Lote: ${result.batchLot}`,
                    result.netWeightKg !== undefined && `${result.netWeightKg} kg`,
                ].filter(Boolean).join(' · '),
            });
        } else {
            toast.warning('Código leído con advertencias', { description: result.errors.join(', ') });
        }
    }, [onScanComplete]);

    const handleCameraDecode = (text: string) => {
        setCameraOpen(false);
        handleParse(text);
    };

    const handleManualSubmit = () => {
        if (!inputValue.trim()) return;
        handleParse(inputValue);
        setInputValue('');
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text).then(() => toast.success('Copiado'));
    };

    const buildEPCISEvent = () => {
        if (!scanResult || !storeGLN) return null;
        return epcisBuilder.buildReceivingEvent({
            sscc: scanResult.sscc, gtin: scanResult.gtin, batchLot: scanResult.batchLot,
            atGln: storeGLN, fromGln: scanResult.purchasedFromGln,
            purchaseOrder: scanResult.purchaseOrderNumber, tenantId: 'current',
            disposition: GS1_CBV.DISPOSITIONS.IN_PROGRESS,
        });
    };

    // ── Render ────────────────────────────────────────────────────────────────

    return (
        <div className="space-y-5">

            {/* Camera overlay */}
            {cameraOpen && (
                <GS1CameraScanner
                    onDecode={handleCameraDecode}
                    onClose={() => setCameraOpen(false)}
                />
            )}

            {/* ── Mode selector ── */}
            <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-5 text-white space-y-4">

                {/* Mode tabs */}
                <div className="flex gap-1 bg-slate-700/50 rounded-xl p-1">
                    {([
                        { mode: 'camera' as InputMode, icon: Camera, label: 'Cámara' },
                        { mode: 'usb' as InputMode, icon: Usb, label: 'Lector USB' },
                        { mode: 'manual' as InputMode, icon: Keyboard, label: 'Manual' },
                    ] as const).map(({ mode, icon: Icon, label }) => (
                        <button
                            key={mode}
                            onClick={() => setInputMode(mode)}
                            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-medium transition-all ${inputMode === mode
                                ? 'bg-emerald-500 text-white shadow-lg'
                                : 'text-slate-400 hover:text-white'
                                }`}
                        >
                            <Icon className="h-4 w-4" />
                            {label}
                        </button>
                    ))}
                </div>

                {/* Camera mode */}
                {inputMode === 'camera' && (
                    <div className="text-center space-y-3">
                        <p className="text-slate-400 text-sm">
                            Usa la cámara del móvil o webcam para leer el código GS1-128 del palé
                        </p>
                        <Button
                            onClick={() => setCameraOpen(true)}
                            className="bg-emerald-500 hover:bg-emerald-400 text-white font-semibold gap-2 px-8 h-12 rounded-xl"
                        >
                            <Camera className="h-5 w-5" />
                            Abrir Cámara
                        </Button>
                        <p className="text-xs text-slate-500">
                            Requiere permiso de cámara · Compatible con iOS Safari y Android Chrome
                        </p>
                    </div>
                )}

                {/* USB mode */}
                {inputMode === 'usb' && (
                    <div className="text-center space-y-2">
                        <div className="flex items-center justify-center gap-2">
                            <div className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                            <span className="text-emerald-300 text-sm font-medium">Lector USB activo</span>
                        </div>
                        <p className="text-slate-400 text-sm">
                            Conecta el lector USB y apunta al código GS1-128 del palé.
                            El resultado aparecerá automáticamente.
                        </p>
                        <p className="text-[11px] text-slate-500">
                            Compatible: Honeywell Voyager · Zebra DS2208 · Datalogic Gryphon · Opticon
                        </p>
                    </div>
                )}

                {/* Manual mode input */}
                {inputMode === 'manual' && (
                    <div className="space-y-3">
                        <p className="text-slate-400 text-xs">
                            Pega o escribe la cadena GS1-128 (con o sin paréntesis)
                        </p>
                        <div className="flex gap-2">
                            <Input
                                value={inputValue}
                                onChange={e => setInputValue(e.target.value)}
                                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleManualSubmit(); } }}
                                placeholder="(01)08414141000012(10)LOT2026A(17)260229..."
                                className="bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-500 font-mono text-sm h-10 flex-1"
                            />
                            <Button
                                onClick={handleManualSubmit}
                                disabled={!inputValue.trim()}
                                className="bg-emerald-500 hover:bg-emerald-400 text-white font-semibold h-10"
                            >
                                Leer
                            </Button>
                        </div>
                        <Button
                            variant="ghost" size="sm"
                            onClick={() => {
                                const demo = generateDemoGS1String();
                                setInputValue(demo);
                            }}
                            className="text-xs text-emerald-400 hover:text-emerald-300 h-7"
                        >
                            <Zap className="h-3 w-3 mr-1" />
                            Cargar código de demostración
                        </Button>
                    </div>
                )}
            </div>

            {/* ── Last scan result ── */}
            {scanResult && (
                <div className={`rounded-xl border-2 overflow-hidden ${scanResult.isValid ? 'border-emerald-200 bg-emerald-50/30' : 'border-red-200 bg-red-50/30'}`}>

                    {/* Header */}
                    <div className={`px-5 py-3 flex items-center justify-between ${scanResult.isValid ? 'bg-emerald-100/60' : 'bg-red-100/60'}`}>
                        <div className="flex items-center gap-2 flex-wrap">
                            {scanResult.isValid
                                ? <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                                : <XCircle className="h-5 w-5 text-red-600" />}
                            <span className="font-semibold text-sm text-slate-800">
                                {scanResult.isValid ? 'Código GS1 válido' : 'Errores de validación'}
                            </span>
                            <Badge variant="outline" className="text-[10px] bg-white">{scanResult.format}</Badge>
                        </div>
                        <div className="flex gap-1">
                            <Button variant="ghost" size="sm" className="h-7 text-xs"
                                onClick={() => copyToClipboard(scanResult.rawInput)}>
                                <Copy className="h-3 w-3 mr-1" />Raw
                            </Button>
                            {storeGLN && (
                                <Button variant="ghost" size="sm" className="h-7 text-xs"
                                    onClick={() => setShowEPCIS(!showEPCIS)}>
                                    EPCIS
                                </Button>
                            )}
                        </div>
                    </div>

                    {/* Errors */}
                    {scanResult.errors.length > 0 && (
                        <div className="px-5 py-2 space-y-1">
                            {scanResult.errors.map((e, i) => (
                                <div key={i} className="flex items-center gap-1.5 text-xs text-red-600">
                                    <XCircle className="h-3 w-3" />{e}
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="px-5 pt-3 pb-4 space-y-3">
                        {/* GTIN + SSCC cards */}
                        {(scanResult.gtin || scanResult.sscc) && (
                            <div className="grid grid-cols-2 gap-3">
                                {scanResult.gtin && (
                                    <div className="bg-white rounded-lg p-3 border border-slate-200">
                                        <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Producto (GTIN-14)</div>
                                        <div className="font-mono font-bold text-slate-900 text-sm">{scanResult.gtin}</div>
                                        {scanResult.gtinFormatted && scanResult.gtinFormatted !== scanResult.gtin && (
                                            <div className="text-xs text-slate-400">EAN-13: {scanResult.gtinFormatted}</div>
                                        )}
                                        <div className="text-xs text-slate-400 mt-1">{getGTINCountry(scanResult.gtin)}</div>
                                        <div className={`text-[10px] mt-1 font-medium ${scanResult.checkDigitValid ? 'text-emerald-600' : 'text-red-600'}`}>
                                            {scanResult.checkDigitValid ? '✓ Check digit OK' : '✗ Check digit ERROR'}
                                        </div>
                                    </div>
                                )}
                                {scanResult.sscc && (
                                    <div className="bg-white rounded-lg p-3 border border-slate-200">
                                        <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Código de Palé (SSCC)</div>
                                        <div className="font-mono font-bold text-slate-900 text-xs leading-relaxed">
                                            {gs1Utils.formatSSCC(scanResult.sscc)}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* All AIs */}
                        <div className="space-y-1.5">
                            {scanResult.parsedAIs.map((item, i) => {
                                const cfg = AI_DISPLAY[item.ai] || {
                                    label: item.definition.description, icon: Package,
                                    color: 'text-slate-700 bg-white border-slate-200',
                                };
                                const Icon = cfg.icon;
                                return (
                                    <div key={i} className={`flex items-start gap-3 p-2.5 rounded-lg border text-sm ${cfg.color}`}>
                                        <div className="flex items-center gap-1.5 min-w-0 flex-1">
                                            <Icon className="h-3.5 w-3.5 shrink-0" />
                                            <span className="text-[10px] font-bold font-mono opacity-70">({item.ai})</span>
                                            <span className="font-medium text-xs truncate">{cfg.label}</span>
                                        </div>
                                        <span className="font-mono text-xs font-bold shrink-0">{item.displayValue}</span>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Traceability summary */}
                        {scanResult.isValid && (scanResult.batchLot || scanResult.expirationDate || scanResult.netWeightKg !== undefined) && (
                            <div className="bg-white rounded-lg border border-emerald-200 p-4">
                                <div className="text-[10px] font-semibold text-emerald-700 uppercase tracking-wider mb-3">
                                    📋 Datos de Trazabilidad
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                                    {scanResult.batchLot && (
                                        <div><div className="text-slate-400 mb-0.5">Lote</div><div className="font-bold font-mono text-slate-800">{scanResult.batchLot}</div></div>
                                    )}
                                    {scanResult.expirationDate && (
                                        <div>
                                            <div className="text-slate-400 mb-0.5">Caducidad</div>
                                            <div className={`font-bold ${scanResult.expirationDate < new Date() ? 'text-red-600' : 'text-slate-800'}`}>
                                                {scanResult.expirationDate.toLocaleDateString('es-ES')}
                                                {scanResult.expirationDate < new Date() && ' ⚠ CADUCADO'}
                                            </div>
                                        </div>
                                    )}
                                    {scanResult.netWeightKg !== undefined && (
                                        <div><div className="text-slate-400 mb-0.5">Peso</div><div className="font-bold text-slate-800">{scanResult.netWeightKg.toFixed(3)} kg</div></div>
                                    )}
                                    {scanResult.quantity !== undefined && (
                                        <div><div className="text-slate-400 mb-0.5">Unidades</div><div className="font-bold text-slate-800">{scanResult.quantity}</div></div>
                                    )}
                                    {scanResult.purchaseOrderNumber && (
                                        <div><div className="text-slate-400 mb-0.5">Nº Pedido</div><div className="font-bold font-mono text-slate-800">{scanResult.purchaseOrderNumber}</div></div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* EPCIS JSON-LD */}
                        {showEPCIS && storeGLN && (
                            <div className="bg-slate-900 rounded-lg p-4">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">EPCIS 2.0 JSON-LD</span>
                                    <Button variant="ghost" size="sm" className="h-6 text-[10px] text-slate-400 hover:text-white"
                                        onClick={() => { const ev = buildEPCISEvent(); if (ev) copyToClipboard(epcisBuilder.toJSONLD(ev)); }}>
                                        <Copy className="h-3 w-3 mr-1" />Copiar
                                    </Button>
                                </div>
                                <pre className="text-[10px] text-emerald-400 overflow-auto max-h-48 font-mono leading-relaxed">
                                    {(() => { const ev = buildEPCISEvent(); return ev ? epcisBuilder.toJSONLD(ev) : ''; })()}
                                </pre>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Scan history */}
            {history.length > 1 && (
                <div>
                    <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Lecturas recientes</div>
                    <div className="space-y-1">
                        {history.slice(1, 5).map((h, i) => (
                            <button key={i} onClick={() => setScanResult(h)}
                                className="w-full text-left flex items-center gap-3 px-3 py-2 rounded-lg text-xs border border-slate-200 bg-white/60 hover:bg-slate-50 transition-colors">
                                <div className={`h-2 w-2 rounded-full shrink-0 ${h.isValid ? 'bg-emerald-400' : 'bg-red-400'}`} />
                                <span className="font-mono text-slate-600 truncate flex-1">{h.rawInput.slice(0, 60)}</span>
                                <span className="text-slate-400 shrink-0">{h.format}</span>
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
