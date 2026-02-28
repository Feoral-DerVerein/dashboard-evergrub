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
import { OperationalTask } from "@/services/operationalTaskService";
import {
    CheckCircle2,
    Clock,
    MapPin,
    Printer,
    PlayCircle,
    AlertCircle,
    MoreHorizontal,
    Package
} from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface OperationalTaskTableProps {
    tasks: OperationalTask[];
    onTaskUpdate: () => void;
    onMarkComplete: (taskId: string) => void;
    onAccept: (taskId: string) => void;
    onPrintLabels: (task: OperationalTask) => void;
}



const priorityColors = {
    high: 'bg-red-100 text-red-800 border-red-300',
    medium: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    low: 'bg-green-100 text-green-800 border-green-300',
};

export function OperationalTaskTable({
    tasks,
    onTaskUpdate,
    onMarkComplete,
    onAccept,
    onPrintLabels
}: OperationalTaskTableProps) {
    return (
        <div className="rounded-md border border-slate-200 shadow-sm bg-white overflow-hidden">
            <Table>
                <TableHeader className="bg-slate-50">
                    <TableRow>
                        <TableHead className="w-[350px]">Tarea</TableHead>
                        <TableHead>Estado / Prioridad</TableHead>
                        <TableHead>Productos</TableHead>
                        <TableHead className="hidden md:table-cell">Ubicación</TableHead>
                        <TableHead className="text-center">Acciones</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {tasks.map((task) => (
                        <OperationalTaskRow
                            key={task.id}
                            task={task}
                            onMarkComplete={onMarkComplete}
                            onAccept={onAccept}
                            onPrintLabels={onPrintLabels}
                            onRefresh={onTaskUpdate}
                        />
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}

interface OperationalTaskRowProps {
    task: OperationalTask;
    onMarkComplete: (taskId: string) => void;
    onAccept: (taskId: string) => void;
    onPrintLabels: (task: OperationalTask) => void;
    onRefresh: () => void;
}

function OperationalTaskRow({
    task,
    onMarkComplete,
    onAccept,
    onPrintLabels,
    onRefresh
}: OperationalTaskRowProps) {
    const getStatusColor = (status: string) => {
        if (status === 'completed') return "text-green-700 bg-green-100 border-green-200";
        if (status === 'in_progress') return "text-blue-700 bg-blue-100 border-blue-200";
        return "text-orange-700 bg-orange-100 border-orange-200";
    };

    const getStatusText = (status: string) => {
        if (status === 'completed') return 'Completada';
        if (status === 'in_progress') return 'En Progreso';
        return 'Pendiente';
    };

    const getStatusIcon = (status: string) => {
        if (status === 'completed') return <CheckCircle2 className="h-3 w-3" />;
        if (status === 'in_progress') return <Clock className="h-3 w-3" />;
        return <AlertCircle className="h-3 w-3" />;
    };

    return (
        <TableRow
            className={`cursor-pointer hover:bg-slate-50 transition-colors group ${task.status === 'completed' ? 'opacity-60' : ''
                }`}
        >
            {/* Tarea */}
            <TableCell>
                <div className="flex flex-col gap-1">
                    <span className="font-semibold text-slate-900">{task.title}</span>
                    <span className="text-xs text-slate-500 line-clamp-2">{task.description}</span>
                </div>
            </TableCell>

            {/* Estado / Prioridad */}
            <TableCell>
                <div className="flex flex-col gap-2">
                    <div className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(task.status)}`}>
                        {getStatusIcon(task.status)}
                        {getStatusText(task.status)}
                    </div>
                    <Badge className={`${priorityColors[task.priority]} w-fit text-xs`}>
                        {task.priority === 'high' && 'URGENTE'}
                        {task.priority === 'medium' && 'MEDIA'}
                        {task.priority === 'low' && 'BAJA'}
                    </Badge>
                </div>
            </TableCell>

            {/* Productos */}
            <TableCell>
                <div className="flex flex-col gap-1">
                    {task.products.slice(0, 2).map((product, idx) => (
                        <div key={idx} className="flex items-center gap-2 text-sm">
                            <Package className="h-3 w-3 text-slate-400" />
                            <span className="font-medium text-slate-700 truncate max-w-[150px]">
                                {product.product_name}
                            </span>
                            <span className="text-xs text-slate-500">({product.quantity})</span>
                        </div>
                    ))}
                    {task.products.length > 2 && (
                        <span className="text-xs text-slate-400">
                            +{task.products.length - 2} más
                        </span>
                    )}
                </div>
            </TableCell>

            {/* Ubicación */}
            <TableCell className="hidden md:table-cell">
                {task.location ? (
                    <div className="flex items-center gap-1 text-sm text-slate-600">
                        <MapPin className="h-3 w-3" />
                        <span className="truncate max-w-[120px]">{task.location}</span>
                    </div>
                ) : (
                    <span className="text-slate-400 text-xs">-</span>
                )}
            </TableCell>



            {/* Acciones */}
            <TableCell className="text-center">
                <div className="flex items-center justify-center gap-2" onClick={(e) => e.stopPropagation()}>
                    {task.status === 'pending' && (
                        <>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                title="Aceptar Tarea"
                                onClick={() => onAccept(task.id)}
                            >
                                <PlayCircle className="h-4 w-4" />
                            </Button>
                            {task.category === 'discount' && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-purple-600 hover:text-purple-700 hover:bg-purple-50"
                                    title="Imprimir Etiquetas"
                                    onClick={() => onPrintLabels(task)}
                                >
                                    <Printer className="h-4 w-4" />
                                </Button>
                            )}
                        </>
                    )}

                    {task.status === 'in_progress' && (
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-green-600 hover:text-green-700 hover:bg-green-50"
                            title="Marcar como Completada"
                            onClick={() => onMarkComplete(task.id)}
                        >
                            <CheckCircle2 className="h-4 w-4" />
                        </Button>
                    )}

                    {task.status === 'completed' && (
                        <div className="text-xs text-green-600 font-medium">
                            ✓ Completada
                        </div>
                    )}

                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                                <MoreHorizontal className="h-4 w-4 text-slate-500" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                            <DropdownMenuItem>Ver Detalles</DropdownMenuItem>
                            {task.status === 'pending' && (
                                <DropdownMenuItem onClick={() => onAccept(task.id)}>
                                    Aceptar Tarea
                                </DropdownMenuItem>
                            )}
                            {task.status === 'in_progress' && (
                                <DropdownMenuItem onClick={() => onMarkComplete(task.id)}>
                                    Marcar Completada
                                </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="text-red-600">
                                Cancelar Tarea
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </TableCell>
        </TableRow>
    );
}
