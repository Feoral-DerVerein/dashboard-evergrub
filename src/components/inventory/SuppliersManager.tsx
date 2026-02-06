import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from '@/context/AuthContext';
import { suppliersService, Supplier } from '@/services/suppliersService';
import { useToast } from '@/hooks/use-toast';
import { Plus, Trash2, Phone, Mail, User, Loader2 } from 'lucide-react';

export function SuppliersManager() {
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [loading, setLoading] = useState(true);
    const [newSupplier, setNewSupplier] = useState({ name: '', email: '', phone: '' });
    const [isAdding, setIsAdding] = useState(false);

    const { user } = useAuth();
    const { toast } = useToast();

    const loadSuppliers = async () => {
        if (!user?.uid) return;
        try {
            setLoading(true);
            const data = await suppliersService.getSuppliers(user.uid);
            setSuppliers(data);
        } catch (error) {
            console.error(error);
            toast({ title: "Error", description: "No se pudieron cargar los proveedores", variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadSuppliers();
    }, [user?.uid]);

    const handleAddSupplier = async () => {
        if (!user?.uid) return;
        if (!newSupplier.name || !newSupplier.email) {
            toast({ title: "Faltan datos", description: "Nombre y correo son obligatorios", variant: "destructive" });
            return;
        }

        try {
            setIsAdding(true);
            const added = await suppliersService.addSupplier(user.uid, newSupplier);
            if (added) {
                setSuppliers([...suppliers, added]);
                setNewSupplier({ name: '', email: '', phone: '' });
                toast({ title: "Proveedor añadido", description: `${added.name} ha sido guardado.` });
            }
        } catch (error) {
            toast({ title: "Error", description: "No se pudo añadir el proveedor", variant: "destructive" });
        } finally {
            setIsAdding(false);
        }
    };

    const handleDeleteSupplier = async (id: string) => {
        try {
            const success = await suppliersService.deleteSupplier(id);
            if (success) {
                setSuppliers(suppliers.filter(s => s.id !== id));
                toast({ title: "Eliminado", description: "Proveedor eliminado correctamente" });
            }
        } catch (error) {
            toast({ title: "Error", description: "No se pudo eliminar", variant: "destructive" });
        }
    };

    return (
        <Card className="mt-8 border-slate-200 shadow-sm">
            <CardHeader className="bg-slate-50 border-b border-slate-100">
                <CardTitle className="flex items-center gap-2">
                    <User className="h-5 w-5 text-slate-500" />
                    Gestión de Proveedores
                </CardTitle>
                <CardDescription>
                    Mantén una lista actualizada de tus contactos para reposiciones y pedidos.
                </CardDescription>
            </CardHeader>
            <CardContent className="p-6">

                {/* Formulario de Agregado Rápido */}
                <div className="flex flex-col md:flex-row gap-4 mb-6 items-end bg-slate-50/50 p-4 rounded-lg border border-slate-100">
                    <div className="grid gap-2 flex-1">
                        <Label htmlFor="name">Nombre Empresa / Contacto</Label>
                        <Input
                            id="name"
                            placeholder="Ej. Distribuidora Central"
                            value={newSupplier.name}
                            onChange={(e) => setNewSupplier({ ...newSupplier, name: e.target.value })}
                        />
                    </div>
                    <div className="grid gap-2 flex-1">
                        <Label htmlFor="email">Correo Electrónico</Label>
                        <Input
                            id="email"
                            placeholder="contacto@ejemplo.com"
                            value={newSupplier.email}
                            onChange={(e) => setNewSupplier({ ...newSupplier, email: e.target.value })}
                        />
                    </div>
                    <div className="grid gap-2 flex-1">
                        <Label htmlFor="phone">Teléfono</Label>
                        <Input
                            id="phone"
                            placeholder="+34 600 000 000"
                            value={newSupplier.phone}
                            onChange={(e) => setNewSupplier({ ...newSupplier, phone: e.target.value })}
                        />
                    </div>
                    <Button onClick={handleAddSupplier} disabled={isAdding} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                        {isAdding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4 mr-2" />}
                        Añadir
                    </Button>
                </div>

                {/* Lista de Proveedores table */}
                <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Nombre</TableHead>
                                <TableHead>Contacto</TableHead>
                                <TableHead className="text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={3} className="text-center py-8 text-slate-500">Cargando proveedores...</TableCell>
                                </TableRow>
                            ) : suppliers.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={3} className="text-center py-8 text-slate-500">
                                        No tienes proveedores registrados. Añade uno arriba.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                suppliers.map((supplier) => (
                                    <TableRow key={supplier.id}>
                                        <TableCell className="font-medium">{supplier.name}</TableCell>
                                        <TableCell>
                                            <div className="flex flex-col gap-1 text-sm text-slate-600">
                                                <div className="flex items-center gap-2">
                                                    <Mail className="h-3 w-3" /> {supplier.email}
                                                </div>
                                                {supplier.phone && (
                                                    <div className="flex items-center gap-2">
                                                        <Phone className="h-3 w-3" /> {supplier.phone}
                                                    </div>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="text-red-500 hover:text-red-700 hover:bg-red-50"
                                                onClick={() => handleDeleteSupplier(supplier.id)}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    );
}
