import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Package, MapPin, AlertCircle, Heart, TrendingDown, ChevronRight, Zap, Sparkles, CheckCircle2, Clock, Printer, PlayCircle, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { OperationalTask } from "@/services/operationalTaskService";

interface OperationalTaskCardsProps {
    tasks: OperationalTask[];
    onTaskUpdate: () => void;
    onMarkComplete: (taskId: string) => void;
    onAccept?: (taskId: string) => void;
    onPrintLabels?: (task: OperationalTask) => void;
    onDonate?: (task: OperationalTask) => void;
    onRegisterWaste?: (task: OperationalTask) => void;
    onFlashSale?: (task: OperationalTask) => void;
}

// Helper to map product to section
const getSectionInfo = (productName: string) => {
    const name = productName.toLowerCase();

    if (name.includes('tomate') || name.includes('lechuga') || name.includes('manzana') || name.includes('fruta') || name.includes('verdura') || name.includes('pimiento')) {
        return { code: 'FRU', name: 'Frutería Central', desc: 'Frutas, verduras y hortalizas del día.' };
    }
    if (name.includes('crema') || name.includes('ensalada') || name.includes('plato') || name.includes('pizza') || name.includes('preparado')) {
        return { code: 'CUI', name: 'Cuina (Platos)', desc: 'Cremas, ensaladas preparadas, platos listos.' };
    }
    if (name.includes('pan') || name.includes('harina') || name.includes('croissant') || name.includes('repostería') || name.includes('tarta') || name.includes('desayuno')) {
        return { code: 'OBR', name: 'Obrador', desc: 'Panes, repostería, harinas y desayunos.' };
    }
    if (name.includes('leche') || name.includes('yogur') || name.includes('embutido') || name.includes('queso') || name.includes('mantequilla') || name.includes('refrigerado')) {
        return { code: 'REF', name: 'Refrigerados', desc: 'Lácteos, yogures y embutido envasado.' };
    }
    if (name.includes('carne') || name.includes('pollo') || name.includes('ternera') || name.includes('ave') || name.includes('cerdo')) {
        return { code: 'CAR', name: 'Carnicería', desc: 'Cortes frescos y aves.' };
    }
    if (name.includes('vino') || name.includes('aceite') || name.includes('gourmet') || name.includes('licor') || name.includes('celler')) {
        return { code: 'CEL', name: 'Celler (Bodega)', desc: 'Vinos, aceites y selección gourmet.' };
    }

    // Default fallback
    return { code: 'GEN', name: 'Almacén General', desc: 'Sección general' };
};

