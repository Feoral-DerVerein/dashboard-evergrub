
import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, FileText, Plus, Download, AlertTriangle, ShieldCheck, Search, FileWarning } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ChatSplitLayout } from "@/components/layout/ChatSplitLayout";
import { useTranslation } from "react-i18next";

const LegalCompliance = () => {
    const { user } = useAuth();
    const { t } = useTranslation();
    const [documents, setDocuments] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [isGenerateOpen, setIsGenerateOpen] = useState(false);

    useEffect(() => {
        if (user) {
            fetchDocuments();
        }
    }, [user]);

    const fetchDocuments = async () => {
        try {
            const { complianceService } = await import('@/services/complianceService');
            if (!user?.uid) return;
            const data = await complianceService.getDocuments(user.uid);
            setDocuments(data);
        } catch (error) {
            console.error("Error fetching documents:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleGeneratePlan = async () => {
        try {
            const { complianceService } = await import('@/services/complianceService');
            if (!user?.uid) return;
            await complianceService.generatePlan(user.uid);

            toast.success(t("legal_page.generate_plan_dialog_title"), {
                description: t("legal_page.generate_plan_dialog_desc")
            });
            setIsGenerateOpen(false);
            fetchDocuments();
        } catch (error) {
            console.error("Error generating plan:", error);
            toast.error(t("legal_page.generate_plan_btn"));
        }
    };

    return (
        <ChatSplitLayout>
            <div className="p-8 space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto">
                <div className="bg-white rounded-xl shadow-sm w-full">
                    <header className="px-6 pt-8 pb-6 sticky top-0 bg-white z-10 border-b rounded-t-xl">
                        <div className="flex items-center mb-1">
                            <Link to="/dashboard" className="mr-2">
                                <ArrowLeft className="h-5 w-5" />
                            </Link>
                            <h1 className="text-xl font-semibold">{t("legal_page.title")}</h1>
                        </div>
                    </header>

                    <main className="px-6 py-4 space-y-6">
                        {/* Risk Score & Alerts Section */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <Card className="bg-orange-50 border-orange-200">
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-lg flex items-center gap-2 text-orange-800">
                                        <AlertTriangle className="h-5 w-5" />
                                        {t("legal_page.risk_score_title")}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-3xl font-bold text-orange-700">{t("legal_page.risk_score_value")}</div>
                                    <p className="text-sm text-orange-600 mt-1">{t("legal_page.risk_fines")}</p>
                                    <div className="mt-4 text-xs text-orange-800 font-medium">
                                        {t("legal_page.risk_reason")}
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="md:col-span-2">
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-lg flex items-center gap-2">
                                        <FileWarning className="h-5 w-5 text-red-500" />
                                        {t("legal_page.alerts_title")}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-3">
                                        <div className="flex items-start gap-3 p-3 bg-red-50 rounded-lg border border-red-100">
                                            <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5" />
                                            <div>
                                                <h4 className="font-medium text-red-900">{t("legal_page.alert_quota_title")}</h4>
                                                <p className="text-sm text-red-700">{t("legal_page.alert_quota_desc")}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-start gap-3 p-3 bg-yellow-50 rounded-lg border border-yellow-100">
                                            <FileText className="h-5 w-5 text-yellow-600 mt-0.5" />
                                            <div>
                                                <h4 className="font-medium text-yellow-900">{t("legal_page.alert_audit_title")}</h4>
                                                <p className="text-sm text-yellow-700">{t("legal_page.alert_audit_desc")}</p>
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        <div className="flex justify-between items-center">
                            <div>
                                <h2 className="text-lg font-medium">{t("legal_page.documents_title")}</h2>
                                <p className="text-sm text-gray-500">{t("legal_page.documents_desc")}</p>
                            </div>
                            <Dialog open={isGenerateOpen} onOpenChange={setIsGenerateOpen}>
                                <DialogTrigger asChild>
                                    <Button>
                                        <Plus className="mr-2 h-4 w-4" /> {t("legal_page.generate_plan_btn")}
                                    </Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>{t("legal_page.generate_plan_dialog_title")}</DialogTitle>
                                    </DialogHeader>
                                    <div className="space-y-4 py-4">
                                        <p className="text-sm text-gray-600">
                                            {t("legal_page.generate_plan_dialog_desc")}
                                        </p>
                                        <div className="flex justify-end gap-2">
                                            <Button variant="outline" onClick={() => setIsGenerateOpen(false)}>
                                                {t("legal_page.cancel")}
                                            </Button>
                                            <Button onClick={handleGeneratePlan}>
                                                {t("legal_page.generate")}
                                            </Button>
                                        </div>
                                    </div>
                                </DialogContent>
                            </Dialog>
                        </div>

                        <Card>
                            <CardContent className="p-0">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>{t("legal_page.table_type")}</TableHead>
                                            <TableHead>{t("legal_page.table_period")}</TableHead>
                                            <TableHead>{t("legal_page.table_status")}</TableHead>
                                            <TableHead>{t("legal_page.table_date")}</TableHead>
                                            <TableHead className="text-right">{t("legal_page.table_actions")}</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {loading ? (
                                            <TableRow>
                                                <TableCell colSpan={5} className="text-center py-4">{t("legal_page.table_loading")}</TableCell>
                                            </TableRow>
                                        ) : documents.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={5} className="text-center py-4 text-gray-500">{t("legal_page.table_empty")}</TableCell>
                                            </TableRow>
                                        ) : (
                                            documents.map((doc) => (
                                                <TableRow key={doc.id}>
                                                    <TableCell className="font-medium capitalize">
                                                        {doc.document_type.replace('_', ' ')}
                                                    </TableCell>
                                                    <TableCell>
                                                        {doc.period_start ? `${new Date(doc.period_start).toLocaleDateString()} - ${new Date(doc.period_end).toLocaleDateString()}` : '-'}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge variant={doc.status === 'ready' ? 'default' : 'secondary'}>
                                                            {doc.status}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell>{new Date(doc.generated_at).toLocaleDateString()}</TableCell>
                                                    <TableCell className="text-right">
                                                        <Button variant="ghost" size="sm" disabled={doc.status !== 'ready'}>
                                                            <Download className="h-4 w-4" />
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>

                        {/* Traceability Section */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Search className="h-5 w-5 text-blue-600" />
                                    {t("legal_page.traceability_title")}
                                </CardTitle>
                                <CardDescription>{t("legal_page.traceability_desc")}</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between p-3 bg-gray-50 rounded border">
                                        <div className="flex items-center gap-3">
                                            <Badge variant="outline">BATCH-2024-001</Badge>
                                            <span className="font-medium">{t("legal_page.sample_batch")}</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-sm">
                                            <span className="text-green-600">{t("legal_page.sample_sold")}</span>
                                            <span className="text-gray-300">|</span>
                                            <span className="text-pink-600">{t("legal_page.sample_donated")}</span>
                                            <span className="text-gray-300">|</span>
                                            <span className="text-red-600">{t("legal_page.sample_waste")}</span>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </main>

                </div>
            </div>
        </ChatSplitLayout>
    );
};

export default LegalCompliance;
