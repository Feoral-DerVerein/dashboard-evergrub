import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { AlertTriangle, CheckCircle, TrendingUp, AlertOctagon, Lightbulb, Activity } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';

export interface DiagnosisReport {
    faults: Array<{
        title: string;
        description: string;
        impact: 'High' | 'Medium' | 'Low';
    }>;
    improvements: Array<{
        title: string;
        description: string;
        priority: 'High' | 'Medium' | 'Low';
    }>;
    recommendations: Array<{
        title: string;
        measure: string;
        kpi: string;
        priority: 'High' | 'Medium' | 'Low';
    }>;
    score: number; // 0-100
}

interface AutoDiagnosisCardProps {
    data: DiagnosisReport;
}

export function AutoDiagnosisCard({ data }: AutoDiagnosisCardProps) {
    const getImpactColor = (impact: string) => {
        switch (impact) {
            case 'High': return 'text-red-500 bg-red-100 border-red-200';
            case 'Medium': return 'text-amber-500 bg-amber-100 border-amber-200';
            case 'Low': return 'text-blue-500 bg-blue-100 border-blue-200';
            default: return 'text-gray-500';
        }
    };

    const getPriorityBadge = (priority: string) => {
        switch (priority) {
            case 'High': return <Badge variant="destructive">Alta Prioridad</Badge>;
            case 'Medium': return <Badge variant="secondary" className="bg-amber-100 text-amber-800">Media</Badge>;
            case 'Low': return <Badge variant="outline">Baja</Badge>;
            default: return null;
        }
    };

    return (
        <Card className="w-full max-w-2xl border-l-4 border-l-primary shadow-md">
            <CardHeader className="bg-muted/10 pb-4">
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle className="flex items-center gap-2 text-xl text-primary">
                            <Activity className="h-6 w-6" />
                            Auto-Diagnóstico Operativo
                        </CardTitle>
                        <CardDescription>
                            Análisis automático de operaciones, inventario y eficiencia.
                        </CardDescription>
                    </div>
                    <div className="text-right">
                        <span className="text-3xl font-bold font-mono">{data.score}/100</span>
                        <p className="text-xs text-muted-foreground uppercase tracking-wider">Salud Operativa</p>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="p-0">
                <ScrollArea className="h-[500px] w-full p-4">
                    <Accordion type="single" collapsible defaultValue="faults" className="space-y-4">

                        {/* SECCION A: FALLOS DETECTADOS */}
                        <AccordionItem value="faults" className="border rounded-lg px-2 shadow-sm bg-red-50/30">
                            <AccordionTrigger className="hover:no-underline py-3">
                                <div className="flex items-center gap-2">
                                    <AlertOctagon className="h-5 w-5 text-red-500" />
                                    <span className="font-semibold text-red-900">A) Fallos Detectados ({data.faults.length})</span>
                                </div>
                            </AccordionTrigger>
                            <AccordionContent className="pt-2 pb-4 space-y-3">
                                {data.faults.map((fault, idx) => (
                                    <div key={idx} className="flex gap-3 bg-white p-3 rounded-md border border-red-100 shadow-sm">
                                        <div className="mt-1">
                                            <AlertTriangle className="h-4 w-4 text-red-400" />
                                        </div>
                                        <div className="flex-1 space-y-1">
                                            <div className="flex justify-between items-center">
                                                <p className="font-medium text-red-950">{fault.title}</p>
                                                <span className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold ${getImpactColor(fault.impact)}`}>
                                                    {fault.impact.toUpperCase()}
                                                </span>
                                            </div>
                                            <p className="text-sm text-muted-foreground leading-relaxed">{fault.description}</p>
                                        </div>
                                    </div>
                                ))}
                                {data.faults.length === 0 && <p className="text-sm text-muted-foreground italic pl-8">No se detectaron fallos críticos.</p>}
                            </AccordionContent>
                        </AccordionItem>

                        {/* SECCION B: PUNTOS A MEJORAR */}
                        <AccordionItem value="improvements" className="border rounded-lg px-2 shadow-sm bg-amber-50/30">
                            <AccordionTrigger className="hover:no-underline py-3">
                                <div className="flex items-center gap-2">
                                    <TrendingUp className="h-5 w-5 text-amber-500" />
                                    <span className="font-semibold text-amber-900">B) Puntos a Mejorar ({data.improvements.length})</span>
                                </div>
                            </AccordionTrigger>
                            <AccordionContent className="pt-2 pb-4 space-y-3">
                                {data.improvements.map((imp, idx) => (
                                    <div key={idx} className="flex gap-3 bg-white p-3 rounded-md border border-amber-100 shadow-sm">
                                        <div className="flex-1">
                                            <div className="flex justify-between items-start mb-1">
                                                <p className="font-medium text-amber-950">{imp.title}</p>
                                                {getPriorityBadge(imp.priority)}
                                            </div>
                                            <p className="text-sm text-muted-foreground">{imp.description}</p>
                                        </div>
                                    </div>
                                ))}
                            </AccordionContent>
                        </AccordionItem>

                        {/* SECCION C: MEDIDAS RECOMENDADAS */}
                        <AccordionItem value="recommendations" className="border rounded-lg px-2 shadow-sm bg-blue-50/30">
                            <AccordionTrigger className="hover:no-underline py-3">
                                <div className="flex items-center gap-2">
                                    <Lightbulb className="h-5 w-5 text-blue-500" />
                                    <span className="font-semibold text-blue-900">C) Medidas Recomendadas ({data.recommendations.length})</span>
                                </div>
                            </AccordionTrigger>
                            <AccordionContent className="pt-2 pb-4 space-y-3">
                                {data.recommendations.map((rec, idx) => (
                                    <div key={idx} className="bg-white p-3 rounded-md border border-blue-100 shadow-sm">
                                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 mb-2">
                                            <div className="flex items-center gap-2">
                                                <CheckCircle className="h-4 w-4 text-blue-400" />
                                                <span className="font-medium text-blue-950">{rec.title}</span>
                                            </div>
                                            {getPriorityBadge(rec.priority)}
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm mt-3 bg-slate-50 p-2 rounded">
                                            <div>
                                                <span className="font-semibold text-xs text-slate-500 uppercase">Medida Concreta</span>
                                                <p className="text-slate-700">{rec.measure}</p>
                                            </div>
                                            <div>
                                                <span className="font-semibold text-xs text-slate-500 uppercase">KPI DE ÉXITO</span>
                                                <p className="text-slate-700 font-medium">{rec.kpi}</p>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </AccordionContent>
                        </AccordionItem>

                    </Accordion>
                </ScrollArea>
            </CardContent>
        </Card>
    );
}

// Default mock for preview
export const mockDiagnosisReport: DiagnosisReport = {
    score: 78,
    faults: [
        { title: 'Exceso de stock en perecederos', description: 'Se detectaron 15 SKUs de categoría "Lácteos" con cobertura > 20 días.', impact: 'High' }
    ],
    improvements: [
        { title: 'Sincronización con Marketplace', description: 'Solo el 12% del inventario próximo a caducar está publicado.', priority: 'High' }
    ],
    recommendations: [
        { title: 'Activar Ofertas Flash Automáticas', measure: 'Configurar regla: 30% descuento a falta de 4 días.', kpi: 'Reducción merma -15%', priority: 'High' }
    ]
};
