import { useEffect, useRef, useState } from 'react';
// Force lint cache update
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from '@/components/ui/button';
import { Loader2, X } from 'lucide-react';
import { BrowserMultiFormatReader, NotFoundException } from '@zxing/library';
import { toast } from 'sonner';

interface BarcodeScannerDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onScan: (code: string) => void;
}

export function BarcodeScannerDialog({ open, onOpenChange, onScan }: BarcodeScannerDialogProps) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [scannerError, setScannerError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const codeReaderRef = useRef<BrowserMultiFormatReader | null>(null);

    useEffect(() => {
        let mounted = true;

        if (open) {
            setIsLoading(true);
            setScannerError(null);

            // Initialize code reader
            const codeReader = new BrowserMultiFormatReader();
            codeReaderRef.current = codeReader;

            codeReader.listVideoInputDevices()
                .then((videoInputDevices) => {
                    if (videoInputDevices.length === 0) {
                        if (mounted) {
                            setScannerError("No se encontraron cámaras disponibles.");
                            setIsLoading(false);
                        }
                        return;
                    }

                    // Prefer back camera ("environment")
                    let selectedDeviceId = videoInputDevices[0].deviceId;
                    const backCamera = videoInputDevices.find(device =>
                        device.label.toLowerCase().includes('back') ||
                        device.label.toLowerCase().includes('trasera') ||
                        device.label.toLowerCase().includes('environment')
                    );

                    if (backCamera) {
                        selectedDeviceId = backCamera.deviceId;
                    }

                    // Start scanning
                    codeReader.decodeFromVideoDevice(
                        selectedDeviceId,
                        videoRef.current!,
                        (result, err) => {
                            if (result && mounted) {
                                console.log("Barcode detected:", result.getText());
                                // Play beep
                                try {
                                    const audio = new Audio('/barcode-beep.mp3');
                                    audio.play().catch(e => console.log("Audio play error:", e));
                                } catch (e) {
                                    // ignore
                                }
                                onScan(result.getText());
                                onOpenChange(false);
                            }
                            if (err && !(err instanceof NotFoundException)) {
                                console.warn("Scan error:", err);
                            }
                        }
                    ).then(() => {
                        if (mounted) setIsLoading(false);
                    }).catch((err) => {
                        console.error("Failed to start scanner:", err);
                        if (mounted) {
                            setScannerError(`Error al iniciar cámara: ${err}`);
                            setIsLoading(false);
                        }
                    });

                })
                .catch((err) => {
                    console.error("Error listing devices:", err);
                    if (mounted) {
                        setScannerError(`Error de permisos o dispositivo: ${err}`);
                        setIsLoading(false);
                    }
                });
        }

        return () => {
            mounted = false;
            if (codeReaderRef.current) {
                codeReaderRef.current.reset(); // Stop scanning
                codeReaderRef.current = null;
            }
        };
    }, [open]);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md bg-black/90 border-gray-800 text-white p-0 overflow-hidden">
                <DialogHeader className="p-4 absolute top-0 left-0 right-0 z-10 bg-gradient-to-b from-black/80 to-transparent">
                    <DialogTitle className="text-white flex items-center justify-between">
                        <span>Escanear Producto</span>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-white hover:bg-white/20 rounded-full"
                            onClick={() => onOpenChange(false)}
                        >
                            <X className="h-5 w-5" />
                        </Button>
                    </DialogTitle>
                </DialogHeader>

                <div className="relative aspect-[3/4] w-full bg-black flex items-center justify-center overflow-hidden">
                    {/* Camera View */}
                    <video
                        ref={videoRef}
                        className="absolute inset-0 w-full h-full object-cover"
                    />

                    {/* Scanning Overlay */}
                    <div className="absolute inset-0 border-2 border-white/20 pointer-events-none">
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-40 border-2 border-blue-500 rounded-lg shadow-[0_0_0_9999px_rgba(0,0,0,0.5)]">
                            <div className="absolute inset-0 animate-scan-y bg-gradient-to-b from-transparent via-blue-500/20 to-transparent h-1 w-full top-0"></div>
                        </div>
                    </div>

                    {isLoading && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-20">
                            <Loader2 className="h-8 w-8 text-blue-500 animate-spin" />
                            <span className="ml-2 text-sm text-gray-300">Iniciando cámara...</span>
                        </div>
                    )}

                    {scannerError && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 z-20 p-4 text-center">
                            <p className="text-red-400 mb-4">{scannerError}</p>
                            <Button variant="secondary" onClick={() => onOpenChange(false)}>
                                Cerrar
                            </Button>
                        </div>
                    )}
                </div>

                <div className="p-4 bg-black/80 text-center text-sm text-gray-400">
                    Apunta la cámara al código de barras del producto
                </div>
            </DialogContent>
        </Dialog>
    );
}