export function OperationalTaskCards({
    tasks,
    onTaskUpdate,
    onMarkComplete,
    onAccept,
    onPrintLabels,
    onDonate,
    onRegisterWaste,
    onFlashSale
}: OperationalTaskCardsProps) {

    if (!tasks || tasks.length === 0) {
        return (
            <div className="text-center py-8 text-gray-500 bg-white rounded-lg border border-dashed border-gray-300">
                <p>No hay tareas operativas pendientes.</p>
            </div>
        );
    }

    return (
        <Card className="w-full shadow-md bg-white border border-gray-200 overflow-hidden">
            <CardHeader className="p-4 py-3 bg-gray-50 border-b border-gray-100 flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-bold text-gray-800 flex items-center gap-2">
                    Tareas Operativas
                    <Badge variant="secondary" className="bg-blue-100 text-blue-700 hover:bg-blue-200">
                        {tasks.length}
                    </Badge>
                </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
                <ScrollArea className="h-[500px]">
                    <div className="divide-y divide-gray-100">
                        {tasks.map((task) => {
                            // Map Task Data to Card Style
                            const product = task.products[0]; // Primary product
                            const productName = product?.product_name || task.title;
                            const quantity = product?.quantity || 1;
                            const location = task.location || "Almacén General";

                            // Mock Image (since we don't have it in task)
                            // In a real app we'd fetch this or include in task
                            const imageUrl = null;

                            // Map Category to Visual Style ("Sugerencia IA" style)
                            let rec = {
                                text: "Tarea General",
                                sub: "Acción Requerida",
                                icon: Package,
                                bg: "bg-slate-50",
                                textCol: "text-slate-600",
                                border: "border-slate-100"
                            };

                            if (task.category === 'discount') {
                                rec = {
                                    text: "Market",
                                    sub: "Publicar Oferta",
                                    icon: Zap,
                                    bg: "bg-amber-50",
                                    textCol: "text-amber-600",
                                    border: "border-amber-100"
                                };
                            } else if (task.category === 'donation') {
                                rec = {
                                    text: "Donación",
                                    sub: "Gestionar Entrega",
                                    icon: Heart,
                                    bg: "bg-rose-50",
                                    textCol: "text-rose-600",
                                    border: "border-rose-100"
                                };
                            } else if (task.category === 'restock') {
                                rec = {
                                    text: "Reposición",
                                    sub: "Rellenar Lineal",
                                    icon: TrendingDown, // Or Package
                                    bg: "bg-blue-50",
                                    textCol: "text-blue-600",
                                    border: "border-blue-100"
                                };
                            }

                            // Status Styling
                            let statusColor = "border-l-blue-500"; // Default pending
                            if (task.priority === 'high') statusColor = "border-l-rose-500";
                            else if (task.priority === 'low') statusColor = "border-l-emerald-500";

                            if (task.status === 'completed') statusColor = "border-l-gray-300 opacity-60";
                            else if (task.status === 'in_progress') statusColor = "border-l-indigo-500";


                            return (
                                <div key={task.id} className={cn("group flex flex-col sm:flex-row items-stretch sm:items-center p-4 hover:bg-slate-50/50 transition-all border-l-4 gap-4 sm:gap-6 relative", statusColor)}>

                                    {/* 1. Task/Product Info */}
                                    <div className="flex items-center gap-3 flex-1 min-w-0">
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-2 mb-0.5">
                                                <h4 className="font-bold text-sm text-gray-900 leading-tight" title={productName}>{productName}</h4>
                                                {task.priority === 'high' && <Badge variant="destructive" className="h-4 px-1.5 text-[9px] uppercase tracking-tighter font-bold">Urgente</Badge>}
                                            </div>

                                            <div className="flex items-center gap-2 text-xs text-gray-500 font-medium flex-wrap">
                                                {/* Section Badge */}
                                                <div className="flex items-center gap-1.5 bg-slate-100 px-2 py-0.5 rounded text-slate-600" title={getSectionInfo(productName).desc}>
                                                    <span className="font-bold text-slate-800">{getSectionInfo(productName).code}</span>
                                                    <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                                                    <span className="truncate max-w-[120px]">{getSectionInfo(productName).name}</span>
                                                </div>

                                                <span className="text-gray-200">|</span>

                                                <span className={cn("px-1.5 py-0.5 rounded text-[10px] font-bold uppercase",
                                                    task.status === 'pending' ? "bg-slate-100 text-slate-700" :
                                                        task.status === 'in_progress' ? "bg-indigo-100 text-indigo-700" :
                                                            "bg-green-100 text-green-700"
                                                )}>
                                                    {task.status === 'in_progress' ? "En curso" : task.status === 'completed' ? "Hecho" : "Pendiente"}
                                                </span>

                                                <span className="text-gray-200">|</span>
                                                <span className="text-gray-900 font-semibold">{quantity} u.</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* 2. AI Brain Pill (Task Type) */}
                                    <div className="flex-shrink-0 flex items-center justify-start sm:justify-center">
                                        <div className={cn(
                                            "flex items-center gap-3 px-4 py-2 rounded-2xl border shadow-sm transition-all group-hover:shadow-md group-hover:-translate-y-0.5",
                                            rec.bg, rec.border
                                        )}>
                                            <div className={cn("p-1.5 rounded-full bg-white shadow-inner", rec.textCol)}>
                                                <rec.icon className="w-4 h-4" />
                                            </div>
                                            <div className="flex flex-col leading-tight">
                                                <span className={cn("text-[9px] font-black uppercase tracking-widest opacity-70", rec.textCol)}>
                                                    Tarea IA
                                                </span>
                                                <span className={cn("text-xs font-bold", rec.textCol)}>
                                                    {rec.text}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* 3. Actions */}
                                    <div className="flex items-center justify-end gap-1.5 min-w-[280px]">
                                        {task.status !== 'completed' && (
                                            <>
                                                {/* Donar Button */}
                                                <Button
                                                    variant="outline"
                                                    className="h-8 px-2.5 flex items-center gap-1.5 bg-white text-rose-600 border-rose-100 hover:bg-rose-50 hover:border-rose-200 rounded-lg transition-all shadow-sm font-bold text-[10px]"
                                                    onClick={() => onDonate && onDonate(task)}
                                                >
                                                    <Heart className="w-3 h-3 fill-rose-600/10" />
                                                    Donar
                                                </Button>

                                                {/* Merma Button */}
                                                <Button
                                                    variant="outline"
                                                    className="h-8 px-2.5 flex items-center gap-1.5 bg-white text-emerald-600 border-emerald-100 hover:bg-emerald-50 hover:border-emerald-200 rounded-lg transition-all shadow-sm font-bold text-[10px]"
                                                    onClick={() => onRegisterWaste && onRegisterWaste(task)}
                                                >
                                                    <TrendingDown className="w-3 h-3" />
                                                    Merma
                                                </Button>

                                                {/* Venta Flash Button */}
                                                <Button
                                                    className="h-8 px-2.5 flex items-center gap-1.5 bg-amber-50 text-emerald-700 border border-amber-100 hover:bg-amber-100 hover:border-amber-200 rounded-lg transition-all shadow-sm font-bold text-[10px]"
                                                    onClick={() => onFlashSale && onFlashSale(task)}
                                                >
                                                    <Zap className="w-3 h-3 fill-emerald-600/20" />
                                                    Market
                                                </Button>
                                            </>
                                        )}

                                        {task.status === 'completed' && (
                                            <div className="flex items-center gap-1.5 text-green-600 text-xs font-bold px-3 py-1.5 bg-green-50 rounded-full">
                                                <CheckCircle2 className="w-3.5 h-3.5" />
                                                HECHO
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </ScrollArea>
            </CardContent>
        </Card>
    );
}

