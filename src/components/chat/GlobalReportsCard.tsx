import React, { useState } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    FileText, Download, Recycle, Heart, ShieldCheck,
    Database, BrainCircuit, Loader2, AlertTriangle, FileBarChart2
} from "lucide-react";
import { toast } from "sonner";
import { useGenerarPDF } from "../reports/useGenerarPDF";
import TrazabilidadPDF from "../reports/TrazabilidadPDF";
import MermaPDF from "../reports/MermaPDF";
import CertificadoDonacionPDF from "../reports/CertificadoDonacionPDF";
import PlanPrevencionPDF from "../reports/PlanPrevencionPDF";
import GDPRLogPDF from "../reports/GDPRLogPDF";
import AIWasteImpactPDF from "../reports/AIWasteImpactPDF";
import { useAuth } from "@/context/AuthContext";
import { useTranslation } from "react-i18next";
import {
    fetchTrazabilidadData,
    fetchMermaData,
    fetchCertificadoData,
    fetchPlanPrevencionData,
    fetchAIImpactData,
    fetchGDPRData,
} from "@/services/reportDataService";

interface ReportType {
    id: string;
    title: string;
    description: string;
    icon: React.ElementType;
    color: string;
    bgColor: string;
    legalReference?: string;
    recommended?: boolean;
    frequency?: string;
}

