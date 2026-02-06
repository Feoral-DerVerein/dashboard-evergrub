import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, TrendingUp, PiggyBank, Leaf, Trash2 } from "lucide-react";

interface MoneyCardData {
    period: string;
    totalSaved: number;
    donatedKg: number;
    liquidatedEur: number;
    wasteSavingsEur: number;
}

export const ChatMoneyCard = ({ data }: { data: MoneyCardData }) => {
    return (
        <Card className="w-full max-w-sm border-2 border-emerald-100 shadow-md bg-gradient-to-br from-white to-emerald-50/30">
            <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                    <Badge variant="outline" className="bg-emerald-100 text-emerald-800 border-emerald-200 px-3 py-1">
                        Resumen Fiscal
                    </Badge>
                    <span className="text-sm font-medium text-gray-500">{data.period}</span>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="text-center py-2">
                    <p className="text-sm text-gray-500 font-medium uppercase tracking-wide">Dinero "Salvado"</p>
                    <div className="flex items-center justify-center gap-2 text-4xl font-bold text-emerald-600 mt-1">
                        <PiggyBank className="h-8 w-8 text-emerald-500" />
                        {data.totalSaved.toLocaleString('es-ES')} €
                    </div>
                    <p className="text-xs text-emerald-600/80 mt-1">(Vía deducción Impuesto Sociedades)</p>
                </div>

                <div className="space-y-3 bg-white/60 p-4 rounded-xl border border-emerald-50">
                    <div className="flex justify-between items-center text-sm">
                        <div className="flex items-center gap-2 text-gray-700">
                            <span className="bg-pink-100 p-1.5 rounded-full"><TrendingUp className="h-3.5 w-3.5 text-pink-600" /></span>
                            Donado (Plan B)
                        </div>
                        <span className="font-semibold">{data.donatedKg} kg</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                        <div className="flex items-center gap-2 text-gray-700">
                            <span className="bg-blue-100 p-1.5 rounded-full"><TrendingUp className="h-3.5 w-3.5 text-blue-600 rotate-180" /></span>
                            Liquidado (Flash)
                        </div>
                        <span className="font-semibold">{data.liquidatedEur} €</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                        <div className="flex items-center gap-2 text-gray-700">
                            <span className="bg-gray-100 p-1.5 rounded-full"><Trash2 className="h-3.5 w-3.5 text-gray-600" /></span>
                            Gestión Residuos
                        </div>
                        <span className="font-semibold text-emerald-600">+{data.wasteSavingsEur} €</span>
                    </div>
                </div>
            </CardContent>
            <CardFooter>
                <Button variant="outline" className="w-full border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800" onClick={() => window.open('#', '_blank')}>
                    <Download className="h-4 w-4 mr-2" />
                    Ver Informe Detallado PDF
                </Button>
            </CardFooter>
        </Card>
    );
};
