import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertCircle, AlertTriangle, Info, X } from "lucide-react";

interface Alert {
    id?: string;
    severity: 'HIGH' | 'MEDIUM' | 'LOW';
    title: string;
    description: string;
    timestamp?: string;
    actionLabel?: string;
}

type AlertsData = Alert[];

export const ChatAlertsCard = ({ data }: { data: AlertsData }) => {
    const getSeverityIcon = (severity: string) => {
        switch (severity) {
            case 'HIGH': return <AlertCircle className="h-4 w-4" />;
            case 'MEDIUM': return <AlertTriangle className="h-4 w-4" />;
            default: return <Info className="h-4 w-4" />;
        }
    };

    const getSeverityColor = (severity: string) => {
        switch (severity) {
            case 'HIGH': return 'bg-red-50 text-red-700 border-red-200';
            case 'MEDIUM': return 'bg-orange-50 text-orange-700 border-orange-200';
            default: return 'bg-blue-50 text-blue-700 border-blue-200';
        }
    };

    const getSeverityBg = (severity: string) => {
        switch (severity) {
            case 'HIGH': return 'bg-red-50/50 border-red-100';
            case 'MEDIUM': return 'bg-orange-50/50 border-orange-100';
            default: return 'bg-blue-50/50 border-blue-100';
        }
    };

    return (
        <Card className="w-full max-w-sm border-2 border-amber-100 shadow-md bg-gradient-to-br from-white to-amber-50/30">
            <div className="h-1.5 w-full bg-gradient-to-r from-red-500 via-orange-500 to-yellow-500" />
            <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="bg-amber-50 p-1.5 rounded-lg">
                            <AlertCircle className="h-4 w-4 text-amber-600" />
                        </div>
                        <CardTitle className="text-base text-gray-800">Alertas Activas</CardTitle>
                    </div>
                    <Badge variant="outline" className="bg-red-100 text-red-800 border-red-200">
                        {data.length} alertas
                    </Badge>
                </div>
            </CardHeader>
            <CardContent className="space-y-2">
                <div className="space-y-2 max-h-72 overflow-y-auto">
                    {data.map((alert, idx) => (
                        <div key={idx} className={`p-3 rounded-lg border ${getSeverityBg(alert.severity)}`}>
                            <div className="flex items-start justify-between mb-2">
                                <div className="flex items-start gap-2 flex-1">
                                    <Badge variant="outline" className={`${getSeverityColor(alert.severity)} flex items-center gap-1`}>
                                        {getSeverityIcon(alert.severity)}
                                        {alert.severity}
                                    </Badge>
                                    <div className="flex-1">
                                        <p className="text-sm font-semibold text-gray-800">{alert.title}</p>
                                    </div>
                                </div>
                            </div>

                            <p className="text-xs text-gray-600 mb-2">{alert.description}</p>

                            <div className="flex items-center justify-between">
                                {alert.timestamp && (
                                    <span className="text-xs text-gray-500">{alert.timestamp}</span>
                                )}
                                {alert.actionLabel && (
                                    <Button variant="outline" size="sm" className="text-xs h-7">
                                        {alert.actionLabel}
                                    </Button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>

                {data.length === 0 && (
                    <div className="text-center py-6 text-gray-500">
                        <Info className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                        <p className="text-sm">No hay alertas activas</p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
};
