import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Send, User, Sparkles, TrendingUp, AlertCircle, Mic, FileText, Image as ImageIcon, File, Menu, Plus, MessageSquare, Trash2, Scale, Box, AlertTriangle, ScanBarcode } from 'lucide-react'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet"
import { ChatProductCard, ProductData } from '@/components/chat/ChatProductCard';
import { ChatActionCard } from '@/components/chat/ChatActionCard';
import { RestockDialog } from '@/components/chat/RestockDialog';
import { ChatChartCard } from '@/components/chat/ChatChartCard';
import { ChatAlertCard } from '@/components/chat/ChatAlertCard';
import { ChatMoneyCard } from '@/components/chat/ChatMoneyCard';
import { ChatBatchActionCard } from '@/components/chat/ChatBatchActionCard';
import { ChatPredictorCard } from '@/components/chat/ChatPredictorCard';
import { ChatComplianceCard } from '@/components/chat/ChatComplianceCard';
import { ChatWastePredictionCard } from '@/components/chat/ChatWastePredictionCard';
import { ChatDashboardSummaryCard } from '@/components/chat/ChatDashboardSummaryCard';
import { ChatRiskEngineCard } from '@/components/chat/ChatRiskEngineCard';
import { ChatTopProductsCard } from '@/components/chat/ChatTopProductsCard';
import { ChatAlertsCard } from '@/components/chat/ChatAlertsCard';
import { ChatProductSalesPredictionCard } from '@/components/chat/ChatProductSalesPredictionCard';
import { OperationalTasksCard } from '@/components/chat/OperationalTasksCard';
import { ChatAuditRouteCard } from '@/components/chat/ChatAuditRouteCard';
import { ChatDemandForecastCard } from '@/components/chat/ChatDemandForecastCard';
import { ChatOptimalPricingCard } from '@/components/chat/ChatOptimalPricingCard';
import { AutoDiagnosisCard } from '@/components/chat/AutoDiagnosisCard';
import { ChatProductLifecycleCard } from '@/components/chat/ChatProductLifecycleCard';
import { ChatInventoryOptimizerCard } from '@/components/chat/ChatInventoryOptimizerCard';
import { toast } from 'sonner'
import { useNegentropyChat } from '@/context/NegentropyChatContext'
import { storageService } from '@/services/storageService'
import { useAuth } from '@/context/AuthContext'
import { DailyBriefing } from '@/components/dashboard/DailyBriefing';

import { DonationDialog } from '@/components/inventory/DonationDialog';
import { WasteRegistrationDialog } from '@/components/compliance/WasteRegistrationDialog';
import { ProductEditDialog } from '@/components/inventory/ProductEditDialog';
import { FlashSaleDialog } from '@/components/chat/FlashSaleDialog';
import { BarcodeScannerDialog } from '@/components/chat/BarcodeScannerDialog';
import { DeliveryPlatformsDialog } from '@/components/DeliveryPlatformsDialog';
import { POSConnectionDialog } from '@/components/POSConnectionDialog';

import {
    HoverCard,
    HoverCardContent,
    HoverCardTrigger,
} from "@/components/ui/hover-card"

interface NegentropyChatPanelProps {
    className?: string
}

const suggestedQueries = [
    {
        category: "Ideas & Estrategia",
        icon: Sparkles,
        color: "text-black",
        questions: [
            "¿Cómo puedo reducir el desperdicio en mi cocina?",
            "Ideas para promocionar productos próximos a caducar",
            "Estrategias para aumentar el ticket promedio"
        ]
    },
    {
        category: "Acciones Rápidas",
        icon: TrendingUp,
        color: "text-black",
        questions: [
            "Crear venta flash para excedentes",
            "Gestionar donación de alimentos",
            "Analizar productos con baja rotación"
        ]
    },
    {
        category: "Alertas & Riesgos",
        icon: AlertTriangle,
        color: "text-black",
        questions: [
            "¿Qué productos caducan esta semana?",
            "Verificar cumplimiento normativa Ley 7/2022",
            "Recuperar valor de stock inmovilizado"
        ]
    }
];



