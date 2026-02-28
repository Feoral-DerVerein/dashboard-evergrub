/**
 * GS1CameraScanner — Escáner de Cámara para Código GS1-128
 *
 * Usa @zxing/browser para decodificar desde la cámara del dispositivo.
 * Prioriza la cámara trasera (rear) en móvil.
 * Funciona en iOS Safari 14+, Android Chrome, y desktop con webcam.
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { BrowserMultiFormatReader, BrowserCodeReader } from '@zxing/browser';
import { Camera, X, FlipHorizontal, Flashlight, ZoomIn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface GS1CameraScannerProps {
    onDecode: (text: string) => void;
    onClose: () => void;
}

export function GS1CameraScanner({ onDecode, onClose }: GS1CameraScannerProps) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const readerRef = useRef<BrowserMultiFormatReader | null>(null);
    const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
    const [activeCameraIndex, setActiveCameraIndex] = useState(0);
    const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
    const [errorMsg, setErrorMsg] = useState('');
    const [lastResult, setLastResult] = useState('');
    const [flashDetected, setFlashDetected] = useState(false);

    const startReader = useCallback(async (reader: BrowserMultiFormatReader, deviceId?: string) => {
        try {
            await reader.decodeFromVideoDevice(
                deviceId ?? undefined,
                videoRef.current!,
                (result) => {
                    if (result) {
                        const text = result.getText();
                        if (text && text !== lastResult) {
                            setLastResult(text);
                            // Visual flash on scan
                            setFlashDetected(true);
                            setTimeout(() => setFlashDetected(false), 300);
                            onDecode(text);
                        }
                    }
                }
            );
            setStatus('ready');
        } catch (e: any) {
            setStatus('error');
            setErrorMsg(
                e?.name === 'NotAllowedError'
                    ? 'Permiso de cámara denegado. Permite el acceso en la configuración del navegador.'
                    : e?.name === 'NotFoundError'
                        ? 'No se encontró ninguna cámara en este dispositivo.'
                        : `Error: ${e?.message || 'No se puede acceder a la cámara'}`
            );
        }
    }, [lastResult, onDecode]);

    useEffect(() => {
        const reader = new BrowserMultiFormatReader();
        readerRef.current = reader;

        const init = async () => {
            try {
                // List cameras
                const devices = await BrowserCodeReader.listVideoInputDevices();
                setCameras(devices);

                // Prefer rear camera (environment) on mobile
                const rearIdx = devices.findLastIndex(d =>
                    d.label.toLowerCase().includes('back') ||
                    d.label.toLowerCase().includes('rear') ||
                    d.label.toLowerCase().includes('environment') ||
                    d.label.toLowerCase().includes('trasera') ||
                    d.label.toLowerCase().includes('posterior')
                );
                const idx = rearIdx >= 0 ? rearIdx : (devices.length - 1 >= 0 ? devices.length - 1 : -1);
                setActiveCameraIndex(Math.max(idx, 0));

                const deviceId = devices[Math.max(idx, 0)]?.deviceId;
                await startReader(reader, deviceId);
            } catch (e: any) {
                // Fallback: no specific device
                await startReader(reader, undefined);
            }
        };

        init();

        return () => {
            try { reader.reset(); } catch (_) { }
        };
    }, []);

    const switchCamera = async () => {
        if (cameras.length < 2) return;
        try {
            readerRef.current?.reset();
            const nextIdx = (activeCameraIndex + 1) % cameras.length;
            setActiveCameraIndex(nextIdx);
            setStatus('loading');
            const reader = new BrowserMultiFormatReader();
            readerRef.current = reader;
            await startReader(reader, cameras[nextIdx]?.deviceId);
        } catch (e) { /* silent */ }
    };

    return (
        <div className="fixed inset-0 bg-black z-[100] flex flex-col">

            {/* ── Flash overlay on scan ── */}
            {flashDetected && (
                <div className="absolute inset-0 bg-emerald-400/30 z-20 pointer-events-none" />
            )}

            {/* ── Top bar ── */}
            <div className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between px-4 pt-safe py-3"
                style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0.7), transparent)' }}>
                <div className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-white text-sm font-semibold">Escáner GS1-128</span>
                    {status === 'ready' && (
                        <Badge variant="outline" className="bg-emerald-900/60 text-emerald-300 border-emerald-700 text-[10px]">
                            EN VIVO
                        </Badge>
                    )}
                </div>
                <Button
                    variant="ghost" size="icon"
                    onClick={onClose}
                    className="text-white h-9 w-9 hover:bg-white/20 rounded-full"
                >
                    <X className="h-5 w-5" />
                </Button>
            </div>

            {/* ── Video ── */}
            <video
                ref={videoRef}
                className="w-full h-full object-cover"
                playsInline
                muted
                autoPlay
            />

            {/* ── Viewfinder overlay ── */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                {/* Darken areas outside viewfinder */}
                <div className="absolute inset-0" style={{
                    background: 'radial-gradient(ellipse 300px 160px at 50% 48%, transparent, rgba(0,0,0,0.55) 70%)'
                }} />

                {/* Viewfinder box */}
                <div className={`relative w-72 h-44 transition-all duration-300 ${flashDetected ? 'scale-105' : ''}`}>
                    {/* Corners */}
                    {['tl', 'tr', 'bl', 'br'].map(corner => (
                        <div key={corner} className={`absolute w-7 h-7 border-emerald-400 ${corner === 'tl' ? 'top-0 left-0 border-t-[3px] border-l-[3px] rounded-tl-lg' :
                            corner === 'tr' ? 'top-0 right-0 border-t-[3px] border-r-[3px] rounded-tr-lg' :
                                corner === 'bl' ? 'bottom-0 left-0 border-b-[3px] border-l-[3px] rounded-bl-lg' :
                                    'bottom-0 right-0 border-b-[3px] border-r-[3px] rounded-br-lg'
                            }`} />
                    ))}

                    {/* Scanning laser line */}
                    <div
                        className="absolute left-3 right-3 h-[2px] bg-gradient-to-r from-transparent via-emerald-400 to-transparent"
                        style={{ animation: 'scan 2s linear infinite', top: '50%' }}
                    />
                </div>

                {/* Instructions */}
                <p className="absolute text-white/80 text-xs text-center px-6"
                    style={{ bottom: 'calc(50% - 130px)' }}>
                    Centra el código GS1-128 dentro del recuadro
                </p>

                {/* Last scan result */}
                {lastResult && (
                    <div className="absolute bottom-28 left-4 right-4 bg-emerald-900/80 backdrop-blur-sm text-emerald-200 text-xs p-3 rounded-xl border border-emerald-700">
                        <div className="font-bold text-emerald-300 mb-0.5">✓ Código detectado</div>
                        <div className="font-mono truncate opacity-80">{lastResult.slice(0, 60)}...</div>
                    </div>
                )}
            </div>

            {/* ── Bottom controls ── */}
            <div className="absolute bottom-0 left-0 right-0 z-10 px-6 pb-safe pb-8"
                style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.7), transparent)' }}>
                <div className="flex items-center justify-center gap-6">
                    {cameras.length > 1 && (
                        <Button
                            variant="ghost" size="icon"
                            onClick={switchCamera}
                            className="text-white h-12 w-12 hover:bg-white/20 rounded-full border border-white/30"
                        >
                            <FlipHorizontal className="h-5 w-5" />
                        </Button>
                    )}
                    <Button
                        onClick={onClose}
                        className="bg-white text-slate-900 font-semibold rounded-full px-8 h-12 hover:bg-white/90"
                    >
                        Cerrar cámara
                    </Button>
                </div>
                {status === 'loading' && (
                    <p className="text-white/60 text-xs text-center mt-3">Iniciando cámara...</p>
                )}
                {status === 'error' && (
                    <p className="text-red-400 text-xs text-center mt-3">{errorMsg}</p>
                )}
            </div>

            {/* Scan animation keyframe */}
            <style>{`
                @keyframes scan {
                    0% { top: 15%; }
                    50% { top: 85%; }
                    100% { top: 15%; }
                }
            `}</style>
        </div>
    );
}
