import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
    Download,
    CheckCircle2,
    Clock,
    MapPin,
    Printer,
    PlayCircle,
    AlertCircle
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';
import { OperationalTask, OperationalTaskService } from '@/services/operationalTaskService';

const priorityColors = {
    high: 'bg-red-100 text-red-800 border-red-300',
    medium: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    low: 'bg-green-100 text-green-800 border-green-300',
};

const categoryIcons = {
    discount: '🏷️',
    restock: '📦',
    donation: '🤝',
    quality_check: '✓',
    other: '📋'
};

export function OperationalTaskList() {
    const { user } = useAuth();
    const [tasks, setTasks] = useState<OperationalTask[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<'all' | 'pending' | 'in_progress' | 'completed'>('pending');

    useEffect(() => {
        const init = async () => {
            if (user?.uid) {
                await handleGenerateTasks(); // Auto-generate alerts to tasks
                loadTasks();
            }
        };
        init();
    }, [user?.uid]);

    const loadTasks = async () => {
        if (!user?.uid) return;

        setLoading(true);
        try {
            // Fetch ALL tasks regardless of filter so we can show accurate stats
            const fetchedTasks = await OperationalTaskService.getTasks(user.uid);
            setTasks(fetchedTasks);
        } catch (error) {
            console.error('Error loading tasks:', error);
            toast.error('Error al cargar tareas');
        } finally {
            setLoading(false);
        }
    };

    const handleGenerateTasks = async () => {
        if (!user?.uid) return;

        try {
            const generatedTasks = await OperationalTaskService.generateTasksFromAlerts(user.uid);

            if (generatedTasks.length > 0) {
                // Save tasks to Firestore
                for (const task of generatedTasks) {
                    await OperationalTaskService.createTask(task);
                }
                toast.success(`✅ ${generatedTasks.length} nuevas tareas generadas`);
            }
        } catch (error) {
            console.error('Error generating tasks:', error);
        }
    };

    const handleDownloadPDF = async () => {
        const filterLabels = {
            all: 'Todas las Tareas',
            pending: 'Tareas Pendientes',
            in_progress: 'Tareas en Progreso',
            completed: 'Tareas Completadas'
        };

        const currentTasks = filter === 'all' ? tasks : tasks.filter(t => t.status === filter);

        if (currentTasks.length === 0) {
            toast.error('No hay tareas en esta categoría para descargar');
            return;
        }

        try {
            toast.info(`Generando PDF: ${filterLabels[filter]}...`);

            // Sort filtered tasks
            const tasksToPrint = [...currentTasks].sort((a, b) => {
                const score = (s: string) => s === 'pending' ? 1 : s === 'in_progress' ? 2 : 3;
                return score(a.status) - score(b.status);
            });

            const pdfBlob = await OperationalTaskService.generateTaskListPDF(
                tasksToPrint,
                user?.email || 'Tienda',
                filterLabels[filter]
            );

            // Trigger download manually with explicit filename
            const timestamp = new Date().getTime();
            const cleanTitle = filterLabels[filter].toLowerCase().replace(/\s+/g, '-');
            const fileName = `reporte-${cleanTitle}-${timestamp}.pdf`;

            const url = URL.createObjectURL(pdfBlob);
            const link = document.createElement('a');
            link.href = url;
            link.download = fileName;
            link.style.display = 'none';
            document.body.appendChild(link);
            link.click();

            // Clean up
            setTimeout(() => {
                document.body.removeChild(link);
                URL.revokeObjectURL(url);
            }, 100);

            toast.success('✅ PDF descargado');
        } catch (error) {
            console.error('Error downloading PDF:', error);
            toast.error('Error al generar PDF');
        }
    };

    const handleMarkComplete = async (taskId: string) => {
        try {
            await OperationalTaskService.updateTaskStatus(taskId, 'completed');
            toast.success('✅ Tarea completada');
            loadTasks();
        } catch (error) {
            console.error('Error updating task:', error);
            toast.error('Error al actualizar tarea');
        }
    };

    const handleAccept = async (taskId: string) => {
        try {
            await OperationalTaskService.updateTaskStatus(taskId, 'in_progress');
            toast.success('🚀 Tarea aceptada y en progreso');
            loadTasks();
        } catch (error) {
            console.error('Error updating task:', error);
            toast.error('Error al actualizar tarea');
        }
    };

    const handlePrintLabels = async (task: OperationalTask) => {
        try {
            const success = await OperationalTaskService.sendToPrinter(task);
            if (success) {
                toast.success('📄 Etiquetas enviadas a impresora');
            }
        } catch (error) {
            console.error('Error printing labels:', error);
            toast.error('Error al imprimir etiquetas');
        }
    };

    const pendingCount = tasks.filter(t => t.status === 'pending').length;
    const inProgressCount = tasks.filter(t => t.status === 'in_progress').length;

    const filteredTasks = filter === 'all'
        ? tasks
        : tasks.filter(t => t.status === filter);

    return (
        <div className="container mx-auto p-6 max-w-5xl">
            <div className="mb-6">
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Tareas Operativas</h1>
            </div>

            {/* Stats & Actions */}
            <div className="grid grid-cols-3 gap-4 mb-6">
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="text-2xl font-bold">{pendingCount}</div>
                                <div className="text-xs text-gray-500">Pendientes</div>
                            </div>
                            <AlertCircle className="h-8 w-8 text-orange-500" />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="text-2xl font-bold">{inProgressCount}</div>
                                <div className="text-xs text-gray-500">En Progreso</div>
                            </div>
                            <Clock className="h-8 w-8 text-blue-500" />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="text-2xl font-bold">{tasks.filter(t => t.status === 'completed').length}</div>
                                <div className="text-xs text-gray-500">Completadas</div>
                            </div>
                            <CheckCircle2 className="h-8 w-8 text-green-500" />
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Action Buttons */}
            <Card className="mb-6">
                <CardContent className="pt-6">
                    <div className="flex gap-3">
                        <Button onClick={handleDownloadPDF} variant="outline" disabled={tasks.length === 0}>
                            <Download className="mr-2 h-4 w-4" />
                            Descargar PDF
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* Filter Tabs */}
            <div className="flex gap-2 mb-4">
                {(['all', 'pending', 'in_progress', 'completed'] as const).map(status => (
                    <Button
                        key={status}
                        variant={filter === status ? 'default' : 'outline'}
                        onClick={() => setFilter(status)}
                        size="sm"
                    >
                        {status === 'all' && 'Todas'}
                        {status === 'pending' && 'Pendientes'}
                        {status === 'in_progress' && 'En Progreso'}
                        {status === 'completed' && 'Completadas'}
                    </Button>
                ))}
            </div>

            {/* Task List */}
            <ScrollArea className="h-[600px]">
                {loading ? (
                    <div className="flex items-center justify-center h-40">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
                    </div>
                ) : filteredTasks.length === 0 ? (
                    <Card>
                        <CardContent className="pt-6 text-center">
                            <p className="text-gray-500">
                                {filter === 'all' && 'No hay tareas registradas'}
                                {filter === 'pending' && 'No hay tareas pendientes'}
                                {filter === 'in_progress' && 'No hay tareas en progreso'}
                                {filter === 'completed' && 'No hay tareas completadas'}
                            </p>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="space-y-4">
                        {filteredTasks.map((task) => (
                            <Card key={task.id} className={`border-l-4 ${task.status === 'completed' ? 'opacity-60 border-l-green-500' :
                                task.status === 'in_progress' ? 'border-l-blue-500' :
                                    'border-l-orange-500'
                                }`}>
                                <CardHeader>
                                    <div className="flex items-start justify-between">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-2">
                                                <span className="text-2xl">{categoryIcons[task.category]}</span>
                                                <CardTitle className="text-lg">{task.title}</CardTitle>
                                            </div>
                                            <CardDescription>{task.description}</CardDescription>
                                        </div>
                                        <Badge className={priorityColors[task.priority]}>
                                            {task.priority === 'high' && '🔴 URGENTE'}
                                            {task.priority === 'medium' && '🟡 MEDIA'}
                                            {task.priority === 'low' && '🟢 BAJA'}
                                        </Badge>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    {/* Location */}
                                    {task.location && (
                                        <div className="flex items-center gap-2 mb-3 text-sm text-gray-600">
                                            <MapPin className="h-4 w-4" />
                                            <span>{task.location}</span>
                                        </div>
                                    )}

                                    {/* Products */}
                                    <div className="space-y-2 mb-4">
                                        {task.products.map((product, idx) => (
                                            <div key={idx} className="bg-gray-50 p-3 rounded-md">
                                                <div className="font-medium">{product.product_name}</div>
                                                <div className="text-sm text-gray-600">Cantidad: {product.quantity} unidades</div>
                                                <div className="text-sm text-blue-600 mt-1">→ {product.action}</div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Time Estimate */}
                                    {task.estimated_time_minutes && (
                                        <div className="flex items-center gap-2 text-sm text-gray-500 mb-3">
                                            <Clock className="h-4 w-4" />
                                            <span>Tiempo estimado: {task.estimated_time_minutes} min</span>
                                        </div>
                                    )}

                                    {/* Actions */}
                                    <div className="flex gap-2">
                                        {task.status === 'pending' && (
                                            <>
                                                <Button size="sm" onClick={() => handleAccept(task.id)} className="bg-blue-600 hover:bg-blue-700">
                                                    <PlayCircle className="mr-2 h-4 w-4" />
                                                    Aceptar
                                                </Button>
                                                {task.category === 'discount' && (
                                                    <Button size="sm" variant="outline" onClick={() => handlePrintLabels(task)}>
                                                        <Printer className="mr-2 h-4 w-4" />
                                                        Imprimir Etiquetas
                                                    </Button>
                                                )}
                                            </>
                                        )}
                                        {task.status === 'in_progress' && (
                                            <Button size="sm" onClick={() => handleMarkComplete(task.id)} className="bg-green-600 hover:bg-green-700">
                                                <CheckCircle2 className="mr-2 h-4 w-4" />
                                                Completar
                                            </Button>
                                        )}
                                        {task.status === 'completed' && (
                                            <Badge variant="outline" className="bg-green-50">
                                                ✅ Completada {task.completed_at &&
                                                    `el ${task.completed_at.toDate().toLocaleDateString('es-ES')}`
                                                }
                                            </Badge>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
            </ScrollArea>
        </div>
    );
}

export default OperationalTaskList;
