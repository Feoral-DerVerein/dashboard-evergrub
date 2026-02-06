import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ShieldCheck, CheckCircle2, FileText, Send, Scale } from "lucide-react";

interface ComplianceData {
    lawReference: string; // e.g. "Ley 7/2022"
    isCovered: boolean;
    traceabilityActive: boolean;
    liabilityExemption: boolean;
    custodyTransferred?: boolean; // NEW
    gdprCompliant?: boolean; // NEW
}

export const ChatComplianceCard = ({ data, onGenerateCert, onSend }: { data: ComplianceData, onGenerateCert?: () => void, onSend?: () => void }) => {
    if (!data) return null;

    return (
        <Card className="w-full max-w-sm border border-slate-200 shadow-lg bg-white overflow-hidden">
            <div className="bg-slate-900 px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2 text-white">
                    <ShieldCheck className="h-5 w-5 text-emerald-400" />
                    <span className="font-semibold text-sm">Escudo Legal Activado</span>
                </div>
                <Badge variant="outline" className="text-xs border-slate-600 text-slate-400">
                    {data.lawReference || 'Ley 7/2022'}
                </Badge>
            </div>

            <CardHeader className="pb-2 pt-4">
                <CardTitle className="text-sm font-medium text-slate-500 uppercase tracking-wide">Estado Legal Hoy</CardTitle>
            </CardHeader>

            <CardContent className="space-y-4">
                <div className="space-y-3">
                    <div className="flex items-start gap-3">
                        <CheckCircle2 className={`h-5 w-5 ${data.traceabilityActive ? 'text-emerald-500 text-opacity-100' : 'text-gray-300'} mt-0.5`} />
                        <div>
                            <p className="text-sm font-semibold text-slate-800">Trazabilidad Ley 7/2022</p>
                            <p className="text-xs text-slate-500">Registrada en sistema y verificable.</p>
                        </div>
                    </div>
                    <div className="flex items-start gap-3">
                        <CheckCircle2 className={`h-5 w-5 ${data.custodyTransferred !== false ? 'text-emerald-500' : 'text-gray-300'} mt-0.5`} />
                        <div>
                            <p className="text-sm font-semibold text-slate-800">Custodia: Transferida y Firmada</p>
                            <p className="text-xs text-slate-500">Exención de responsabilidad activada.</p>
                        </div>
                    </div>
                    <div className="flex items-start gap-3">
                        <CheckCircle2 className={`h-5 w-5 ${data.gdprCompliant !== false ? 'text-emerald-500' : 'text-gray-300'} mt-0.5`} />
                        <div>
                            <p className="text-sm font-semibold text-slate-800">RGPD: Datos Encriptados y Seguros</p>
                            <p className="text-xs text-slate-500">Cumplimiento GDPR garantizado.</p>
                        </div>
                    </div>
                </div>

                <div className="border-t border-slate-100 mt-4 pt-4 space-y-2">
                    <Button
                        className="w-full justify-between bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-200"
                        onClick={onGenerateCert}
                    >
                        <span className="flex items-center gap-2">
                            <FileText className="h-4 w-4" />
                            Generar Certificado Legal + Fiscal
                        </span>
                    </Button>

                </div>
            </CardContent>
        </Card>
    );
};
