import { useRef, useEffect, useState } from "react";
import { HelpTooltip } from "@/components/dashboard/HelpTooltip";

import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { BottomNav } from "@/components/Dashboard";
import {
    Check, Clock, Download, ExternalLink, Filter, HelpCircle, LayoutDashboard,
    MoreHorizontal, Plus, Search, Trash2, Upload, AlertCircle, Calendar, MapPin, Scale, Leaf, Truck, X,
    ChevronDown, ChevronUp, FileText, AlertTriangle, ArrowRight, Wallet, Settings, Shield,
    CornerDownRight, CheckCircle2, Factory, Archive, ArrowLeft, ShieldCheck, FileWarning, Heart, FileCheck
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { useDonations } from "@/hooks/useDonations";
import { RegisterNgoDialog } from "@/components/RegisterNgoDialog";
import { DonationDialog } from "@/components/inventory/DonationDialog";
import { complianceService, WasteEntry } from "@/services/complianceService";
import { inventoryProductsService, InventoryProduct } from "@/services/inventoryProductsService";
import { squareService } from "@/services/squareService";
import { collection, query, limit, getDocs, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ComplianceReportDialog } from "@/components/compliance/ComplianceReportDialog";
import { useTranslation } from "react-i18next";
import { Model182Dialog } from "@/components/compliance/Model182Dialog";
import { ComplianceDocumentGenerator } from "@/components/compliance/ComplianceDocumentGenerator";


const donationFormSchema = z.object({
    product_id: z.string().optional(),
    quantity: z.string().min(1, "La cantidad es requerida"),
    pickup_time: z.string().optional(),
    observations: z.string().optional(),
});

type DonationFormData = z.infer<typeof donationFormSchema>;

const ComplianceHub = () => {
    const { t } = useTranslation();
    const [searchParams] = useSearchParams();
    const initialTab = searchParams.get('tab') || 'overview';
    // --- Legal Compliance State & Logic ---
    const { user } = useAuth();
    const [documents, setDocuments] = useState<any[]>([]);
    const [loadingDocs, setLoadingDocs] = useState(true);
    const [isGenerateOpen, setIsGenerateOpen] = useState(false);
    // New state for Model 182 Dialog
    const [isModel182Open, setIsModel182Open] = useState(false);

    const [isGeneratorOpen, setIsGeneratorOpen] = useState(false);
    const [generatorType, setGeneratorType] = useState('donation_register');
    const [reportDonation, setReportDonation] = useState<any>(null); // Track single donation report

    const [isArchiveOpen, setIsArchiveOpen] = useState(false); // Archive view state
    const [isMonthlyReportOpen, setIsMonthlyReportOpen] = useState(false);

    // Waste Register Logic
    // Search Filter State
    const [wasteSearchQuery, setWasteSearchQuery] = useState("");
    const [wasteEntries, setWasteEntries] = useState<any[]>([]);
    const [inventoryProducts, setInventoryProducts] = useState<InventoryProduct[]>([]);
    const [wasteForm, setWasteForm] = useState({
        date: new Date().toISOString().split('T')[0],
        productId: "", // New field for stock sync
        product: "",
        kg: "",
        reason: "",
        destination: ""
    });

    useEffect(() => {
        const loadData = async () => {
            if (user?.uid) {
                const [wEntries, iProducts] = await Promise.all([
                    complianceService.getWasteEntries(user.uid),
                    inventoryProductsService.getInventoryProducts(user.uid)
                ]);
                setWasteEntries(wEntries);
                setInventoryProducts(iProducts);
            }
        };
        loadData();
    }, [user?.uid]);

    const handleAddWaste = async () => {
        if (!wasteForm.product || !wasteForm.kg || !wasteForm.reason || !wasteForm.destination) {
            toast.error("Por favor completa todos los campos");
            return;
        }

        if (!user?.uid) return;

        try {
            // 1. Deduct Stock ALWAYS (any waste reduces inventory)
            const quantity = parseFloat(wasteForm.kg);
            if (wasteForm.productId && !isNaN(quantity)) {
                // Local Update - Descuenta del inventario local
                await inventoryProductsService.updateStock(wasteForm.productId, -quantity);

                // Square POS Sync (if connected)
                const q = query(collection(db, 'square_connections'), where("tenant_id", "==", user.uid), limit(1));
                const snapshot = await getDocs(q);
                if (!snapshot.empty) {
                    const creds = snapshot.docs[0].data();
                    if (creds.connection_status === 'connected') {
                        const product = inventoryProducts.find(p => p.id === wasteForm.productId);
                        if (product) {
                            await squareService.adjustInventory(
                                {
                                    application_id: creds.square_app_id || 'sandbox-sq0idb-mock',
                                    access_token: creds.access_token,
                                    location_id: creds.location_id
                                },
                                product.product_id,
                                -quantity
                            );
                        }
                    }
                }
            }

            const newEntry = {
                tenant_id: user.uid,
                date: wasteForm.date,
                product: wasteForm.product,
                kg: wasteForm.kg,
                reason: wasteForm.reason,
                destination: wasteForm.destination,
            };

            await complianceService.addWasteEntry(newEntry);

            // Refresh list
            const updatedEntries = await complianceService.getWasteEntries(user.uid);
            setWasteEntries(updatedEntries);

            // Refresh products
            const updatedProducts = await inventoryProductsService.getInventoryProducts(user.uid);
            setInventoryProducts(updatedProducts);

            setWasteForm({ ...wasteForm, productId: "", product: "", kg: "", reason: "", destination: "" });
            toast.success("Entrada registrada y guardada");
        } catch (error) {
            console.error(error);
            toast.error("Error al guardar la entrada");
        }
    };

    const getDestinationBadge = (dest: string) => {
        switch (dest) {
            case 'biogas': return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">Transformación (Zumos)</Badge>;
            case 'animal_feed': return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Alimentación Animal</Badge>;
            case 'compost': return <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">Compostaje</Badge>;
            case 'donation': return <Badge variant="outline" className="bg-pink-50 text-pink-700 border-pink-200">Donación</Badge>;
            default: return <Badge variant="outline" className="text-gray-600">Gestor de Residuos</Badge>;
        }
    };


    const openGenerator = (type: string) => {
        setGeneratorType(type);
        setReportDonation(null); // Reset single mode
        setIsGeneratorOpen(true);
    };

    const handleSingleDownload = (donation: any) => {
        setGeneratorType('delivery_note');
        setReportDonation(donation);
        setIsGeneratorOpen(true);
    };

    const [selectedCandidate, setSelectedCandidate] = useState<any>(null);
    const [isDonationDialogOpen, setIsDonationDialogOpen] = useState(false);

    const handleOpenSchedule = (candidate: any) => {
        // Map candidate to product structure expected by DonationDialog
        const productForDialog = {
            id: candidate.product_id?.toString() || candidate.id?.toString(),
            name: candidate.name || candidate.product_name || "Producto sin nombre",
            category: "General", // Candidates might miss category, use default
            stock: candidate.quantity_available || 1,
            price: 5.00, // Default or fetch
            expirationDate: candidate.expiration_date
        };
        setSelectedCandidate(productForDialog);
        setIsDonationDialogOpen(true);
    };

    const downloadFile = async (url: string, filename: string) => {
        if (!url) {
            toast.error("URL no válida");
            return;
        }

        try {
            console.log(`🔵 Descargando archivo: ${filename} desde ${url}`);
            // Fetch the file as a blob to bypass some browser naming restrictions
            const response = await fetch(url);
            if (!response.ok) throw new Error('Network response was not ok');

            const blob = await response.blob();
            const blobUrl = URL.createObjectURL(blob);

            const link = document.createElement('a');
            link.href = blobUrl;
            link.setAttribute('download', filename);
            link.style.display = 'none';
            document.body.appendChild(link);
            link.click();

            setTimeout(() => {
                document.body.removeChild(link);
                URL.revokeObjectURL(blobUrl);
            }, 150);

            toast.success("Archivo descargado correctamente");
        } catch (error) {
            console.warn("⚠️ Error en descarga directa, usando fallback:", error);
            // Fallback for CORS or other issues
            window.open(url, '_blank');
            toast.info("Abriendo en nueva pestaña...");
        }
    };

    useEffect(() => {
        if (user) {
            fetchDocuments();
        }
    }, [user]);

    const fetchDocuments = async () => {
        try {
            if (!user?.uid) return;
            const data = await complianceService.getDocuments(user.uid);
            setDocuments(data);
        } catch (error) {
            console.error("Error fetching documents:", error);
        } finally {
            setLoadingDocs(false);
        }
    };

    const handleGeneratePlan = async () => {
        try {
            if (!user?.uid) return;
            await complianceService.generatePlan(user.uid);

            toast.success("Prevention Plan generation started", {
                description: "You will be notified when it is ready."
            });
            setIsGenerateOpen(false);
            fetchDocuments();
        } catch (error) {
            console.error("Error generating plan:", error);
            toast.error("Failed to start generation");
        }
    };

    // --- Donations State & Logic ---
    const {
        ngos,
        donations,
        donationCandidates,
        pendingProposals,
        loading: loadingDonations,
        createDonation,
        scheduleDonation,
        fetchDonationHistory,
        fetchPendingProposals,
        uploadEvidence,
        uploadAgreement,
        generateDocument: generateDonationDocument,
        archiveHistory,
        deleteHistory, // Ensure this is destructured
        archivedDonations,
        fetchArchivedHistory
    } = useDonations();

    // Combine pending and history for display
    const allDonations = [...pendingProposals, ...donations].sort((a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    // Upload Logic for Evidence
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [selectedDonationId, setSelectedDonationId] = useState<string | null>(null);

    // Upload Logic for Agreements
    const agreementInputRef = useRef<HTMLInputElement>(null);
    const [selectedNgoId, setSelectedNgoId] = useState<string | null>(null);

    const handleUploadClick = (id: string) => {
        setSelectedDonationId(id);
        fileInputRef.current?.click();
    };

    const handleAgreementUploadClick = (id: string) => {
        setSelectedNgoId(id);
        agreementInputRef.current?.click();
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file && selectedDonationId) {
            await uploadEvidence(selectedDonationId, file);
            if (fileInputRef.current) fileInputRef.current.value = "";
            setSelectedDonationId(null);
        }
    };

    const handleAgreementFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file && selectedNgoId) {
            await uploadAgreement(selectedNgoId, file);
            if (agreementInputRef.current) agreementInputRef.current.value = "";
            setSelectedNgoId(null);
        }
    };

    // Upload Logic for Waste Manager
    const wasteContractInputRef = useRef<HTMLInputElement>(null);
    const wasteCertificateInputRef = useRef<HTMLInputElement>(null);
    const [wasteContractUrl, setWasteContractUrl] = useState<string | null>(null);
    const [wasteCertificateUrl, setWasteCertificateUrl] = useState<string | null>(null);

    const handleWasteContractClick = () => {
        wasteContractInputRef.current?.click();
    };

    const handleWasteCertificateClick = () => {
        wasteCertificateInputRef.current?.click();
    };

    const handleWasteContractFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            // Mock upload
            await new Promise(resolve => setTimeout(resolve, 1000));
            setWasteContractUrl(URL.createObjectURL(file));
            toast.success("Contrato subido correctamente");
            if (wasteContractInputRef.current) wasteContractInputRef.current.value = "";
        }
    };

    const handleWasteCertificateFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            // Mock upload
            await new Promise(resolve => setTimeout(resolve, 1000));
            setWasteCertificateUrl(URL.createObjectURL(file));
            toast.success("Certificados subidos correctamente");
            if (wasteCertificateInputRef.current) wasteCertificateInputRef.current.value = "";
        }
    };

    // Training Logic
    const trainingProtocolInputRef = useRef<HTMLInputElement>(null);
    const trainingWasteInputRef = useRef<HTMLInputElement>(null);

    // Unified State for Training Sessions
    const [trainingSessions, setTrainingSessions] = useState<any[]>([]);

    useEffect(() => {
        if (user?.uid) {
            fetchTrainingSessions();
        }
    }, [user?.uid]);

    const fetchTrainingSessions = async () => {
        if (!user?.uid) return;
        const sessions = await complianceService.getTrainingSessions(user.uid);
        // Add existing UI state properties like isEditing if needed, or map it
        setTrainingSessions(sessions.map(s => ({ ...s, isEditing: false })));
    };

    // Handlers for Uploads
    const handleTrainingFileChange = async (e: React.ChangeEvent<HTMLInputElement>, sessionId: string) => {
        const file = e.target.files?.[0];
        if (file) {
            try {
                // Upload to Firebase Storage
                const { storageService } = await import('@/services/storageService');
                const url = await storageService.uploadTrainingEvidence(file, sessionId);

                // Update Firestore
                await complianceService.updateTrainingSession(sessionId, { evidence_url: url });

                // Update Local State
                setTrainingSessions(prev => prev.map(session =>
                    session.id === sessionId ? { ...session, evidence_url: url } : session
                ));

                toast.success("Acta de formación subida correctamente");
            } catch (error) {
                console.error("Upload failed", error);
                toast.error("Error al subir el archivo");
            } finally {
                // Reset inputs
                if (sessionId === 'protocol' && trainingProtocolInputRef.current) trainingProtocolInputRef.current.value = "";
                if (sessionId === 'waste' && trainingWasteInputRef.current) trainingWasteInputRef.current.value = "";
            }
        }
    };

    const handleTrainingUploadClick = (inputType: 'protocol' | 'waste') => {
        if (inputType === 'protocol') trainingProtocolInputRef.current?.click();
        else trainingWasteInputRef.current?.click();
    };

    // Handlers for Editing
    const toggleEditSession = (id: string) => {
        setTrainingSessions(prev => prev.map(s =>
            s.id === id ? { ...s, isEditing: !s.isEditing } : s
        ));
    };

    const updateSessionField = async (id: string, field: 'date' | 'attendees', value: string | number) => {
        // Optimistic update
        setTrainingSessions(prev => prev.map(s =>
            s.id === id ? { ...s, [field]: value } : s
        ));

        // Persist to DB
        try {
            await complianceService.updateTrainingSession(id, { [field]: value });
        } catch (error) {
            console.error("Failed to update session", error);
            // Revert or show toast on error
            toast.error("Error saving training record");
        }
    };

    // Refresh data when tab parameter changes to donations
    useEffect(() => {
        if (initialTab === 'donations') {
            fetchDonationHistory();
            fetchPendingProposals();
        }
    }, [initialTab]);

    const [selectedNgo, setSelectedNgo] = useState("");
    const [isRegisterNgoOpen, setIsRegisterNgoOpen] = useState(false);

    const form = useForm<DonationFormData>({
        resolver: zodResolver(donationFormSchema),
        defaultValues: {
            product_id: "",
            quantity: "",
            pickup_time: "",
            observations: "",
        },
    });

    const onDonationSubmit = async (data: DonationFormData) => {
        if (!selectedNgo) return;

        const success = await createDonation({
            product_id: data.product_id,
            quantity: parseFloat(data.quantity),
            ngo: selectedNgo,
            pickup_time: data.pickup_time,
            observations: data.observations,
        });

        if (success) {
            form.reset();
            setSelectedNgo("");
        }
    };

    const handleScheduleDonation = async (candidate: any) => {
        if (!selectedNgo) return;
        await scheduleDonation(candidate, selectedNgo);
    };

    // Metrics for Donations
    const thisMonthDonations = allDonations.filter((d) => {
        const donationDate = new Date(d.created_at);
        const now = new Date();
        return donationDate.getMonth() === now.getMonth() && donationDate.getFullYear() === now.getFullYear();
    });
    const totalKg = allDonations.reduce((sum, d) => sum + (d.kg || 0), 0);
    const totalValue = donations.reduce((sum, d) => sum + (d.value_eur || 0), 0);

    return (
        <div className="min-h-screen bg-gray-50 pb-20 md:pb-0">
            <div className="w-full mx-auto bg-white min-h-screen md:min-h-0 md:p-4">
                <header className="px-6 pt-8 pb-6 sticky top-0 bg-white z-10 border-b">
                    <div className="flex items-center mb-1">
                        <Link to="/dashboard" className="mr-2">
                            <ArrowLeft className="h-5 w-5" />
                        </Link>
                        <h1 className="text-xl font-semibold">{t('compliance_hub.title')}</h1>
                    </div>
                    <p className="text-sm text-gray-600 mt-1">
                        {t('compliance_hub.header_desc')}
                    </p>
                </header>

                <main className="px-6 py-4 grid grid-cols-1 lg:grid-cols-4 gap-6">
                    <div className="lg:col-span-3">
                        <Tabs defaultValue={initialTab} className="space-y-6">
                            <TabsList className="grid w-full grid-cols-2 md:grid-cols-5 h-auto">
                                <TabsTrigger value="overview">{t('compliance_hub.tabs.overview')}</TabsTrigger>
                                <TabsTrigger value="prevention">{t('compliance_hub.tabs.prevention')}</TabsTrigger>
                                <TabsTrigger value="donations">{t('compliance_hub.tabs.donations')}</TabsTrigger>
                                <TabsTrigger value="waste">{t('compliance_hub.tabs.waste')}</TabsTrigger>
                                <TabsTrigger value="training">{t('compliance_hub.tabs.training')}</TabsTrigger>
                            </TabsList>

                            {/* --- TAB 1: OVERVIEW (Resumen) --- */}
                            <TabsContent value="overview" className="space-y-6">
                                {/* Risk Score & Alerts Section */}
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <Card className="bg-orange-50 border-orange-200">
                                        <CardHeader className="pb-2">
                                            <CardTitle className="text-lg flex items-center gap-2 text-orange-800">
                                                <ShieldCheck className="h-5 w-5" />
                                                {t('compliance_hub.risk_score.title')}
                                                <HelpTooltip kpiName="Nivel de Cumplimiento" />
                                            </CardTitle>
                                        </CardHeader>
                                        <CardContent>
                                            <div className="text-3xl font-bold text-orange-700">{t('compliance_hub.risk_score.level')}</div>
                                            <p className="text-sm text-orange-600 mt-1">{t('compliance_hub.risk_score.attention_needed')}</p>
                                            <div className="mt-4 text-xs text-orange-800 font-medium">
                                                {t('compliance_hub.risk_score.missing_plan')}
                                            </div>
                                        </CardContent>
                                    </Card>

                                    <Card className="md:col-span-2">
                                        <CardHeader className="pb-2">
                                            <CardTitle className="text-lg flex items-center gap-2">
                                                <AlertTriangle className="h-5 w-5 text-red-500" />
                                                {t('compliance_hub.alerts.title')}
                                                <HelpTooltip kpiName="Alertas de Cumplimiento" />
                                            </CardTitle>
                                        </CardHeader>
                                        <CardContent>
                                            <div className="space-y-3">
                                                <div className="flex items-start gap-3 p-3 bg-red-50 rounded-lg border border-red-100">
                                                    <FileWarning className="h-5 w-5 text-red-600 mt-0.5" />
                                                    <div>
                                                        <h4 className="font-medium text-red-900">{t('compliance_hub.alerts.pending_plan_title')}</h4>
                                                        <p className="text-sm text-red-700">{t('compliance_hub.alerts.pending_plan_desc')}</p>
                                                    </div>
                                                </div>
                                                <div className="flex items-start gap-3 p-3 bg-yellow-50 rounded-lg border border-yellow-100">
                                                    <FileText className="h-5 w-5 text-yellow-600 mt-0.5" />
                                                    <div>
                                                        <h4 className="font-medium text-yellow-900">{t('compliance_hub.alerts.update_agreements_title')}</h4>
                                                        <p className="text-sm text-yellow-700">{t('compliance_hub.alerts.update_agreements_desc')}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                </div>

                                {/* Key Indicators Preview */}
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <Card>
                                        <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">{t('compliance_hub.kpi.donations_month')}</CardTitle></CardHeader>
                                        <CardContent><div className="text-2xl font-bold">{thisMonthDonations.length}</div></CardContent>
                                    </Card>
                                    <Card>
                                        <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">{t('compliance_hub.kpi.kg_recovered')}</CardTitle></CardHeader>
                                        <CardContent><div className="text-2xl font-bold">{totalKg.toFixed(1)} kg</div></CardContent>
                                    </Card>
                                    <Card>
                                        <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">{t('compliance_hub.kpi.waste_registered')}</CardTitle></CardHeader>
                                        <CardContent><div className="text-2xl font-bold">12.5 kg</div></CardContent>
                                    </Card>
                                </div>
                            </TabsContent>

                            {/* --- TAB 2: PREVENTION (Prevención y Procedimientos) --- */}
                            <TabsContent value="prevention" className="space-y-6">
                                <div className="flex justify-between items-center bg-blue-50 p-4 rounded-lg border border-blue-100">
                                    <div>
                                        <h2 className="text-lg font-semibold text-blue-900">{t('compliance_hub.prevention.title')}</h2>
                                        <p className="text-sm text-blue-700">{t('compliance_hub.prevention.subtitle')}</p>
                                    </div>
                                    <div className="flex gap-2">
                                        <Button
                                            className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800"
                                            onClick={() => openGenerator('prevention_plan')}
                                        >
                                            <FileText className="h-4 w-4 mr-2" />
                                            Plan de Prevención
                                        </Button>
                                        <Button
                                            className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800"
                                            onClick={() => setIsMonthlyReportOpen(true)}
                                        >
                                            <Download className="h-4 w-4 mr-2" />
                                            {t('compliance_hub.prevention.download_report')}
                                        </Button>
                                    </div>
                                </div>

                                {/* Saved Plans Table */}
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2">
                                            {t('compliance_hub.prevention.history_title')}
                                            <HelpTooltip kpiName="Historial de Planes" />
                                        </CardTitle>
                                        <CardDescription>{t('compliance_hub.prevention.history_desc')}</CardDescription>
                                    </CardHeader>
                                    <CardContent className="p-0">
                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead>{t('compliance_hub.prevention.table.document')}</TableHead>
                                                    <TableHead>{t('compliance_hub.prevention.table.period')}</TableHead>
                                                    <TableHead>{t('compliance_hub.prevention.table.status')}</TableHead>
                                                    <TableHead>{t('compliance_hub.prevention.table.generated_date')}</TableHead>
                                                    <TableHead className="text-right">{t('compliance_hub.prevention.table.actions')}</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {loadingDocs ? (
                                                    <TableRow><TableCell colSpan={5} className="text-center py-4">{t('compliance_hub.prevention.table.loading')}</TableCell></TableRow>
                                                ) : documents.length === 0 ? (
                                                    <TableRow><TableCell colSpan={5} className="text-center py-4 text-gray-500">{t('compliance_hub.prevention.table.empty')}</TableCell></TableRow>
                                                ) : (
                                                    documents.map((doc) => (
                                                        <TableRow key={doc.id}>
                                                            <TableCell className="font-medium capitalize">{doc.document_type.replace('_', ' ')}</TableCell>
                                                            <TableCell>{doc.period_start ? `${new Date(doc.period_start).toLocaleDateString()} - ${new Date(doc.period_end).toLocaleDateString()}` : '-'}</TableCell>
                                                            <TableCell><Badge variant={doc.status === 'ready' ? 'default' : 'secondary'}>{doc.status}</Badge></TableCell>
                                                            <TableCell>{new Date(doc.generated_at).toLocaleDateString()}</TableCell>
                                                            <TableCell className="text-right">
                                                                <Button
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    disabled={doc.status !== 'ready'}
                                                                    onClick={() => {
                                                                        const timestamp = new Date(doc.generated_at).toISOString().split('T')[0];
                                                                        const cleanType = doc.document_type.replace('_', ' ');
                                                                        const filename = `${cleanType}_${timestamp}.pdf`;
                                                                        downloadFile(doc.document_url, filename);
                                                                    }}
                                                                >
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


                            </TabsContent>

                            {/* --- TAB 3: DONATIONS (Gestión de Donaciones) --- */}
                            <TabsContent value="donations" className="space-y-6">
                                {/* Donation Sub-tabs could be implemented here, but stacking sections is fine for now */}

                                {/* Donation Agreements (Block 2) */}
                                <Card>
                                    <CardHeader className="pb-3">
                                        <div className="flex items-center justify-between">
                                            <CardTitle className="text-base flex items-center gap-2">
                                                <FileText className="h-4 w-4 text-blue-600" />
                                                {t('compliance_hub.donations.agreements_title')}
                                                <HelpTooltip kpiName="Convenios de Donación" />
                                            </CardTitle>
                                            <div className="flex gap-2">
                                                <Button variant="outline" size="sm" onClick={() => setIsRegisterNgoOpen(true)}>
                                                    {t('compliance_hub.donations.register_ngo') || "Registrar ONG"}
                                                </Button>

                                            </div>
                                        </div>
                                        <CardDescription>{t('compliance_hub.donations.contracts_desc')}</CardDescription>
                                    </CardHeader>
                                    <CardContent className="pt-0">
                                        <div className="space-y-2">
                                            {ngos.map(ngo => (
                                                <div key={ngo.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-md">
                                                    <div className="flex items-center gap-3">
                                                        <div className="bg-white p-2 rounded border"><Heart className="h-4 w-4 text-pink-500" /></div>
                                                        <div>
                                                            <div className="font-medium text-sm">{ngo.name}</div>
                                                            <div className="text-xs text-gray-500">{t('compliance_hub.donations.valid_until', { date: '31/12/2025' })}</div>
                                                        </div>
                                                    </div>
                                                    {ngo.agreement_url ? (
                                                        <Button variant="ghost" size="sm" className="text-blue-600 h-8" onClick={() => window.open(ngo.agreement_url, '_blank')}>
                                                            {t('compliance_hub.donations.view_agreement') || "Ver Convenio"}
                                                        </Button>
                                                    ) : (
                                                        <Button variant="outline" size="sm" className="h-8" onClick={() => handleAgreementUploadClick(ngo.id)}>
                                                            <Upload className="h-3 w-3 mr-2" /> {t('compliance_hub.donations.upload_agreement') || "Subir Convenio"}
                                                        </Button>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </CardContent>
                                </Card>

                                <div className="grid grid-cols-1 gap-6">
                                    {/* Create Proposals (Existing) */}
                                    <div className="space-y-6">
                                        <Card>
                                            <CardHeader>
                                                <CardTitle className="flex items-center gap-2">
                                                    <Calendar className="h-5 w-5 text-orange-600" />
                                                    {t('compliance_hub.donations.proposals_title')}
                                                    <HelpTooltip kpiName="Propuestas de Donación Pendientes" />
                                                </CardTitle>
                                            </CardHeader>
                                            <CardContent>
                                                {loadingDonations ? (
                                                    <div className="text-center py-4">{t('compliance_hub.prevention.table.loading')}</div>
                                                ) : donationCandidates.length === 0 ? (
                                                    <div className="text-center py-8 text-gray-500">{t('compliance_hub.donations.no_candidates')}</div>
                                                ) : (
                                                    <div className="space-y-3">
                                                        {donationCandidates.map((item) => (
                                                            <div key={item.id} className="p-4 border rounded-lg flex items-center justify-between">
                                                                <div>
                                                                    <div className="font-semibold">{item.name}</div>
                                                                    <div className="text-sm text-gray-500">{t('compliance_hub.donations.expires', { date: new Date(item.expiration_date).toLocaleDateString() })}</div>
                                                                </div>
                                                                <Button size="sm" onClick={() => handleOpenSchedule(item)} className="bg-green-600 hover:bg-green-700 text-white">{t('compliance_hub.donations.schedule') || "Agendar"}</Button>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </CardContent>
                                        </Card>

                                        {/* Donation History (Block 3 & 4) */}
                                        <Card>
                                            <CardHeader>
                                                <div className="flex items-center justify-between">
                                                    <CardTitle className="flex items-center gap-2">
                                                        {t('compliance_hub.donations.history_title')}
                                                        <HelpTooltip kpiName="Registros de Donación" />
                                                    </CardTitle>
                                                    <div className="flex gap-2">
                                                        <Button
                                                            size="sm"
                                                            variant="destructive"
                                                            className="bg-white text-red-600 border border-red-200 hover:bg-red-50 hover:text-red-700 hover:border-red-300"
                                                            onClick={async () => {
                                                                if (confirm("⚠️ ¿Estás seguro de que quieres ELIMINAR todo el historial? Esta acción es irreversible y borrará permanentemente los registros de la base de datos.")) {
                                                                    await deleteHistory();
                                                                }
                                                            }}
                                                        >
                                                            <Trash2 className="h-4 w-4 mr-2" />
                                                            Eliminar Historial
                                                        </Button>
                                                        <Button size="sm" variant="outline" onClick={() => openGenerator('donation_register')}><Upload className="h-4 w-4 mr-2" />{t('compliance_hub.donations.generate_certificate') || "Generar Certificado"}</Button>
                                                    </div>
                                                </div>
                                                <CardDescription>{t('compliance_hub.donations.history_desc')}</CardDescription>
                                            </CardHeader>

                                            {/* Archive Dialog */}
                                            <Dialog open={isArchiveOpen} onOpenChange={setIsArchiveOpen}>
                                                <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                                                    <DialogHeader>
                                                        <DialogTitle>Historial Archivado</DialogTitle>
                                                    </DialogHeader>
                                                    <Table>
                                                        <TableHeader>
                                                            <TableRow>
                                                                <TableHead>{t('compliance_hub.donations.table.date')}</TableHead>
                                                                <TableHead>{t('compliance_hub.donations.table.ngo')}</TableHead>
                                                                <TableHead>{t('compliance_hub.donations.table.qty')}</TableHead>
                                                                <TableHead>{t('compliance_hub.waste.table.product')}</TableHead>
                                                                <TableHead>Estado</TableHead>
                                                            </TableRow>
                                                        </TableHeader>
                                                        <TableBody>
                                                            {archivedDonations.length === 0 ? (
                                                                <TableRow><TableCell colSpan={5} className="text-center py-4">No hay donaciones archivadas</TableCell></TableRow>
                                                            ) : (
                                                                archivedDonations.map((donation) => (
                                                                    <TableRow key={donation.id}>
                                                                        <TableCell>{new Date(donation.created_at).toLocaleDateString()}</TableCell>
                                                                        <TableCell className="font-medium">{donation.ngo}</TableCell>
                                                                        <TableCell>{donation.quantity}</TableCell>
                                                                        <TableCell className="max-w-[200px] truncate" title={donation.observations?.split(' - ')[0] || "Producto"}>
                                                                            {donation.observations?.split(' - ')[0] || "Producto"}
                                                                        </TableCell>
                                                                        <TableCell><Badge variant="outline" className="text-gray-500">Archivado</Badge></TableCell>
                                                                    </TableRow>
                                                                ))
                                                            )}
                                                        </TableBody>
                                                    </Table>
                                                </DialogContent>
                                            </Dialog>
                                            <CardContent>
                                                <Table>
                                                    <TableHeader>
                                                        <TableRow>
                                                            <TableHead>{t('compliance_hub.donations.table.date')}</TableHead>
                                                            <TableHead>{t('compliance_hub.donations.table.ngo')}</TableHead>
                                                            <TableHead>{t('compliance_hub.donations.table.qty')}</TableHead>
                                                            <TableHead>{t('compliance_hub.waste.table.product')}</TableHead>
                                                            <TableHead className="text-center">{t('compliance_hub.donations.table.status')}</TableHead>
                                                            <TableHead className="text-center">{t('compliance_hub.donations.table.evidence')}</TableHead>
                                                        </TableRow>
                                                    </TableHeader>
                                                    <TableBody>
                                                        {allDonations.length === 0 ? (
                                                            <TableRow><TableCell colSpan={6} className="text-center py-4">{t('compliance_hub.donations.table.empty')}</TableCell></TableRow>
                                                        ) : (
                                                            allDonations.map((donation) => (
                                                                <TableRow
                                                                    key={donation.id}
                                                                    onClick={() => {
                                                                        if (donation.status === 'pending' || !donation.status) {
                                                                            setSelectedCandidate(donation as any);
                                                                            setIsDonationDialogOpen(true);
                                                                        }
                                                                    }}
                                                                    className={donation.status === 'pending' || !donation.status ? 'cursor-pointer hover:bg-gray-50' : ''}
                                                                >
                                                                    <TableCell>{new Date(donation.created_at).toLocaleDateString()}</TableCell>
                                                                    <TableCell className="font-medium">{donation.ngo}</TableCell>
                                                                    <TableCell>{donation.quantity}</TableCell>
                                                                    <TableCell className="max-w-[200px] truncate" title={donation.observations?.split(' - ')[0] || "Producto"}>
                                                                        {donation.observations?.split(' - ')[0] || "Producto"}
                                                                    </TableCell>
                                                                    <TableCell className="text-center">
                                                                        <Badge
                                                                            variant="outline"
                                                                            className={
                                                                                donation.status === 'completed' ? 'bg-green-50 text-green-700 border-green-200' :
                                                                                    donation.status === 'scheduled' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                                                                                        'bg-yellow-50 text-yellow-700 border-yellow-200'
                                                                            }
                                                                        >
                                                                            {donation.status === 'completed' ? t('compliance_hub.donations.table.verified') :
                                                                                donation.status === 'scheduled' ? t('compliance_hub.donations.table.scheduled') :
                                                                                    t('compliance_hub.donations.table.pending')}
                                                                        </Badge>
                                                                    </TableCell>
                                                                    <TableCell className="text-center">
                                                                        <div className="flex justify-center gap-2">
                                                                            <Button
                                                                                variant="ghost"
                                                                                size="sm"
                                                                                onClick={() => handleSingleDownload(donation)}
                                                                                title={t('compliance_hub.donations.table.download_delivery')}
                                                                                className="text-blue-600 hover:bg-blue-50"
                                                                            >
                                                                                <Download className="h-4 w-4 mr-1" />
                                                                                <span className="text-xs hidden md:inline">{t('compliance_hub.donations.table.download')}</span>
                                                                            </Button>
                                                                            {donation.document_url && (
                                                                                <Button
                                                                                    variant="ghost"
                                                                                    size="sm"
                                                                                    onClick={() => {
                                                                                        const timestamp = new Date(donation.created_at).toISOString().split('T')[0];
                                                                                        const filename = `Evidencia_Donacion_${timestamp}.pdf`;
                                                                                        downloadFile(donation.document_url, filename);
                                                                                    }}
                                                                                    title={donation.evidence_name || "Ver evidencia"}
                                                                                >
                                                                                    <FileCheck className="h-4 w-4 text-green-600 mr-2" />
                                                                                    <span className="text-xs">{t('compliance_hub.donations.table.verified')}</span>
                                                                                </Button>
                                                                            )}
                                                                        </div>
                                                                    </TableCell>
                                                                </TableRow>
                                                            ))
                                                        )}
                                                    </TableBody>
                                                </Table>
                                            </CardContent>
                                        </Card>
                                    </div>

                                    {/* Compliance Center & Model 182 Card - MOVED TO SIDEBAR */}
                                </div>
                            </TabsContent>

                            {/* --- TAB 4: WASTE (Residuos y Mermas) --- */}
                            <TabsContent value="waste" className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* Loss Register (Block 6) */}
                                    <Card className="md:col-span-2">
                                        <CardHeader>
                                            <div className="flex items-center justify-between">
                                                <CardTitle className="flex items-center gap-2">
                                                    {t('compliance_hub.waste.register_title')}
                                                    <HelpTooltip kpiName="Registro de Pérdidas y Mermas" />
                                                </CardTitle>

                                            </div>
                                            <CardDescription>{t('compliance_hub.waste.register_desc')}</CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            <div className="flex flex-col md:flex-row gap-3 p-4 bg-slate-50 rounded-lg mb-6 border border-slate-100">
                                                <div className="flex-1 space-y-2">
                                                    <label className="text-xs font-medium text-slate-500">{t('compliance_hub.waste.table.date')}</label>
                                                    <Input
                                                        type="date"
                                                        className="bg-white h-9"
                                                        value={wasteForm.date}
                                                        onChange={(e) => setWasteForm({ ...wasteForm, date: e.target.value })}
                                                    />
                                                </div>
                                                <div className="flex-[2] space-y-2">
                                                    <label className="text-xs font-medium text-slate-500">{t('compliance_hub.waste.table.product')}</label>
                                                    <Select
                                                        value={wasteForm.productId}
                                                        onValueChange={(val) => {
                                                            const p = inventoryProducts.find(ip => ip.id === val);
                                                            setWasteForm({
                                                                ...wasteForm,
                                                                productId: val,
                                                                product: p ? p.product_name : ""
                                                            });
                                                        }}
                                                    >
                                                        <SelectTrigger className="bg-white h-9">
                                                            <SelectValue placeholder="Seleccionar producto..." />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {inventoryProducts.map(p => (
                                                                <SelectItem key={p.id} value={p.id}>
                                                                    {p.product_name} (Stock: {p.stock_quantity})
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                </div>
                                                <div className="flex-1 space-y-2">
                                                    <label className="text-xs font-medium text-slate-500">Cantidad</label>
                                                    <Input
                                                        type="number"
                                                        placeholder="0.0"
                                                        className="bg-white h-9"
                                                        value={wasteForm.kg}
                                                        onChange={(e) => setWasteForm({ ...wasteForm, kg: e.target.value })}
                                                    />
                                                </div>
                                                <div className="flex-[1.5] space-y-2">
                                                    <label className="text-xs font-medium text-slate-500">{t('compliance_hub.waste.table.reason')}</label>
                                                    <Select value={wasteForm.reason} onValueChange={(val) => setWasteForm({ ...wasteForm, reason: val })}>
                                                        <SelectTrigger className="bg-white h-9">
                                                            <SelectValue placeholder="Seleccionar..." />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="caducidad">Caducidad</SelectItem>
                                                            <SelectItem value="rotura">Rotura / Daño</SelectItem>
                                                            <SelectItem value="calidad">Calidad / Madurez</SelectItem>
                                                            <SelectItem value="estetico">Estético</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                </div>
                                                <div className="flex-[1.5] space-y-2">
                                                    <label className="text-xs font-medium text-slate-500">{t('compliance_hub.waste.table.destination')}</label>
                                                    <Select value={wasteForm.destination} onValueChange={(val) => setWasteForm({ ...wasteForm, destination: val })}>
                                                        <SelectTrigger className="bg-white h-9">
                                                            <SelectValue placeholder="Seleccionar..." />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="donation">Donación</SelectItem>
                                                            <SelectItem value="marketplace">Marketplace (Venta Flash)</SelectItem>
                                                            <SelectItem value="biogas">Biogás</SelectItem>
                                                            <SelectItem value="compost">Compostaje</SelectItem>
                                                            <SelectItem value="animal_feed">Alimentación Animal</SelectItem>
                                                            <SelectItem value="gestor">Gestor Autorizado</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                </div>
                                                <div className="flex items-end pb-0.5">
                                                    <Button size="sm" className="h-9 w-9 p-0 bg-green-600 hover:bg-green-700" onClick={handleAddWaste}>
                                                        <Plus className="h-5 w-5 text-white" />
                                                    </Button>
                                                </div>
                                            </div>

                                            <div className="mb-4">
                                                <div className="relative">
                                                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                                                    <Input
                                                        placeholder="Buscar por producto..."
                                                        className="pl-9"
                                                        value={wasteSearchQuery}
                                                        onChange={(e) => setWasteSearchQuery(e.target.value)}
                                                    />
                                                </div>
                                            </div>

                                            <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead>{t('compliance_hub.waste.table.date')}</TableHead>
                                                        <TableHead>{t('compliance_hub.waste.table.reason')}</TableHead>
                                                        <TableHead>{t('compliance_hub.waste.table.product')}</TableHead>
                                                        <TableHead>Cantidad</TableHead>
                                                        <TableHead>{t('compliance_hub.waste.table.destination')}</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {wasteEntries
                                                        .filter(entry => (entry.product || "").toLowerCase().includes(wasteSearchQuery.toLowerCase()))
                                                        .map((entry, idx) => (
                                                            <TableRow key={idx}>
                                                                <TableCell>{entry.date}</TableCell>
                                                                <TableCell className="capitalize">{entry.reason}</TableCell>
                                                                <TableCell>{entry.product}</TableCell>
                                                                <TableCell>{entry.kg} kg</TableCell>
                                                                <TableCell>{getDestinationBadge(entry.destination)}</TableCell>
                                                            </TableRow>
                                                        ))}
                                                </TableBody>
                                            </Table>
                                        </CardContent>
                                    </Card>

                                    {/* Waste Manager (Block 7) */}
                                    <Card>
                                        <CardHeader>
                                            <CardTitle className="text-base flex items-center gap-2">
                                                {t('compliance_hub.waste.manager_title')}
                                                <HelpTooltip kpiName="Gestor de Residuos" />
                                            </CardTitle>
                                            <CardDescription>{t('compliance_hub.waste.manager_desc')}</CardDescription>
                                        </CardHeader>
                                        <CardContent className="space-y-4">
                                            <div className="p-3 border rounded-lg bg-gray-50">
                                                <div className="font-semibold text-sm">EcoGestión S.L.</div>
                                                <div className="text-xs text-gray-500">NIMA: 123456789</div>
                                                <div className="flex gap-2 mt-2">
                                                    {wasteContractUrl ? (
                                                        <Button size="sm" variant="ghost" className="h-7 text-xs text-blue-600" onClick={() => window.open(wasteContractUrl, '_blank')}>
                                                            Ver Contrato
                                                        </Button>
                                                    ) : (
                                                        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={handleWasteContractClick}>
                                                            <Upload className="h-3 w-3 mr-2" /> Subir Contrato
                                                        </Button>
                                                    )}

                                                    {wasteCertificateUrl ? (
                                                        <Button size="sm" variant="ghost" className="h-7 text-xs text-blue-600" onClick={() => window.open(wasteCertificateUrl, '_blank')}>
                                                            Ver Certificados
                                                        </Button>
                                                    ) : (
                                                        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={handleWasteCertificateClick}>
                                                            <Upload className="h-3 w-3 mr-2" /> Subir Certificados
                                                        </Button>
                                                    )}
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                </div>
                            </TabsContent>

                            {/* --- TAB 5: TRAINING (Formación) --- */}
                            <TabsContent value="training" className="space-y-6">
                                <Card>
                                    <CardHeader>
                                        <div className="flex items-center justify-between">
                                            <CardTitle className="flex items-center gap-2">
                                                Registro de Formación del Personal
                                                <HelpTooltip kpiName="Registro de Formación del Personal" />
                                            </CardTitle>
                                            <Button size="sm"><Upload className="h-4 w-4 mr-2" />Subir Acta</Button>
                                        </div>
                                        <CardDescription>Evidencias de capacitación sobre el Plan de Prevención</CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead>Fecha</TableHead>
                                                    <TableHead>Formación</TableHead>
                                                    <TableHead>Asistentes</TableHead>
                                                    <TableHead>Evidencia</TableHead>
                                                    <TableHead className="text-right">Acciones</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {trainingSessions.map((session) => (
                                                    <TableRow key={session.id}>
                                                        <TableCell>
                                                            {session.isEditing ? (
                                                                <Input
                                                                    value={session.date}
                                                                    onChange={(e) => updateSessionField(session.id, 'date', e.target.value)}
                                                                    className="h-7 w-28 text-xs"
                                                                />
                                                            ) : (
                                                                <div className="flex items-center gap-2 group">
                                                                    {session.date}
                                                                    <Button
                                                                        variant="ghost"
                                                                        size="icon"
                                                                        className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                                                                        onClick={() => toggleEditSession(session.id)}
                                                                    >
                                                                        <span className="text-xs text-gray-400 hover:text-blue-600">✎</span>
                                                                    </Button>
                                                                </div>
                                                            )}
                                                        </TableCell>
                                                        <TableCell className="font-medium">{session.topic}</TableCell>
                                                        <TableCell>
                                                            {session.isEditing ? (
                                                                <div className="flex items-center gap-1">
                                                                    <Input
                                                                        type="number"
                                                                        value={session.attendees}
                                                                        onChange={(e) => updateSessionField(session.id, 'attendees', parseInt(e.target.value) || 0)}
                                                                        className="h-7 w-16 text-xs"
                                                                    />
                                                                    <span className="text-xs text-gray-500">empleados</span>
                                                                </div>
                                                            ) : (
                                                                <div className="flex items-center gap-2 group">
                                                                    {session.attendees} empleados
                                                                    <Button
                                                                        variant="ghost"
                                                                        size="icon"
                                                                        className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                                                                        onClick={() => toggleEditSession(session.id)}
                                                                    >
                                                                        <span className="text-xs text-gray-400 hover:text-blue-600">✎</span>
                                                                    </Button>
                                                                </div>
                                                            )}
                                                        </TableCell>
                                                        <TableCell>
                                                            {session.evidenceUrl ? (
                                                                <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 cursor-pointer" onClick={() => window.open(session.evidenceUrl!, '_blank')}>
                                                                    <FileCheck className="h-3 w-3 mr-1" /> Ver Acta
                                                                </Badge>
                                                            ) : (
                                                                <Button variant="ghost" size="sm" className="h-7 text-xs text-blue-600" onClick={() => handleTrainingUploadClick(session.id as 'protocol' | 'waste')}>
                                                                    <Upload className="h-3 w-3 mr-1" /> Subir Acta
                                                                </Button>
                                                            )}
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            {session.isEditing ? (
                                                                <Button size="sm" onClick={() => toggleEditSession(session.id)} className="h-7 text-xs">Guardar</Button>
                                                            ) : (
                                                                <Button variant="ghost" size="sm"><Download className="h-4 w-4" /></Button>
                                                            )}
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </CardContent>
                                </Card>
                            </TabsContent>

                        </Tabs>
                    </div>

                    <div className="lg:col-span-1">
                        <div className="sticky top-24 space-y-6">
                            {/* Compliance Center & Model 182 Card (Sticky Sidebar) */}


                            {/* Helper Card for Quick Links */}
                            <Card className="bg-white border-slate-200">
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-sm font-medium text-slate-700">¿Necesitas Ayuda?</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-xs text-slate-500 mb-2">Consulta la guía oficial de la Ley de Prevención.</p>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="w-full text-xs"
                                        onClick={() => window.open('https://www.boe.es/buscar/act.php?id=BOE-A-2025-6597', '_blank')}
                                    >
                                        Ver Normativa
                                    </Button>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </main>

                <BottomNav />
            </div >

            <RegisterNgoDialog open={isRegisterNgoOpen} onOpenChange={setIsRegisterNgoOpen} />
            <Model182Dialog
                open={isModel182Open}
                onOpenChange={setIsModel182Open}
                donations={donations}
                user={user}
            />

            <ComplianceDocumentGenerator
                open={isGeneratorOpen}
                onOpenChange={setIsGeneratorOpen}
                defaultType={generatorType}
                donations={allDonations}
                singleDonation={reportDonation}
            />

            {/* Hidden File Input for Evidence Upload */}
            <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={handleFileChange}
            />

            {/* Donation Dialog for Candidates */}
            <DonationDialog
                open={isDonationDialogOpen}
                onOpenChange={setIsDonationDialogOpen}
                product={selectedCandidate}
                onSuccess={() => {
                    fetchDonationHistory();
                    fetchPendingProposals();
                    toast.success("Registro actualizado");
                }}
            />

            {/* Hidden File Input for Agreement Upload */}
            <input
                type="file"
                ref={agreementInputRef}
                className="hidden"
                accept=".pdf,.doc,.docx"
                onChange={handleAgreementFileChange}
            />

            {/* Hidden Inputs for Waste Manager */}
            <input
                type="file"
                ref={wasteContractInputRef}
                className="hidden"
                accept=".pdf"
                onChange={handleWasteContractFileChange}
            />
            <input
                type="file"
                ref={wasteCertificateInputRef}
                className="hidden"
                accept=".pdf"
                onChange={handleWasteCertificateFileChange}
            />

            {/* Hidden Inputs for Training */}
            <input
                type="file"
                ref={trainingProtocolInputRef}
                className="hidden"
                accept=".pdf,.jpg,.png"
                onChange={(e) => handleTrainingFileChange(e, 'protocol')}
            />
            <input
                type="file"
                ref={trainingWasteInputRef}
                className="hidden"
                accept=".pdf,.jpg,.png"
                onChange={(e) => handleTrainingFileChange(e, 'waste')}
            />
            <ComplianceReportDialog
                open={isMonthlyReportOpen}
                onOpenChange={setIsMonthlyReportOpen}
            />
        </div >
    );
};

export default ComplianceHub;
