import { useState } from "react";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { InventoryProduct } from "@/services/inventoryProductsService";
import { toast } from "@/hooks/use-toast";
import { DonationDialog } from "./DonationDialog";
import { DeliveryPlatformsDialog } from "@/components/DeliveryPlatformsDialog";
import {
    Package,
    AlertTriangle,
    Heart,
    ShoppingBag,
    MoreHorizontal,
    Barcode,
    Calendar,
    DollarSign
} from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface InventoryProductTableProps {
    products: InventoryProduct[];
    onProductClick: (product: InventoryProduct) => void;
    onRefresh: () => void;
}

export function InventoryProductTable({ products, onProductClick, onRefresh }: InventoryProductTableProps) {
    return (
        <div className="rounded-md border border-slate-200 shadow-sm bg-white overflow-hidden">
            <Table>
                <TableHeader className="bg-slate-50">
                    <TableRow>
                        <TableHead className="w-[300px]">Producto</TableHead>
                        <TableHead>Estado / Caducidad</TableHead>
                        <TableHead>Stock</TableHead>
                        <TableHead>Precio</TableHead>
                        <TableHead className="hidden md:table-cell">Proveedor</TableHead>
                        <TableHead className="text-center">Acciones</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {products.map((product) => (
                        <InventoryProductRow
                            key={product.id}
                            product={product}
                            onClick={() => onProductClick(product)}
                            onRefresh={onRefresh}
                        />
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}

interface InventoryProductRowProps {
    product: InventoryProduct;
    onClick: () => void;
    onRefresh: () => void;
}

function InventoryProductRow({ product, onClick, onRefresh }: InventoryProductRowProps) {
    const [isDonationDialogOpen, setIsDonationDialogOpen] = useState(false);
    const [isMarketplaceDialogOpen, setIsMarketplaceDialogOpen] = useState(false);
    // const [isProcessing, setIsProcessing] = useState<string | null>(null);

    const getDaysUntilExpiration = (expirationDate: string | undefined): number | null => {
        if (!expirationDate) return null;
        const today = new Date();
        const expDate = new Date(expirationDate);
        const diffTime = expDate.getTime() - today.getTime();
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    };

    const daysLeft = getDaysUntilExpiration(product.expiration_date);

    const getAlertVariant = (days: number | null) => {
        if (days === null) return 'secondary';
        if (days <= 3) return 'destructive';
        if (days <= 7) return 'default'; // Using default (usually primary/black) or yellow logic
        return 'outline';
    };

    const getStatusColor = (days: number | null) => {
        if (days === null) return "text-slate-500 bg-slate-100";
        if (days <= 3) return "text-red-700 bg-red-100 border-red-200";
        if (days <= 7) return "text-yellow-700 bg-yellow-100 border-yellow-200";
        return "text-green-700 bg-green-100 border-green-200";
    };

    const handleDonateClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsDonationDialogOpen(true);
    };

    const handleMarketplaceClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsMarketplaceDialogOpen(true);
    };

    return (
        <>
            <TableRow
                className="cursor-pointer hover:bg-slate-50 transition-colors group"
                onClick={onClick}
            >
                {/* Producto */}
                <TableCell>
                    <div className="flex flex-col gap-0.5">
                        <span className="font-semibold text-slate-900">{product.product_name}</span>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                            <span className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-600">{product.category}</span>
                            {product.barcode && (
                                <span className="flex items-center gap-1 font-mono">
                                    <Barcode className="h-3 w-3" /> {product.barcode}
                                </span>
                            )}
                        </div>
                    </div>
                </TableCell>

                {/* Estado */}
                <TableCell>
                    {daysLeft !== null ? (
                        <div className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(daysLeft)}`}>
                            {daysLeft <= 7 && <AlertTriangle className="h-3 w-3" />}
                            {daysLeft <= 0 ? 'Expirado' : daysLeft === 1 ? 'Caduca Mañana' : `${daysLeft} días`}
                        </div>
                    ) : (
                        <span className="text-slate-400 text-xs">-</span>
                    )}
                </TableCell>

                {/* Stock */}
                <TableCell>
                    <div className="flex items-center gap-2">
                        <Package className="h-4 w-4 text-slate-400" />
                        <span className="font-medium font-mono text-slate-700">{product.stock_quantity}</span>
                    </div>
                </TableCell>

                {/* Precio */}
                <TableCell>
                    <div className="flex flex-col">
                        <span className="font-medium text-slate-900">
                            {product.price.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                        </span>
                        {product.cost > 0 && (
                            <span className="text-xs text-slate-400">
                                Coste: {product.cost.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                            </span>
                        )}
                    </div>
                </TableCell>

                {/* Proveedor */}
                <TableCell className="hidden md:table-cell">
                    <span className="text-sm text-slate-600 truncate max-w-[150px] block">
                        {product.supplier || "Sin asignar"}
                    </span>
                </TableCell>

                {/* Acciones */}
                <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-2" onClick={(e) => e.stopPropagation()}>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-green-600 hover:text-green-700 hover:bg-green-50"
                            title="Donar"
                            onClick={handleDonateClick}
                        >
                            <Heart className="h-4 w-4" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                            title="Venta Flash / Marketplace"
                            onClick={handleMarketplaceClick}
                        >
                            <ShoppingBag className="h-4 w-4" />
                        </Button>

                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                    <MoreHorizontal className="h-4 w-4 text-slate-500" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                                <DropdownMenuItem onClick={onClick}>Ver Detalles</DropdownMenuItem>
                                <DropdownMenuItem onClick={handleDonateClick}>Gestionar Donación</DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem className="text-red-600">Eliminar</DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </TableCell>
            </TableRow>

            <DonationDialog
                open={isDonationDialogOpen}
                onOpenChange={setIsDonationDialogOpen}
                product={{
                    id: product.id,
                    name: product.product_name,
                    category: product.category,
                    stock: product.stock_quantity,
                    price: product.price,
                    expirationDate: product.expiration_date,
                }}
                onSuccess={onRefresh}
            />


            <DeliveryPlatformsDialog
                open={isMarketplaceDialogOpen}
                onOpenChange={setIsMarketplaceDialogOpen}
            />
        </>
    );
}