export function GlobalReportsCard() {
    const { t } = useTranslation();
    const { user } = useAuth();
    const { generarYDescargar } = useGenerarPDF();
    const [generatingId, setGeneratingId] = useState<string | null>(null);

    const reportTypes: ReportType[] = [
        {
            id: 'traceability',
            title: t('reports.items.traceability.title', 'Trazabilidad Alimentaria (Lotes)'),
            description: t('reports.items.traceability.description', 'Informe detallado por lote con origen, movimientos y destino final. Obligatorio por Sanidad.'),
            icon: FileText,
            color: 'text-blue-600',
            bgColor: 'bg-blue-50',
            legalReference: t('reports.items.traceability.legalReference', 'Reg. (CE) 178/2002'),
            frequency: t('reports.items.traceability.frequency', 'A demanda'),
        },
        {
            id: 'waste_monthly',
            title: t('reports.items.waste_monthly.title', 'Merma y Gestión de Residuos'),
            description: t('reports.items.waste_monthly.description', 'Volumen, valor y justificación de mermas. Incluye jerarquía de gestión aplicada.'),
            icon: Recycle,
            color: 'text-orange-600',
            bgColor: 'bg-orange-50',
            legalReference: t('reports.items.waste_monthly.legalReference', 'Ley 7/2022 Residuos'),
            frequency: t('reports.items.waste_monthly.frequency', 'Mensual'),
        },
        {
            id: 'donation_certificate',
            title: t('reports.items.donation_certificate.title', 'Certificado de Donación'),
            description: t('reports.items.donation_certificate.description', 'Documento fiscal para deducciones. Incluye desglose por entidad, valor y CO2 evitado.'),
            icon: Heart,
            color: 'text-pink-600',
            bgColor: 'bg-pink-50',
            legalReference: t('reports.items.donation_certificate.legalReference', 'Ley Desperdicio 2024'),
            frequency: t('reports.items.donation_certificate.frequency', 'Anual/Trimestral'),
        },
        {
            id: 'prevention_plan',
            title: t('reports.items.prevention_plan.title', 'Plan de Prevención (Impacto)'),
            description: t('reports.items.prevention_plan.description', 'Análisis de reducción de merma vs periodo anterior. Clave para cumplimiento normativo.'),
            icon: ShieldCheck,
            color: 'text-emerald-600',
            bgColor: 'bg-emerald-50',
            recommended: true,
            frequency: t('reports.items.prevention_plan.frequency', 'Trimestral'),
        },
        {
            id: 'gdpr_log',
            title: t('reports.items.gdpr_log.title', 'Registro de Accesos Datos (GDPR)'),
            description: t('reports.items.gdpr_log.description', 'Log de actividad y accesos a datos sensibles para cumplimiento de privacidad.'),
            icon: Database,
            color: 'text-slate-600',
            bgColor: 'bg-slate-50',
            legalReference: t('reports.items.gdpr_log.legalReference', 'Reg. (UE) 2016/679'),
            frequency: t('reports.items.gdpr_log.frequency', 'A demanda'),
        },
        {
            id: 'ai_impact',
            title: t('reports.items.ai_impact.title', 'AI Waste Impact Report'),
            description: t('reports.items.ai_impact.description', 'Informe estratégico de valor protegido, ROI y acciones automáticas de la IA.'),
            icon: BrainCircuit,
            color: 'text-purple-600',
            bgColor: 'bg-purple-50',
            recommended: true,
            frequency: t('reports.items.ai_impact.frequency', 'Mensual'),
        },
    ];

    const handleGenerate = async (reportId: string) => {
        if (!user?.uid) {
            toast.error('Debes estar autenticado para generar informes.');
            return;
        }
        setGeneratingId(reportId);
        const fetchToastId = toast.loading('Obteniendo datos en tiempo real...');

        try {
            switch (reportId) {
                case 'traceability': {
                    const data = await fetchTrazabilidadData(user.uid);
                    toast.dismiss(fetchToastId);
                    await generarYDescargar(TrazabilidadPDF, 'Informe_Trazabilidad_Negentropy', data);
                    break;
                }
                case 'waste_monthly': {
                    const data = await fetchMermaData(user.uid);
                    toast.dismiss(fetchToastId);
                    await generarYDescargar(MermaPDF, 'Informe_Merma_Mensual', data);
                    break;
                }
                case 'donation_certificate': {
                    const data = await fetchCertificadoData(user.uid);
                    toast.dismiss(fetchToastId);
                    await generarYDescargar(CertificadoDonacionPDF, 'Certificado_Donacion_Negentropy', data);
                    break;
                }
                case 'prevention_plan': {
                    const data = await fetchPlanPrevencionData(user.uid);
                    toast.dismiss(fetchToastId);
                    await generarYDescargar(PlanPrevencionPDF, 'Plan_Prevencion_Trimestral', data);
                    break;
                }
                case 'gdpr_log': {
                    const data = await fetchGDPRData(user.uid);
                    toast.dismiss(fetchToastId);
                    await generarYDescargar(GDPRLogPDF, 'Registro_Accesos_GDPR', data);
                    break;
                }
                case 'ai_impact': {
                    const data = await fetchAIImpactData(user.uid);
                    toast.dismiss(fetchToastId);
                    await generarYDescargar(AIWasteImpactPDF, 'AI_Waste_Impact_Report', data);
                    break;
                }
                default:
                    toast.dismiss(fetchToastId);
                    toast.info(t('reports.not_available', 'Este informe estará disponible próximamente.'));
                    break;
            }
        } catch (error) {
            console.error('Error generating report:', error);
            toast.dismiss(fetchToastId);
            toast.error(t('reports.error', 'Error al generar el PDF'));
        } finally {
            setGeneratingId(null);
        }
    };

    return (
        <div className="w-full max-w-3xl mx-auto space-y-4 font-sans animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Header Card */}
            <Card className="border-slate-200 shadow-sm bg-white overflow-hidden">
                <div className="bg-slate-50 border-b border-slate-100 px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-indigo-100 text-indigo-700 rounded-lg">
                            <FileBarChart2 className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="font-bold text-slate-800 text-lg">
                                {t('reports.title', 'Centro de Informes y Cumplimiento')}
                            </h3>
                            <p className="text-xs text-slate-500 font-medium">
                                {t('reports.subtitle', 'Generación automática de documentación normativa y estratégica')}
                            </p>
                        </div>
                    </div>
                </div>
            </Card>

            {/* Reports Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {reportTypes.map((report) => (
                    <Card
                        key={report.id}
                        className="border-slate-200 shadow-sm hover:shadow-md transition-shadow duration-200 bg-white group"
                    >
                        <CardContent className="p-4">
                            <div className="flex items-start justify-between mb-3">
                                <div className={`p-2 rounded-lg ${report.bgColor} ${report.color} transition-colors`}>
                                    <report.icon className="w-5 h-5" />
                                </div>
                                <div className="flex flex-col items-end gap-1">
                                    {report.recommended && (
                                        <Badge
                                            variant="secondary"
                                            className="bg-indigo-50 text-indigo-600 border-indigo-100 text-[10px] px-1.5 h-5"
                                        >
                                            {t('reports.recommended', 'Recomendado')}
                                        </Badge>
                                    )}
                                    {report.frequency && (
                                        <span className="text-[10px] text-slate-400 font-medium bg-slate-50 px-2 py-0.5 rounded-full border border-slate-100">
                                            {report.frequency}
                                        </span>
                                    )}
                                </div>
                            </div>

                            <h4 className="font-bold text-slate-800 text-sm mb-1 group-hover:text-indigo-600 transition-colors">
                                {report.title}
                            </h4>
                            <p className="text-xs text-slate-500 leading-relaxed min-h-[40px] mb-3">
                                {report.description}
                            </p>

                            {report.legalReference && (
                                <div className="flex items-center gap-1.5 mb-4 bg-slate-50 p-1.5 rounded text-[10px] text-slate-500 border border-slate-100/50">
                                    <AlertTriangle className="w-3 h-3 text-amber-500 flex-shrink-0" />
                                    <span className="truncate max-w-[200px]" title={report.legalReference}>
                                        {t('reports.norm', 'Norma')}: {report.legalReference}
                                    </span>
                                </div>
                            )}

                            <Button
                                className="w-full h-9 text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-slate-900 shadow-sm"
                                variant="outline"
                                onClick={() => handleGenerate(report.id)}
                                disabled={generatingId !== null}
                            >
                                {generatingId === report.id ? (
                                    <>
                                        <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />
                                        {t('reports.generating', 'Generando...')}
                                    </>
                                ) : (
                                    <>
                                        <Download className="w-3.5 h-3.5 mr-2 text-slate-400 group-hover:text-indigo-500 transition-colors" />
                                        {t('reports.download', 'Informe')}
                                    </>
                                )}
                            </Button>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <p className="text-center text-[10px] text-slate-400 pt-2">
                {t('reports.disclaimer', 'Los informes generados cumplen con la normativa vigente local y europea (GDPR, Ley Residuos).')}
            </p>
        </div>
    );
}

export default GlobalReportsCard;