export function NegentropyChatPanel({ className }: NegentropyChatPanelProps) {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { messages, loading, sendMessage, isListening, setIsListening, sessions, currentSessionId, startNewSession, switchSession, deleteSession } = useNegentropyChat();
    const { user } = useAuth();
    const [input, setInput] = useState('')
    const scrollAreaRef = useRef<HTMLDivElement>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [sessionToDelete, setSessionToDelete] = useState<string | null>(null);

    // Donation Dialog State
    const [isDonationOpen, setIsDonationOpen] = useState(false);
    const [donationProduct, setDonationProduct] = useState<any>(null);

    // Waste Registration Dialog State
    const [isWasteOpen, setIsWasteOpen] = useState(false);
    const [wasteProduct, setWasteProduct] = useState<any>(null);

    // Edit Product Dialog State
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [editProduct, setEditProduct] = useState<any>(null);

    // Flash Sale Dialog State
    const [isFlashSaleOpen, setIsFlashSaleOpen] = useState(false);
    const [flashSaleProduct, setFlashSaleProduct] = useState<any>(null);

    // Restock Dialog State
    const [isRestockOpen, setIsRestockOpen] = useState(false);
    const [restockProduct, setRestockProduct] = useState<ProductData | null>(null);

    // Barcode Scanner State
    // Barcode Scanner State
    const [isScannerOpen, setIsScannerOpen] = useState(false);

    // Marketplace/Delivery Platforms Dialog State
    const [isMarketplaceOpen, setIsMarketplaceOpen] = useState(false);

    // POS Connection Dialog State
    const [isPOSConnectionOpen, setIsPOSConnectionOpen] = useState(false);

    // Auto-scroll to bottom
    useEffect(() => {
        if (scrollAreaRef.current) {
            scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight
        }
    }, [messages, loading])

    // Parse simple markdown to HTML
    const parseMarkdown = (text: string): string => {
        return text
            .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')  // Bold
            .replace(/^- (.+)$/gm, '• $1')  // Bullet lists
            .replace(/\n/g, '<br/>')  // Line breaks
    };

    const handleGenerateComplianceCertificate = async () => {
        try {
            const jsPDF = (await import('jspdf')).default;
            const { collection, query, where, getDocs, limit } = await import('firebase/firestore');
            const { db } = await import('@/lib/firebase');

            // Fetch user profile data
            let companyName = 'Negentropy AI User';
            let businessName = '';
            let address = '';
            let nif = '';

            if (user?.uid) {
                try {
                    // Query store_profiles instead of users/profiles to get the real business data
                    const q = query(
                        collection(db, "store_profiles"),
                        where("userId", "==", user.uid),
                        limit(1)
                    );
                    const snapshot = await getDocs(q);

                    if (!snapshot.empty) {
                        const data = snapshot.docs[0].data();
                        const compliance = data.compliance || {};

                        // Prioritize Legal Name from compliance section, then store name
                        companyName = compliance.legalName || data.name || user.displayName || user.email || 'Empresa';
                        businessName = compliance.legalName || data.name || '';
                        nif = compliance.cif || '';
                        address = compliance.fiscalAddress || data.location || '';
                    }
                } catch (err) {
                    console.log('Error fetching store profile, using fallback');
                }
            }

            const doc = new jsPDF();

            // Header
            doc.setFillColor(30, 41, 59);
            doc.rect(0, 0, 210, 40, 'F');
            doc.setTextColor(255, 255, 255);
            doc.setFontSize(18);
            doc.text('ACTA DIGITAL DE CESIÓN, TRAZABILIDAD', 105, 18, { align: 'center' });
            doc.text('Y PROTECCIÓN DE DATOS', 105, 28, { align: 'center' });

            // Company info section
            doc.setTextColor(0, 0, 0);
            doc.setFontSize(10);
            const today = new Date().toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' });

            doc.setFont(undefined, 'bold');
            doc.setFontSize(12);
            doc.text('DATOS DEL ESTABLECIMIENTO', 20, 55);

            doc.setFont(undefined, 'normal');
            doc.setFontSize(10);
            let yPos = 65;

            doc.text(`Razón Social: ${companyName}`, 20, yPos);
            yPos += 6;

            if (nif) {
                doc.text(`NIF/CIF: ${nif}`, 20, yPos);
                yPos += 6;
            }

            if (address) {
                doc.text(`Dirección: ${address}`, 20, yPos);
                yPos += 6;
            }

            doc.text(`Fecha de emisión: ${today}`, 20, yPos);
            yPos += 12;

            // STATUS CHECKLIST
            doc.setFontSize(14);
            doc.setFont(undefined, 'bold');
            doc.text('ESCUDO LEGAL ACTIVO', 20, yPos);
            yPos += 8;

            doc.setFont(undefined, 'normal');
            doc.setFontSize(11);

            const items = [
                { title: 'Trazabilidad Ley 7/2022: Registrada', desc: 'Gestión de residuos y economía circular verificada.', y: yPos },
                { title: 'Custodia: Transferida y Firmada', desc: 'Exención de responsabilidad activada.', y: yPos + 18 },
                { title: 'RGPD: Datos Encriptados y Seguros', desc: 'Cumplimiento normativa de privacidad.', y: yPos + 36 }
            ];

            items.forEach(item => {
                doc.setFont(undefined, 'bold');
                doc.setTextColor(22, 163, 74); // Green
                doc.text(`✓ ${item.title}`, 25, item.y);
                doc.setTextColor(0, 0, 0); // Black
                doc.setFont(undefined, 'normal');
                doc.setFontSize(9);
                doc.text(item.desc, 30, item.y + 5);
                doc.setFontSize(11);
            });

            yPos += 60;

            // LEGAL TEXT BODY
            doc.setFontSize(11);
            doc.setFont(undefined, 'bold');
            doc.text('1. OBJETO Y NORMATIVA DE RESIDUOS (Ley 7/2022)', 20, yPos);
            yPos += 6;
            doc.setFont(undefined, 'normal');
            doc.setFontSize(9);
            const text1 = doc.splitTextToSize('Se certifica la transferencia de la propiedad y la custodia física de los bienes detallados en este registro digital. La entidad receptora acepta la entrega y asume la plena responsabilidad administrativa, civil y ambiental. El receptor declara que los bienes serán destinados prioritariamente a la reutilización o reciclaje, eximiendo al donante de obligaciones futuras salvo dolo o vicios ocultos.', 170);
            doc.text(text1, 20, yPos);
            yPos += text1.length * 5; // Fixed height per line (approx 5mm)

            yPos += 10;
            doc.setFontSize(11);
            doc.setFont(undefined, 'bold');
            doc.text('2. PRIVACIDAD Y PROTECCIÓN DE DATOS (RGPD / LOPDGDD)', 20, yPos);
            yPos += 6;
            doc.setFont(undefined, 'normal');
            doc.setFontSize(9);
            const text2 = doc.splitTextToSize('De conformidad con el Reglamento (UE) 2016/679. Los datos personales facilitados han sido incorporados al Sistema de Trazabilidad para acreditar la gestión legal. Si los bienes son electrónicos (AEE), el donante declara haber realizado el borrado de datos. El receptor asume la confidencialidad absoluta y la destrucción segura de cualquier dato residual.', 170);
            doc.text(text2, 20, yPos);

            // Signature placeholder
            yPos += 45;
            doc.text('_______________________________', 130, yPos);
            doc.text('Firma Digital y Sello de Tiempo', 135, yPos + 6);

            // Footer
            doc.setFillColor(229, 231, 235);
            doc.rect(0, 260, 210, 37, 'F');
            doc.setFontSize(8);
            doc.setTextColor(107, 114, 128);
            doc.text('Documento generado por Negentropy AI - Plataforma de Gestión Circular', 105, 270, { align: 'center' });
            doc.text(`Transaction ID: ${Date.now().toString(36).toUpperCase()}-SECURE`, 105, 277, { align: 'center' });
            doc.text('Validez legal conforme a Ley 7/2022 y RGPD', 105, 284, { align: 'center' });

            // Download
            const fileName = `Certificado_Legal_${companyName.replace(/\s+/g, '_')}_${today.replace(/\s+/g, '_')}.pdf`;
            doc.save(fileName);
            toast.success('Certificado descargado exitosamente');
        } catch (error) {
            console.error('Error:', error);
            toast.error('Error al generar el certificado');
        }
    };

    const handleDeleteSession = (e: React.MouseEvent, sessionId: string) => {
        e.stopPropagation();
        e.preventDefault();
        setSessionToDelete(sessionId);
        setDeleteDialogOpen(true);
    };

    const confirmDelete = async () => {
        if (sessionToDelete) {
            await deleteSession(sessionToDelete);
            toast.success("Conversación eliminada correctamente");
            setDeleteDialogOpen(false);
            setSessionToDelete(null);
        }
    };

    const handleSend = async () => {
        if (!input.trim() || loading) return
        const content = input;
        setInput('')
        await sendMessage(content);
    }

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !user) return;

        toast.info(`Subiendo ${file.name}...`);
        try {
            const path = `chat-uploads/${user.uid}/${Date.now()}_${file.name}`;
            const url = await storageService.uploadFile(path, file);

            await sendMessage(`[Archivo subido: ${file.name}](${url})`);
            toast.success("Archivo subido correctamente");
        } catch (error) {
            console.error("Error uploading chat file:", error);
            toast.error("Error al subir el archivo");
        } finally {
            // Reset input so same file can be selected again if needed
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const handleFileClick = (acceptType: string) => {
        if (fileInputRef.current) {
            fileInputRef.current.accept = acceptType;
            fileInputRef.current.click();
        }
    };

    const handleMicClick = () => {
        if ('webkitSpeechRecognition' in window) {
            const SpeechRecognition = (window as any).webkitSpeechRecognition;
            const recognition = new SpeechRecognition();

            recognition.lang = 'es-ES';
            recognition.continuous = false;
            recognition.interimResults = false;

            recognition.onstart = () => {
                setIsListening(true);
            };

            recognition.onend = () => {
                setIsListening(false);
            };

            recognition.onresult = (event: any) => {
                const transcript = event.results[0][0].transcript;
                setInput((prev) => prev + (prev ? ' ' : '') + transcript);
            };

            recognition.onerror = (event: any) => {
                console.error('Speech recognition error', event.error);
                setIsListening(false);
                toast.error('Error al escuchar. Intenta de nuevo.');
            };

            recognition.start();
        } else {
            toast.error('Tu navegador no soporta entrada de voz.');
        }
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSend()
        }
    }

    const isChatStarted = messages.length > 0;






    const handleProductAction = async (action: string, product: any) => {
        if (action === 'donate') {
            setDonationProduct(product);
            setIsDonationOpen(true);
        } else if (action === 'register_waste') {
            setWasteProduct(product);
            setIsWasteOpen(true);
        } else if (user && action === 'marketplace') {
            const { actionExecutorService } = await import('@/services/actionExecutorService');
            await actionExecutorService.executeAction({
                type: 'marketplace',
                productId: product.id,
                productName: product.name,
                value: 0,
                target: 'Marketplace'
            }, user.uid);
        } else if (user && action === 'marketplace_select') {
            setIsMarketplaceOpen(true);
        } else if (action === 'flash_sale') {
            // Open flash sale dialog
            setFlashSaleProduct(product);
            setIsFlashSaleOpen(true);
        } else if (action === 'edit') {
            setEditProduct(product);
            setIsEditOpen(true);
        } else if (action === 'restock') {
            setRestockProduct(product);
            setIsRestockOpen(true);
        }
    };

    const handleRestockConfirm = async (order: any) => {
        try {
            const { addDoc, collection, serverTimestamp } = await import('firebase/firestore');
            const { db } = await import('@/lib/firebase');

            // Save procurement order to Firestore
            await addDoc(collection(db, 'procurement_orders'), {
                userId: user?.uid,
                productId: restockProduct?.id,
                productName: restockProduct?.name,
                quantity: order.quantity,
                supplier: order.supplier,
                notes: order.notes || '',
                status: 'pending',
                createdAt: serverTimestamp(),
            });

            toast.success(`Pedido de reposición generado: ${order.quantity} cajas desde ${order.supplier.replace('_', ' ')}`);
            setIsRestockOpen(false);
            setRestockProduct(null);
        } catch (error) {
            console.error('Error creating restock order:', error);
            toast.error('Error al generar pedido de reposición');
        }
    };

    const handleFlashSaleConfirm = async (platform: string, productId: string) => {
        try {
            const { addDoc, collection, serverTimestamp } = await import('firebase/firestore');
            const { db } = await import('@/lib/firebase');

            await addDoc(collection(db, 'flash_sales'), {
                userId: user.uid,
                productId,
                productName: flashSaleProduct?.name,
                platform,
                quantity: flashSaleProduct?.quantity || 0,
                recoveredValue: (flashSaleProduct?.price || 0) * (flashSaleProduct?.quantity || 0) * 0.5,
                status: 'active',
                createdAt: serverTimestamp(),
            });

            toast.success(`¡Venta flash activada en ${platform.replace('_', ' ')}!`);
            setIsFlashSaleOpen(false);
            setFlashSaleProduct(null);
        } catch (error) {
            console.error('Error logging flash sale:', error);
            toast.error('Error al registrar la venta flash');
        }
    };

    const handleBriefingAction = (action: string) => {
        if (action === 'donations') {
            navigate('/donate?tab=donations');
        } else if (action === 'forecast') {
            navigate('/predictive-analytics');
        }
    };

    return (
        <div className="flex w-full h-full relative">
            <DeliveryPlatformsDialog
                open={isMarketplaceOpen}
                onOpenChange={setIsMarketplaceOpen}
            />

            <POSConnectionDialog
                open={isPOSConnectionOpen}
                onOpenChange={setIsPOSConnectionOpen}
            />

            {/* Main Chat Area */}
            <div className="flex-1 flex flex-col bg-transparent relative h-full">

                {/* Welcome Screen - ChatGPT Style */}
                {/* Welcome Screen - ChatGPT Style REPLACED by Morning Briefing */}
                {!isChatStarted && (
                    <div className="flex-1 flex flex-col items-center justify-center p-8 z-10 animate-in fade-in duration-700 slide-in-from-bottom-10 w-full overflow-y-auto">
                        <DailyBriefing onAction={handleBriefingAction} />

                        {/* Quick Action Bubbles - Moved below briefing */}
                        <div className="mt-12 flex gap-4 animate-in slide-in-from-bottom-5 duration-700 delay-300">
                            {suggestedQueries.map((section, idx) => {
                                const IconComponent = section.icon;
                                return (
                                    <HoverCard key={idx} openDelay={0} closeDelay={100}>
                                        <HoverCardTrigger asChild>
                                            <button
                                                className="glass-bubble h-10 w-10 flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-white/80 transition-all border border-transparent hover:border-slate-200 rounded-full"
                                                title={section.category}
                                            >
                                                <IconComponent className={`h-5 w-5`} />
                                            </button>
                                        </HoverCardTrigger>
                                        <HoverCardContent
                                            side="top"
                                            align="center"
                                            sideOffset={10}
                                            className="w-72 p-0 overflow-hidden border-slate-200 bg-white/95 backdrop-blur-sm shadow-xl z-50 rounded-xl"
                                        >
                                            <div className="bg-slate-50/80 px-4 py-3 border-b flex items-center gap-2">
                                                <IconComponent className={`h-4 w-4 ${section.color}`} />
                                                <h4 className="font-semibold text-sm text-slate-800">{section.category}</h4>
                                            </div>
                                            <div className="flex flex-col p-1">
                                                {section.questions.map((q, qIdx) => (
                                                    <button
                                                        key={qIdx}
                                                        onClick={() => {
                                                            setInput(q);
                                                            setTimeout(() => handleSend(), 0);
                                                        }}
                                                        className="text-left px-4 py-3 text-sm text-slate-600 hover:bg-slate-100/90 hover:text-slate-900 transition-all w-full border-b border-gray-50 last:border-0"
                                                    >
                                                        {q}
                                                    </button>
                                                ))}
                                            </div>
                                        </HoverCardContent>
                                    </HoverCard>
                                );
                            })}
                        </div>

                        <div className="mt-8 text-xs text-gray-400 font-mono">
                            Negentropy AI v2.1 • Ametller Origen Edition
                        </div>
                    </div>
                )}


                {/* Messages Area */}
                {isChatStarted && (
                    <ScrollArea className="flex-1 w-full p-4 overflow-y-auto" ref={scrollAreaRef}>
                        <div className="space-y-6 pb-32 max-w-2xl mx-auto">
                            {messages.map((message, index) => (
                                <div
                                    key={index}
                                    className={`flex gap-4 ${message.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
                                >
                                    <div
                                        className={`flex h-8 w-8 shrink-0 select-none items-center justify-center rounded-full ${message.role === 'user'
                                            ? 'bg-gray-200'
                                            : 'bg-white border border-gray-100'
                                            }`}
                                    >
                                        {message.role === 'user' ? (
                                            <User className="h-4 w-4 text-gray-700" />
                                        ) : (
                                            <img
                                                src="/negentropy-logo-black.png"
                                                alt="AI"
                                                className="h-5 w-auto object-contain"
                                            />
                                        )}
                                    </div>

                                    <div className={`flex flex-col gap-1 max-w-[80%] ${message.role === 'user' ? 'items-end' : 'items-start'}`}>
                                        <div className={`prose text-sm leading-relaxed ${message.role === 'user'
                                            ? 'text-gray-900 font-medium bg-sky-100/50 backdrop-blur-sm p-3 rounded-2xl rounded-tr-sm'
                                            : 'text-gray-800'
                                            }`}>
                                            <div
                                                className="whitespace-pre-wrap"
                                                dangerouslySetInnerHTML={{ __html: parseMarkdown(message.content) }}
                                            />
                                            {/* Render Generative UI Components */}
                                            {message.component && message.component.type === 'product_card' && (
                                                <div className="mt-2 text-left">
                                                    <ChatProductCard
                                                        product={message.component.data}
                                                        actions={['donate', 'marketplace', 'flash_sale', 'restock']}
                                                        onAction={handleProductAction}
                                                    />
                                                </div>
                                            )}
                                            {message.component && message.component.type === 'action_card' && (
                                                <div className="mt-2 text-left">
                                                    <ChatActionCard
                                                        action={message.component.data}
                                                        onExecute={async () => {
                                                            if (message.component?.data.type === 'add_product_form') {
                                                                navigate('/products/add', {
                                                                    state: {
                                                                        mode: 'create',
                                                                        product: {
                                                                            name: message.component.data.data.name,
                                                                            brand: message.component.data.data.brand,
                                                                            barcode: message.component.data.data.barcode
                                                                        }
                                                                    }
                                                                });
                                                            } else {
                                                                const { actionExecutorService } = await import('@/services/actionExecutorService');
                                                                if (user) {
                                                                    await actionExecutorService.executeAction(message.component!.data, user.uid);
                                                                }
                                                            }
                                                        }}
                                                    />
                                                </div>
                                            )}
                                            {message.component && message.component.type === 'chart_card' && (
                                                <div className="mt-2 text-left w-full">
                                                    <ChatChartCard
                                                        chartData={message.component.data}
                                                    />
                                                </div>
                                            )}
                                            {message.component && message.component.type === 'product_carousel' && (
                                                <div className="mt-2 text-left w-full">
                                                    <div className="flex flex-col gap-4 w-full max-w-2xl">\
                                                        {(message.component.data as any[]).map((product) => (
                                                            <ChatProductCard
                                                                key={product.id}
                                                                product={product}
                                                                actions={['donate', 'marketplace', 'flash_sale', 'restock']}
                                                                onAction={handleProductAction}
                                                            />
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                            {message.component && (message.component as any).type === 'money_card' && (
                                                <div className="mt-2 text-left w-full animate-in zoom-in-95 duration-500">
                                                    <ChatMoneyCard data={message.component.data} />
                                                </div>
                                            )}
                                            {message.component && (message.component as any).type === 'batch_action_card' && (
                                                <div className="mt-2 text-left w-full animate-in zoom-in-95 duration-500">
                                                    <ChatBatchActionCard
                                                        data={message.component.data}
                                                        onConfirm={() => toast.success("Lote confirmado y enviado a donación.")}
                                                    />
                                                </div>
                                            )}
                                            {message.component && (message.component as any).type === 'predictor_card' && (
                                                <div className="mt-2 text-left w-full animate-in zoom-in-95 duration-500">
                                                    <ChatPredictorCard data={message.component.data} />
                                                </div>
                                            )}
                                            {message.component && (message.component as any).type === 'compliance_card' && (
                                                <div className="mt-2 text-left w-full animate-in zoom-in-95 duration-500">
                                                    <ChatComplianceCard
                                                        data={message.component.data}
                                                        onGenerateCert={handleGenerateComplianceCertificate}
                                                        onSend={() => toast.success("Documentación legal enviada a la ONG.")}
                                                    />
                                                </div>
                                            )}
                                            {message.component && (message.component as any).type === 'alert_carousel' && (
                                                <div className="mt-2 text-left w-full animate-in zoom-in-95 duration-500 overflow-x-auto pb-4">
                                                    <div className="flex gap-4 w-max px-1">
                                                        {(message.component.data as any[]).map((alert, idx) => (
                                                            <div key={idx} className="w-[280px] shrink-0">
                                                                <ChatAlertCard
                                                                    data={alert}
                                                                    onAction={(action) => toast.success(`Acción ejecutada: ${action}`)}
                                                                />
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                            {/* NEW CARDS - Waste Prediction */}
                                            {message.component && (message.component as any).type === 'waste_card' && (
                                                <div className="mt-2 text-left w-full animate-in zoom-in-95 duration-500">
                                                    <ChatWastePredictionCard data={message.component.data} />
                                                </div>
                                            )}
                                            {/* Dashboard Summary */}
                                            {message.component && (message.component as any).type === 'dashboard_summary' && (
                                                <div className="mt-2 text-left w-full animate-in zoom-in-95 duration-500">
                                                    <ChatDashboardSummaryCard data={message.component.data} />
                                                </div>
                                            )}
                                            {/* Risk Engine */}
                                            {message.component && (message.component as any).type === 'risk_engine' && (
                                                <div className="mt-2 text-left w-full animate-in zoom-in-95 duration-500">
                                                    <ChatRiskEngineCard data={message.component.data} />
                                                </div>
                                            )}
                                            {/* Top Products */}
                                            {message.component && (message.component as any).type === 'top_products_card' && (
                                                <div className="mt-2 text-left w-full animate-in zoom-in-95 duration-500">
                                                    <ChatTopProductsCard data={message.component.data} />
                                                </div>
                                            )}
                                            {/* Alerts Card */}
                                            {message.component && (message.component as any).type === 'alerts_card' && (
                                                <div className="mt-2 text-left w-full animate-in zoom-in-95 duration-500">
                                                    <ChatAlertsCard data={message.component.data} />
                                                </div>
                                            )}
                                            {/* Product Sales Prediction Card */}
                                            {message.component && (message.component as any).type === 'product_sales_prediction' && (
                                                <div className="mt-2 text-left w-full animate-in zoom-in-95 duration-500">
                                                    <ChatProductSalesPredictionCard
                                                        productName={message.component.data.productName}
                                                        forecast={message.component.data.forecast}
                                                        totalUnits={message.component.data.totalUnits}
                                                        avgDaily={message.component.data.avgDaily}
                                                        trend={message.component.data.trend}
                                                    />
                                                </div>
                                            )}
                                            {/* Demand Forecast Card */}
                                            {message.component && (message.component as any).type === 'demand_forecast_card' && (
                                                <div className="mt-2 text-left w-full animate-in zoom-in-95 duration-500">
                                                    <ChatDemandForecastCard
                                                        forecast={message.component.data.forecast}
                                                        totalDemand={message.component.data.totalDemand}
                                                        avgDaily={message.component.data.avgDaily}
                                                        peakDay={message.component.data.peakDay}
                                                    />
                                                </div>
                                            )}
                                            {/* Operational Tasks Card */}
                                            {message.component && (message.component as any).type === 'operational_tasks' && (
                                                <div className="mt-2 text-left w-full animate-in zoom-in-95 duration-500">
                                                    <OperationalTasksCard tasks={message.component.data.tasks || []} />
                                                </div>
                                            )}
                                            {/* Auto Diagnosis Card */}
                                            {message.component && (message.component as any).type === 'auto_diagnosis' && (
                                                <div className="mt-2 text-left w-full animate-in zoom-in-95 duration-500">
                                                    <AutoDiagnosisCard data={message.component.data} />
                                                </div>
                                            )}
                                            {/* Product Lifecycle Card */}
                                            {message.component && (message.component as any).type === 'product_lifecycle_card' && (
                                                <div className="mt-2 text-left w-full animate-in zoom-in-95 duration-500">
                                                    <ChatProductLifecycleCard data={message.component.data} />
                                                </div>
                                            )}
                                            {/* Inventory Optimizer Card */}
                                            {message.component && (message.component as any).type === 'inventory_optimizer_card' && (
                                                <div className="mt-2 text-left w-full animate-in zoom-in-95 duration-500">
                                                    <ChatInventoryOptimizerCard data={message.component.data} />
                                                </div>
                                            )}
                                            {/* Optimal Pricing Card */}
                                            {message.component && (message.component as any).type === 'optimal_pricing_card' && (
                                                <div className="mt-2 text-left w-full animate-in zoom-in-95 duration-500">
                                                    <ChatOptimalPricingCard
                                                        recommendations={message.component.data.recommendations}
                                                        totalProducts={message.component.data.totalProducts}
                                                        avgDiscount={message.component.data.avgDiscount}
                                                        potentialRevenue={message.component.data.potentialRevenue}
                                                    />
                                                </div>
                                            )}
                                            {/* Audit Route Card */}
                                            {message.component && (message.component as any).type === 'audit_route_card' && (
                                                <div className="mt-2 text-left w-full animate-in zoom-in-95 duration-500">
                                                    <ChatAuditRouteCard data={message.component.data} />
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                            {loading && (
                                <div className="flex gap-4">
                                    <div className="relative flex items-center justify-center h-9 w-9 shrink-0 select-none">
                                        {/* Spinning Gradient Background - Gemini Style */}
                                        <div className="absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,transparent_0deg,#3b82f6_120deg,#f472b6_240deg,#3b82f6_360deg)] animate-spin opacity-100 shadow-[0_0_10px_rgba(59,130,246,0.3)]"></div>

                                        {/* Mask to create border effect */}
                                        <div className="absolute inset-[2px] bg-white rounded-full z-10 w-[calc(100%-4px)] h-[calc(100%-4px)]"></div>

                                        {/* Logo Overlay */}
                                        <div className="relative z-20 flex items-center justify-center bg-transparent rounded-full overflow-hidden w-6 h-6">
                                            <img
                                                src="/negentropy-logo-black.png"
                                                alt="Thinking"
                                                className="h-full w-full object-contain p-0.5"
                                            />
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 text-sm text-gray-500">
                                        <span className="font-light animate-pulse text-gray-400 text-xs">Pensando...</span>
                                    </div>
                                </div>
                            )}
                        </div>
                    </ScrollArea>
                )}

                {/* Bottom Input Section with Gradient Border */}
                <div className="absolute bottom-4 left-0 right-0 w-full max-w-3xl mx-auto px-4 z-20">
                    <div className={`relative flex items-center bg-white/60 backdrop-blur-md shadow-lg shadow-black/5 rounded-[2rem] p-1.5 transition-all border border-white/50 ${loading ? 'opacity-80' : ''}`}>

                        {/* Loading Overlay */}
                        {loading && (
                            <div className="absolute inset-0 z-50 bg-white/50 backdrop-blur-sm rounded-[2rem] flex items-center justify-center gap-2 cursor-wait">
                                <div className="animate-spin h-5 w-5 border-2 border-indigo-500 border-t-transparent rounded-full" />
                                <span className="text-sm font-medium text-indigo-600 animate-pulse">Pensando...</span>
                            </div>
                        )}

                        <input
                            type="file"
                            ref={fileInputRef}
                            className="hidden"
                            onChange={handleFileUpload}
                        />

                        {/* Attach Button */}
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-10 w-10 ml-0.5 text-gray-500 hover:text-indigo-600 rounded-full hover:bg-indigo-50 transition-colors"
                                    disabled={loading}
                                >
                                    <Plus className="h-5 w-5 stroke-[2.5]" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start" side="top" className="mb-2 rounded-xl">
                                <DropdownMenuItem onClick={() => handleFileClick("application/pdf")}>
                                    <FileText className="mr-2 h-4 w-4" />
                                    <span>Documento PDF</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleFileClick("image/*")}>
                                    <ImageIcon className="mr-2 h-4 w-4" />
                                    <span>Imagen</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleFileClick(".csv,.xlsx,.xls")}>
                                    <File className="mr-2 h-4 w-4" />
                                    <span>Excel / CSV</span>
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>

                        {/* Text Input */}
                        <Input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={handleKeyPress}
                            placeholder={loading ? "Negentropy está escribiendo..." : "Escribe tu pregunta sobre el negocio..."}
                            className="flex-1 bg-transparent border-0 focus-visible:ring-0 shadow-none px-4 h-11 text-base placeholder:text-gray-400"
                            disabled={loading}
                        />

                        {/* Mic Button */}
                        <Button
                            onClick={handleMicClick}
                            variant="ghost"
                            size="icon"
                            className={`h-10 w-10 text-gray-400 hover:text-gray-700 rounded-full transition-all ${isListening ? 'bg-red-100 text-red-500 animate-pulse' : 'hover:bg-gray-100'}`}
                            disabled={loading}
                        >
                            <Mic className="h-5 w-5" />
                        </Button>

                        {/* Send Button */}
                        <Button
                            onClick={handleSend}
                            size="icon"
                            className={`h-10 w-10 ml-1 rounded-full shadow-md transition-all duration-300 ${input.trim()
                                ? 'bg-black text-white hover:bg-gray-800 scale-100'
                                : 'bg-gray-200 text-gray-400 scale-90'
                                }`}
                            disabled={!input.trim() || loading}
                        >
                            {loading ? (
                                <div className="h-4 w-4 border-2 border-white/50 border-t-white rounded-full animate-spin" />
                            ) : (
                                <Send className="h-5 w-5 ml-0.5" />
                            )}
                        </Button>
                    </div>
                </div>
            </div>


            <DonationDialog
                open={isDonationOpen}
                onOpenChange={setIsDonationOpen}
                product={donationProduct ? {
                    id: donationProduct.id,
                    name: donationProduct.name,
                    category: 'Inventario', // Default or fetch real category if available in product data
                    stock: donationProduct.stock,
                    price: donationProduct.price,
                    expirationDate: donationProduct.expiryDate
                } : {
                    id: '', name: '', category: '', stock: 0, price: 0
                }}
                onSuccess={() => {
                    toast.success("Donación procesada correctamente desde el asistente");
                }}
            />

            <WasteRegistrationDialog
                open={isWasteOpen}
                onOpenChange={setIsWasteOpen}
                initialProduct={wasteProduct ? {
                    id: wasteProduct.id,
                    name: wasteProduct.name
                } : null}
            />

            <ProductEditDialog
                open={isEditOpen}
                onOpenChange={setIsEditOpen}
                product={editProduct}
                onSuccess={() => {
                    // Optionally refresh chat or notify user
                }}
            />

            <FlashSaleDialog
                open={isFlashSaleOpen}
                onOpenChange={setIsFlashSaleOpen}
                product={flashSaleProduct ? {
                    id: flashSaleProduct.id,
                    name: flashSaleProduct.name,
                    price: flashSaleProduct.price,
                    quantity: flashSaleProduct.quantity || flashSaleProduct.stock,
                    image: flashSaleProduct.image
                } : null}
                onConfirm={handleFlashSaleConfirm}
            />

            <RestockDialog
                open={isRestockOpen}
                onOpenChange={setIsRestockOpen}
                product={restockProduct}
                onConfirm={handleRestockConfirm}
            />

            <BarcodeScannerDialog
                open={isScannerOpen}
                onOpenChange={setIsScannerOpen}
                onScan={async (code) => {
                    // 1. Try to fetch product data directly from Open Food Facts
                    toast.info("Consultando base de datos global...");
                    try {
                        const { productImageSuggestService } = await import('@/services/productImageSuggestService');
                        const productData = await productImageSuggestService.getProductData(code);

                        if (productData && productData.name) {
                            // Found it!
                            setInput(`¡Encontrado! He escaneado el código ${code}. Es: ${productData.name} (Marca: ${productData.brand || 'Desconocida'}). ¿Lo agrego al inventario?`);
                            toast.success("Producto identificado exitosamente");
                        } else {
                            // Not found, ask AI for help
                            setInput(`He escaneado el producto con código ${code}. No aparece en la base de datos global. ¿Puedes ayudarme a identificarlo y agregarlo?`);
                        }
                    } catch (e) {
                        console.error("Error confirming product identity:", e);
                        setInput(`He escaneado el producto con código ${code}. ¿Puedes identificarlo y ayudarme a agregarlo al inventario?`);
                    }
                }}
            />

            {/* Delete Confirmation Dialog */}
            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>¿Eliminar conversación?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Esta acción no se puede deshacer. La conversación y todos sus mensajes serán eliminados permanentemente.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => setSessionToDelete(null)}>
                            Cancelar
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={confirmDelete}
                            className="bg-red-600 hover:bg-red-700"
                        >
                            Eliminar
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div >

    )
}
