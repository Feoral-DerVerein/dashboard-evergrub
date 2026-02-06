import React, { useState } from 'react';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LockKeyhole } from "lucide-react";

interface PINDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSuccess: (pin: string) => void;
    storeName: string;
}

export function PINDialog({ open, onOpenChange, onSuccess, storeName }: PINDialogProps) {
    const [pin, setPin] = useState("");

    const handleSubmit = () => {
        onSuccess(pin);
        setPin("");
    };

    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            <AlertDialogContent className="sm:max-w-[400px]">
                <AlertDialogHeader>
                    <AlertDialogTitle className="flex items-center gap-2">
                        <LockKeyhole className="w-5 h-5 text-amber-500" />
                        Acceso Restringido
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                        Ingrese el PIN de seguridad para acceder a la gestión de <strong>{storeName}</strong>.
                    </AlertDialogDescription>
                </AlertDialogHeader>

                <div className="py-4">
                    <Label htmlFor="pin" className="sr-only">PIN</Label>
                    <Input
                        id="pin"
                        type="password"
                        placeholder="••••"
                        className="text-center text-2xl tracking-widest"
                        maxLength={4}
                        value={pin}
                        onChange={(e) => setPin(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && pin.length >= 4) {
                                handleSubmit();
                            }
                        }}
                        autoFocus
                    />
                </div>

                <AlertDialogFooter>
                    <AlertDialogCancel onClick={() => setPin("")}>Cancelar</AlertDialogCancel>
                    <AlertDialogAction
                        onClick={handleSubmit}
                        disabled={pin.length < 4}
                        className="bg-amber-600 hover:bg-amber-700"
                    >
                        Acceder
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
