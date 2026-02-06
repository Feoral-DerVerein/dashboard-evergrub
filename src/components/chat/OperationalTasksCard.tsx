import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Clock, MapPin, CheckCircle2, ExternalLink } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { OperationalTaskService } from '@/services/operationalTaskService';
import { useState } from 'react';

interface TaskCardProps {
    tasks: Array<{
        id: string;
        title: string;
        description: string;
        priority: 'high' | 'medium' | 'low';
        category: string;
        location?: string;
        products: Array<{
            product_name: string;
            quantity: number;
            action: string;
        }>;
        estimated_time_minutes?: number;
        status: string;
    }>;
}

const priorityColors = {
    high: 'bg-red-100 text-red-800 border-red-300',
    medium: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    low: 'bg-green-100 text-green-800 border-green-300',
};

const categoryIcons: Record<string, string> = {
    discount: '🏷️',
    restock: '📦',
    donation: '🤝',
    quality_check: '✓',
    other: '📋'
};

export function OperationalTasksCard({ tasks: initialTasks }: TaskCardProps) {
    const navigate = useNavigate();
    const [tasks, setTasks] = useState(initialTasks);
    const [processingId, setProcessingId] = useState<string | null>(null);

    const handleAccept = async (taskId: string) => {
        setProcessingId(taskId);
        try {
            await OperationalTaskService.updateTaskStatus(taskId, 'in_progress');
            toast.success("Tarea aceptada y movida a 'En Progreso'");
            // Update local state: change status to 'in_progress'
            setTasks(prev => prev.map(t =>
                t.id === taskId ? { ...t, status: 'in_progress' } : t
            ));
        } catch (error) {
            console.error(error);
            toast.error("Error al aceptar la tarea");
        } finally {
            setProcessingId(null);
        }
    };

    const handleComplete = async (taskId: string) => {
        setProcessingId(taskId);
        try {
            await OperationalTaskService.updateTaskStatus(taskId, 'completed');
            toast.success("Tarea completada 🎉");
            // Remove from local view
            setTasks(prev => prev.filter(t => t.id !== taskId));
        } catch (error) {
            console.error(error);
            toast.error("Error al completar la tarea");
        } finally {
            setProcessingId(null);
        }
    };

    const pendingTasks = tasks.filter(t => t.status === 'pending');
    const inProgressTasks = tasks.filter(t => t.status === 'in_progress');
    const urgentTasks = pendingTasks.filter(t => t.priority === 'high');

    if (tasks.length === 0) {
        return (
            <Card className="w-full max-w-2xl">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <span>📋 Tareas Operativas</span>
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-gray-500 text-center py-4">
                        ✅ No hay tareas pendientes en este momento
                    </p>
                    <Button
                        variant="outline"
                        className="w-full mt-2"
                        onClick={() => navigate('/operational-tasks')}
                    >
                        Ver todas las tareas
                    </Button>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="w-full max-w-2xl">
            <CardHeader>
                <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                        <span>📋 Tareas Operativas</span>
                        {urgentTasks.length > 0 && (
                            <Badge variant="destructive" className="ml-2">
                                {urgentTasks.length} Urgente{urgentTasks.length > 1 ? 's' : ''}
                            </Badge>
                        )}
                    </CardTitle>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate('/operational-tasks')}
                    >
                        <ExternalLink className="h-4 w-4" />
                    </Button>
                </div>
                <CardDescription>
                    {pendingTasks.length} tarea{pendingTasks.length !== 1 ? 's' : ''} pendiente{pendingTasks.length !== 1 ? 's' : ''}
                </CardDescription>
            </CardHeader>
            <CardContent>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                    {pendingTasks.slice(0, 100).map((task, index) => (
                        <div
                            key={task.id || index}
                            className={`p-3 rounded-lg border-l-4 bg-gray-50 ${task.priority === 'high' ? 'border-l-red-500' :
                                task.priority === 'medium' ? 'border-l-yellow-500' :
                                    'border-l-green-500'
                                }`}
                        >
                            {/* Header */}
                            <div className="flex items-start justify-between mb-2">
                                <div className="flex items-center gap-2 flex-1">
                                    <span className="text-xl">{categoryIcons[task.category] || '📋'}</span>
                                    <div className="flex-1">
                                        <div className="font-semibold text-sm">{task.title}</div>
                                        <div className="text-xs text-gray-600 mt-0.5">{task.description}</div>
                                    </div>
                                </div>
                                <Badge className={`${priorityColors[task.priority]} text-[10px] px-2 py-0.5`}>
                                    {task.priority === 'high' && '🔴'}
                                    {task.priority === 'medium' && '🟡'}
                                    {task.priority === 'low' && '🟢'}
                                </Badge>
                            </div>

                            {/* Location */}
                            {task.location && (
                                <div className="flex items-center gap-1 text-xs text-gray-600 mb-2">
                                    <MapPin className="h-3 w-3" />
                                    <span>{task.location}</span>
                                </div>
                            )}

                            {/* Products */}
                            <div className="space-y-1 mb-2">
                                {task.products.slice(0, 2).map((product, idx) => (
                                    <div key={idx} className="text-xs bg-white p-2 rounded">
                                        <div className="font-medium text-gray-800">{product.product_name}</div>
                                        <div className="text-gray-600">
                                            {product.quantity} unidades → {product.action}
                                        </div>
                                    </div>
                                ))}
                                {task.products.length > 2 && (
                                    <div className="text-xs text-gray-500 pl-2">
                                        +{task.products.length - 2} producto{task.products.length - 2 > 1 ? 's' : ''} más
                                    </div>
                                )}
                            </div>


                            {/* Actions & Time */}
                            <div className="flex items-center justify-between mt-3 pt-2 border-t border-gray-100">
                                {
                                    task.estimated_time_minutes ? (
                                        <div className="flex items-center gap-1 text-xs text-gray-500">
                                            <Clock className="h-3 w-3" />
                                            <span>~{task.estimated_time_minutes} min</span>
                                        </div>
                                    ) : (
                                        <div />
                                    )
                                }

                                < Button
                                    size="sm"
                                    variant="default"
                                    className="h-7 text-xs bg-green-600 hover:bg-green-700"
                                    disabled={processingId === task.id}
                                    onClick={() => handleAccept(task.id)}
                                >
                                    {processingId === task.id ? '...' : 'Aceptar'}
                                </Button>
                            </div>
                        </div>
                    ))
                    }

                    {
                        pendingTasks.length > 100 && (
                            <div className="text-xs text-gray-500 text-center py-2">
                                +{pendingTasks.length - 100} tarea{pendingTasks.length - 100 > 1 ? 's' : ''} más
                            </div>
                        )
                    }

                    {/* In Progress Section */}
                    {inProgressTasks.length > 0 && (
                        <div className="pt-4 mt-2">
                            <h4 className="text-sm font-semibold mb-3 text-blue-700 flex items-center gap-2">
                                <span className="bg-blue-100 p-1 rounded-full text-xs">🚀</span>
                                En Progreso ({inProgressTasks.length})
                            </h4>
                            <div className="space-y-3">
                                {inProgressTasks.map((task, index) => (
                                    <div
                                        key={task.id || `prog-${index}`}
                                        className="p-3 rounded-lg border border-blue-200 bg-blue-50/50"
                                    >
                                        <div className="flex items-start justify-between mb-2">
                                            <div className="flex items-center gap-2 flex-1">
                                                <span className="text-xl opacity-70">{categoryIcons[task.category] || '📋'}</span>
                                                <div className="flex-1">
                                                    <div className="font-semibold text-sm text-gray-800">{task.title}</div>
                                                    <div className="text-xs text-gray-600 mt-0.5">{task.products.length} productos</div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Actions */}
                                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-blue-100/50">
                                            <div className="text-xs text-blue-600 font-medium">
                                                En curso...
                                            </div>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="h-7 text-xs border-blue-200 hover:bg-blue-100 text-blue-700"
                                                disabled={processingId === task.id}
                                                onClick={() => handleComplete(task.id)}
                                            >
                                                {processingId === task.id ? '...' : (
                                                    <>
                                                        <CheckCircle2 className="h-3 w-3 mr-1" />
                                                        Completar
                                                    </>
                                                )}
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div >

                {/* Actions */}
                < div className="mt-4 pt-4 border-t flex gap-2" >
                    <Button
                        variant="default"
                        size="sm"
                        className="flex-1"
                        onClick={() => navigate('/operational-tasks')}
                    >
                        Ver Todas las Tareas
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate('/operational-tasks')}
                    >
                        <CheckCircle2 className="h-4 w-4 mr-1" />
                        Gestionar
                    </Button>
                </div >
            </CardContent >
        </Card >
    );
}

export default OperationalTasksCard;
