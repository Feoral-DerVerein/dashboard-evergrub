import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Loader2, Heart, Mail, Phone, MapPin, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ngoService } from '@/services/ngoService';

interface NGOContactDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    ngoName?: string;
}

export const NGOContactDialog = ({ open, onOpenChange, ngoName = '' }: NGOContactDialogProps) => {
    const { user } = useAuth();
    const [saving, setSaving] = useState(false);

    // Form state
    const [name, setName] = useState(ngoName);
    const [contactPerson, setContactPerson] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [address, setAddress] = useState('');
    const [notes, setNotes] = useState('');

    const handleSave = async () => {
        if (!user?.uid) {
            toast.error('Debes iniciar sesión');
            return;
        }

        if (!name || !email || !contactPerson) {
            toast.error('Por favor completa los campos obligatorios');
            return;
        }

        // Validate email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            toast.error('Email inválido');
            return;
        }

        setSaving(true);

        try {
            // Check if NGO already exists
            const exists = await ngoService.ngoExists(user.uid, name);
            if (exists) {
                toast.error('Ya existe un contacto con este nombre');
                setSaving(false);
                return;
            }

            await ngoService.saveNGOContact(user.uid, {
                name,
                contactPerson,
                email,
                phone,
                address,
                acceptedProducts: ['alimentos'], // Default
                notes,
                status: 'active'
            });

            toast.success(`Contacto de ${name} guardado correctamente`);

            // Reset form
            setName('');
            setContactPerson('');
            setEmail('');
            setPhone('');
            setAddress('');
            setNotes('');

            onOpenChange(false);
        } catch (error) {
            console.error('Error saving NGO contact:', error);
            toast.error('Error al guardar el contacto');
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Heart className="h-5 w-5 text-red-500" />
                        Agregar Contacto de ONG
                    </DialogTitle>
                    <DialogDescription>
                        Registra la información de contacto del banco de alimentos u organización benéfica
                    </DialogDescription>
                </DialogHeader>

                <Card>
                    <CardHeader>
                        <CardTitle>Información de la Organización</CardTitle>
                        <CardDescription>
                            Los campos marcados con * son obligatorios
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="ngo-name">Nombre de la Organización *</Label>
                            <Input
                                id="ngo-name"
                                placeholder="Ej: Cáritas Barcelona"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="contact-person">Persona de Contacto *</Label>
                            <div className="relative">
                                <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                <Input
                                    id="contact-person"
                                    placeholder="Nombre del responsable"
                                    value={contactPerson}
                                    onChange={(e) => setContactPerson(e.target.value)}
                                    className="pl-10"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="email">Email *</Label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                <Input
                                    id="email"
                                    type="email"
                                    placeholder="donaciones@ejemplo.org"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="pl-10"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="phone">Teléfono</Label>
                            <div className="relative">
                                <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                <Input
                                    id="phone"
                                    type="tel"
                                    placeholder="+34 xxx xxx xxx"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    className="pl-10"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="address">Dirección</Label>
                            <div className="relative">
                                <MapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                <Input
                                    id="address"
                                    placeholder="Calle, número, ciudad"
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                    className="pl-10"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="notes">Notas (Opcional)</Label>
                            <Textarea
                                id="notes"
                                placeholder="Horarios de recogida, instrucciones especiales, etc."
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                rows={3}
                            />
                        </div>
                    </CardContent>
                </Card>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Cancelar
                    </Button>
                    <Button onClick={handleSave} disabled={saving}>
                        {saving ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Guardando...
                            </>
                        ) : (
                            'Guardar Contacto'
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
