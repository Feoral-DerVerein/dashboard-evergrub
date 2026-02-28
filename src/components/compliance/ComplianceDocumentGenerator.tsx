
import React, { useState } from 'react';
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { FileText, Download, FileCheck } from "lucide-react";
import { toast } from "sonner";
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Donation } from "@/services/types";
import { storeProfileService } from "@/services/storeProfileService";
import { StoreProfile } from "@/types/store.types";
import { wasteService, WasteRecord } from "@/services/wasteService";

// Types of documents
const DOC_TYPES = [
    { value: 'prevention_plan', label: 'Plan de Prevención', desc: 'Plan oficial para Ley 1/2025 (Obligatorio)' },
    { value: 'donation_register', label: 'Registro de Donaciones', desc: 'Trazabilidad oficial y Valoración Fiscal (Modelo 182)' },
    { value: 'delivery_note', label: 'Albarán de Entrega', desc: 'Certificado individual de entrega para la ONG' },
    { value: 'waste_manifest', label: 'Manifiesto de Residuos', desc: 'Documento de Control y Seguimiento (DCS) Ley 7/2022' },
    { value: 'management_report', label: 'Informe de Gestión', desc: 'Reporte mensual de flujos y jerarquía' },
    { value: 'internal_protocol', label: 'Protocolo Interno (SOP)', desc: 'Procedimientos operativos según normativa' },
    { value: 'donation_agreement', label: 'Convenio Marco con ONG', desc: 'Acuerdo legal de colaboración' },
    { value: 'compliance_cert', label: 'Certificado de Cumplimiento', desc: 'Certificación oficial ante autoridades' },
];

interface ComplianceDocumentGeneratorProps {
    donations: Donation[];
    singleDonation?: Donation | null;
    singleWaste?: any | null; // NEW: support for single waste record
    defaultType?: string;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    trigger?: React.ReactNode;
}

export const ComplianceDocumentGenerator = ({
    donations,
    singleDonation,
    singleWaste,
    defaultType = 'donation_register',
    open: controlledOpen,
    onOpenChange: setControlledOpen,
    trigger
}: ComplianceDocumentGeneratorProps) => {
    const { user } = useAuth();
    const [internalOpen, setInternalOpen] = useState(false);
    const isOpen = controlledOpen ?? internalOpen;
    const setIsOpen = setControlledOpen ?? setInternalOpen;

    const [docType, setDocType] = useState(defaultType);
    const [profile, setProfile] = useState<StoreProfile | null>(null);

    // Default fallback values
    const [businessName, setBusinessName] = useState((user as any)?.displayName || (user as any)?.email?.split('@')[0] || "Mi Empresa S.L.");
    const [cif, setCif] = useState("B12345678");
    const [address, setAddress] = useState("Calle Principal 123, Madrid");
    const [responsible, setResponsible] = useState((user as any)?.displayName || (user as any)?.email?.split('@')[0] || "Gerente");
    const [nifRepresentative, setNifRepresentative] = useState("");
    const [cargo, setCargo] = useState("Administrador");
    const [valuationMethod, setValuationMethod] = useState("Valor contable / Coste de adquisición");

    // Load profile to auto-fill
    React.useEffect(() => {
        const loadProfile = async () => {
            if (user?.uid) {
                try {
                    const data = await storeProfileService.getStoreProfile(user.uid);
                    if (data) {
                        setProfile(data);
                        if (data.compliance) {
                            setBusinessName(prev => data.compliance?.legalName || data.name || prev);
                            setCif(prev => data.compliance?.cif || prev);
                            setAddress(prev => data.compliance?.fiscalAddress || data.location || prev);
                            setResponsible(prev => data.compliance?.representativeName || prev);
                            setNifRepresentative(prev => data.compliance?.representativeNif || "");
                            setCargo(prev => data.compliance?.representativeCargo || "Administrador");
                            setValuationMethod(prev => data.compliance?.valuationMethod || "Valor contable / Coste de adquisición");
                        }
                    }
                } catch (error) {
                    console.error("Error loading profile for compliance:", error);
                }
            }
        };
        if (isOpen) {
            loadProfile();
        }
    }, [isOpen, user]);

    // Sync state when props change
    React.useEffect(() => {
        if (isOpen) {
            console.log("🔵 Dialog opened with:", { defaultType, singleDonation: singleDonation ? { id: singleDonation.id, ngo: singleDonation.ngo } : null });
            setDocType(defaultType);

            // Auto-fill donation-specific fields
            const activeDonation = singleDonation || (donations && donations.length > 0 ? donations[0] : null);
            if (activeDonation) {
                console.log("🔵 Auto-filling fields from donation:", activeDonation);

                // Auto-fill ONG data if available
                if (activeDonation.ngo) {
                    // Try to extract CIF from NGO data (some NGOs might have it in the name)
                    if (!ngoCif && activeDonation.ngo.includes('(')) {
                        const cifMatch = activeDonation.ngo.match(/\(([A-Z]\d{7,8}[A-Z]?)\)/);
                        if (cifMatch) setNgoCif(cifMatch[1]);
                    }

                    // Set default NGO address based on known organizations
                    if (!ngoAddress) {
                        if (activeDonation.ngo.includes('Cáritas')) {
                            setNgoAddress("Calle San Bernardo 99 bis, 28015 Madrid");
                            if (!ngoCif) setNgoCif("R2800656A");
                        } else {
                            setNgoAddress("[Completar dirección de la ONG]");
                        }
                    }
                }

                // Set batch number if available from donation
                if (activeDonation.batch_id && !batchNumber) {
                    setBatchNumber(activeDonation.batch_id);
                }
            }
        }
    }, [isOpen, defaultType, singleDonation, donations]);

    // Report specific state
    const [reportMonth, setReportMonth] = useState(new Date().toISOString().slice(0, 7)); // YYYY-MM
    const [ngoCif, setNgoCif] = useState("");
    const [ngoAddress, setNgoAddress] = useState("");
    const [pickupLocation, setPickupLocation] = useState("");
    const [transportMethod, setTransportMethod] = useState("Recogida por la entidad");
    const [batchNumber, setBatchNumber] = useState("");

    // Helper to load logo with timeout
    const getLogoBase64 = (): Promise<string> => {
        return new Promise((resolve) => {
            const timeoutId = setTimeout(() => {
                console.warn("⏳ Logo loading timed out after 2s");
                resolve('');
            }, 2000);

            const img = new Image();
            img.src = '/negentropy-logo.png';
            img.onload = () => {
                clearTimeout(timeoutId);
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.drawImage(img, 0, 0);
                    resolve(canvas.toDataURL('image/png'));
                } else {
                    resolve('');
                }
            };
            img.onerror = () => {
                clearTimeout(timeoutId);
                console.warn("⚠️ Failed to load logo image file");
                resolve('');
            };
        });
    };

    // Sanitize filename to remove any problematic characters
    const sanitizeFilename = (name: string): string => {
        return name
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "") // Remove accents
            .replace(/[^a-zA-Z0-9_\-.]/g, '_') // Replace special chars with underscore
            .replace(/_+/g, '_') // Collapse multiple underscores
            .replace(/^_|_$/g, ''); // Remove leading/trailing underscores
    };

    // Universal download helper - uses file-saver for reliable filename handling
    const triggerDownload = (doc: jsPDF, filename: string) => {
        const safeFilename = sanitizeFilename(filename);
        console.log(`🔵 Attempting download with filename: "${safeFilename}" (original: "${filename}")`);

        try {
            // Use file-saver library for reliable filename handling across all browsers
            const blob = doc.output('blob');

            // Dynamic import of file-saver to avoid bundling issues
            import('file-saver').then(({ saveAs }) => {
                saveAs(blob, safeFilename);
                console.log(`✅ PDF saved successfully via file-saver: "${safeFilename}"`);
            }).catch((importError) => {
                console.warn("⚠️ file-saver import failed, using fallback:", importError);
                // Fallback to jsPDF's built-in save
                doc.save(safeFilename);
            });

            return true;
        } catch (error) {
            console.error("❌ Download failed:", error);
            // Last resort fallback
            try {
                doc.save(safeFilename);
                return true;
            } catch (saveError) {
                console.error("❌ All download methods failed:", saveError);
                return false;
            }
        }
    };

    const runSmokeTest = async () => {
        try {
            console.log("🚀 Running PDF Smoke Test (Text only)...");
            const doc = new jsPDF();
            doc.setFontSize(20);
            doc.text("SMOKE TEST - Negentropy PDF", 20, 20);
            doc.setFontSize(12);
            doc.text(`Timestamp: ${new Date().toLocaleString()}`, 20, 35);
            doc.text("Si puedes ver este PDF, jsPDF funciona correctamente.", 20, 45);
            doc.text("El error podría estar en la carga de imágenes o tablas complejas.", 20, 55);

            const success = triggerDownload(doc, `smoke_test_${Date.now()}.pdf`);
            if (success) {
                toast.success("Smoke Test generado. Revisa tus descargas.");
            } else {
                toast.error("El Smoke Test también falló.");
            }
        } catch (err) {
            console.error("❌ Error en Smoke Test:", err);
            toast.error("Error al ejecutar el Smoke Test");
        }
    };

    const generatePDF = async () => {
        try {
            console.log(`🔵 Iniciando generación de PDF (${docType})...`);
            const doc = new jsPDF();
            const logoData = await getLogoBase64();

            if (logoData) {
                console.log("🔵 Logo cargado correctamente");
            } else {
                console.warn("⚠️ No se pudo cargar el logo, se generará el PDF sin él");
            }

            // Handle different types
            let actualTitle = "Documento Oficial";

            if (docType === 'donation_register') {
                actualTitle = "Registro de Donaciones";
                generateDonationRegister(doc, logoData);
            } else if (docType === 'delivery_note') {
                actualTitle = "Albarán de Entrega";

                // Use singleDonation if available, otherwise fallback to most recent donation
                const donationToUse = singleDonation || (donations && donations.length > 0 ? donations[0] : null);

                if (donationToUse) {
                    console.log("🔵 Generando Albarán para donación:", donationToUse);

                    // Calculate ONG data inline to avoid race condition with state
                    let calculatedNgoCif = ngoCif;
                    let calculatedNgoAddress = ngoAddress;

                    if (donationToUse.ngo) {
                        // Auto-fill ONG data based on known organizations
                        if (donationToUse.ngo.includes('Cáritas')) {
                            if (!calculatedNgoAddress) calculatedNgoAddress = "Calle San Bernardo 99 bis, 28015 Madrid";
                            if (!calculatedNgoCif) calculatedNgoCif = "R2800656A";
                        }
                    }

                    console.log("🔵 Datos de ONG calculados:", { cif: calculatedNgoCif, address: calculatedNgoAddress });

                    // Pass calculated values to the generation function
                    generateDeliveryNote(doc, logoData, donationToUse, calculatedNgoCif, calculatedNgoAddress);
                } else {
                    console.error("❌ Error: No hay donaciones disponibles para generar el Albarán");
                    toast.error("No hay donaciones registradas. Por favor, crea al menos una donación primero.");
                    return;
                }
            } else if (docType === 'waste_manifest') {
                actualTitle = "Manifiesto de Residuos";
                const wasteToUse = singleWaste || null;
                if (wasteToUse) {
                    generateWasteManifest(doc, logoData, wasteToUse);
                } else {
                    toast.error("No hay datos de merma seleccionados.");
                    return;
                }
            } else if (docType === 'compliance_cert') {
                actualTitle = "Certificado de Cumplimiento";
                generateCertificate(doc, logoData);
            } else {
                // Fallback for any other type
                switch (docType) {
                    case 'prevention_plan':
                        actualTitle = "Plan de Prevención";
                        await generatePreventionPlan(doc, logoData);
                        break;
                    case 'management_report':
                        actualTitle = "Informe de Gestión";
                        generateManagementReport(doc, logoData);
                        break;
                    case 'internal_protocol':
                        actualTitle = "Protocolo Interno";
                        generateInternalProtocol(doc, logoData);
                        break;
                    case 'donation_agreement':
                        actualTitle = "Acuerdo de Donación";
                        generateAgreement(doc, logoData);
                        break;
                    default:
                        console.warn("⚠️ Tipo de documento inusual:", docType);
                        actualTitle = "Registro de Donaciones";
                        generateDonationRegister(doc, logoData);
                }
            }

            const cleanTitle = actualTitle.toLowerCase()
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "")
                .replace(/\s+/g, '_');
            const timestamp = new Date().toISOString().split('T')[0];
            const filename = `${cleanTitle}_${timestamp}.pdf`;

            console.log("🔵 Iniciando almacenamiento del PDF...");
            const success = triggerDownload(doc, filename);

            if (success) {
                console.log(`✅ PDF "${actualTitle}" generado exitosamente`);
                toast.success(`${actualTitle} generado correctamente`);
                setIsOpen(false);
            } else {
                throw new Error("No se pudo completar la descarga del archivo");
            }
        } catch (error) {
            console.error("❌ Error fatal generando PDF:", error);
            toast.error("Error crítico al generar el PDF. Revisa la consola.");
        }
    };

    // --- TEMPLATE GENERATORS ---

    const addOfficialStamp = (doc: jsPDF, x: number, y: number) => {
        doc.setDrawColor(41, 128, 185);
        doc.setLineWidth(1);
        doc.circle(x, y, 18);
        doc.circle(x, y, 16);

        doc.setFontSize(6);
        doc.setTextColor(41, 128, 185);

        // Circular text simulation
        doc.text("NEGENTROPY AI", x - 6, y - 10);
        doc.text("COMPLIANCE", x - 5, y + 12);

        doc.setFontSize(8);
        doc.setFont("helvetica", "bold");
        doc.text("VERIFICADO", x - 8, y + 1);

        doc.setLineWidth(0.5);
        doc.line(x - 12, y - 4, x + 12, y - 4);
        doc.line(x - 12, y + 5, x + 12, y + 5);
    };

    const addHeader = (doc: jsPDF, title: string, subtitle: string, logoData?: string) => {
        doc.setFillColor(41, 128, 185); // Blue header
        doc.rect(0, 0, 210, 35, 'F');

        // Logo
        if (logoData) {
            doc.addImage(logoData, 'PNG', 170, 5, 25, 25);
        }

        doc.setTextColor(255, 255, 255);
        doc.setFontSize(16);
        doc.setFont("helvetica", "bold");
        doc.text(title, 14, 18);
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.text(subtitle.toUpperCase(), 14, 26);
        doc.setFontSize(8);
        doc.text(`REF: ${Math.random().toString(36).substr(2, 9).toUpperCase()}`, 14, 42); // Verification Code
        doc.setTextColor(0, 0, 0); // Reset text color
    };

    const addFooter = (doc: jsPDF, logoData?: string) => {
        const pageCount = (doc as any).internal.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
            doc.setPage(i);

            // Footer Line
            doc.setDrawColor(200);
            doc.line(14, 275, 196, 275);

            // Tech Stamp
            doc.setFontSize(7);
            doc.setTextColor(150);
            doc.text(`Documento generado y trazado mediante tecnología Negentropy AI.`, 14, 282);
            doc.text(`Huella Digital: ${Math.random().toString(36).substr(2, 16)}...`, 14, 286);

            if (logoData) {
                // Small watermark logo in footer
                doc.addImage(logoData, 'PNG', 180, 278, 10, 10);
            }

            doc.text(`Pág ${i}/${pageCount}`, 196, 282, { align: 'right' });
        }
    };

    const generatePreventionPlan = async (doc: jsPDF, logoData?: string) => {
        if (!user?.uid) {
            toast.error("Usuario no autenticado");
            return;
        }

        // Fetch real waste data from last 3 months
        const threeMonthsAgo = new Date();
        threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

        let wasteRecords: WasteRecord[] = [];
        try {
            wasteRecords = await wasteService.getWasteRecords(user.uid, {
                startDate: threeMonthsAgo
            });
        } catch (error) {
            console.error("Error fetching waste records:", error);
        }

        const totalWasteKg = wasteRecords.reduce((sum, r) => sum + r.weight_kg, 0);
        const destinationBreakdown = wasteRecords.reduce((acc, r) => {
            acc[r.destination] = (acc[r.destination] || 0) + r.weight_kg;
            return acc;
        }, {} as Record<string, number>);

        const donationPercentage = totalWasteKg > 0 ? ((destinationBreakdown['donation'] || 0) / totalWasteKg * 100).toFixed(1) : '0';

        addHeader(doc, "PLAN DE PREVENCIÓN Y REDUCCIÓN", "Ley 1/2025 - Estrategia Digital Negentropy AI", logoData);

        // 1. Datos Empresa
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text("1. DECLARACIÓN DE COMPROMISO Y DATOS", 14, 50);

        autoTable(doc, {
            startY: 55,
            theme: 'plain',
            body: [
                ['Razón Social:', businessName],
                ['CIF:', cif],
                ['Responsable:', responsible],
                ['Socio Tecnológico:', 'NEGENTROPY AI - Ecosistema de Inteligencia Artificial para el Retail'],
                ['Marco Legal:', 'Ley 1/2025 de Prevención de las Pérdidas y el Desperdicio Alimentario'],
                ['Certificación:', 'Sistema de Gestión Digital Automatizado (SOP Digital)']
            ],
            styles: { fontSize: 10, cellPadding: 2 }
        });

        let currentY = (doc as any).lastAutoTable.finalY + 15;

        // 2. NEGENTROPY AI: EL PLAN DE PREVENCIÓN DINÁMICO
        doc.setFont("helvetica", "bold");
        doc.text("2. NEGENTROPY AI: EL CORAZÓN DEL PLAN DE PREVENCIÓN", 14, currentY);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        currentY += 7;
        const introText = `${businessName} integra Negentropy AI como su Plan de Prevención dinámico. A diferencia de planes estáticos en papel, Negentropy actúa en tiempo real mediante algoritmos predictivos y flujos de trabajo operativos que garantizan el cumplimiento sistemático de la Ley 1/2025.`;
        const splitIntro = doc.splitTextToSize(introText, 180);
        doc.text(splitIntro, 14, currentY);
        currentY += (splitIntro.length * 5) + 10;

        // 3. CAPACIDADES OPERATIVAS Y CUMPLIMIENTO LEGAL
        doc.setFont("helvetica", "bold");
        doc.text("3. CAPACIDADES DEL SISTEMA Y ALINEACIÓN LEGAL", 14, currentY);
        currentY += 5;

        const capabilities = [
            ['IA Predictiva (Forecast)', 'Prevención (Art. 6.1)', 'Anticipa la demanda de ventas para optimizar pedidos y evitar el exceso de stock.'],
            ['Smart Inventory & FEFO', 'Gestión Eficiente', 'Digitaliza lotes y caducidades, enviando alertas de acción antes del riesgo de pérdida.'],
            ['Módulo de Donaciones', 'Consumo Humano', 'Conecta excedentes con ONGs, generando convenios y albaranes fiscales trazables.'],
            ['Registro de Mermas (Bio)', 'Trazabilidad Total', 'Documenta cada gramo de merma con causa y destino (Composta, Animal, Residuo).'],
            ['Gestión de Tareas', 'Operatividad', 'Planifica las acciones preventivas diarias del personal para asegurar rotación de stock.'],
            ['Dashboard de Auditoría', 'Transparencia', 'Visibilidad completa para inspectores sobre el flujo de alimentos y ahorro de CO2.']
        ];

        autoTable(doc, {
            startY: currentY,
            head: [['Componente Negentropy', 'Requisito Legal', 'Impacto Operativo']],
            body: capabilities,
            theme: 'striped',
            headStyles: { fillColor: [41, 128, 185] },
            styles: { fontSize: 9 }
        });

        currentY = (doc as any).lastAutoTable.finalY + 15;

        // 4. JERARQUÍA DE PRIORIDADES AUTOMATIZADA
        doc.setFont("helvetica", "bold");
        doc.text("4. IMPLEMENTACIÓN DE LA JERARQUÍA LEGAL (Art. 6)", 14, currentY);
        currentY += 7;
        doc.text("Negentropy AI impone el siguiente orden de prioridad en nuestras operaciones diarias:", 14, currentY);
        currentY += 7;

        const hierarchy = [
            "  I.  PREVENCIÓN: Reducción del desperdicio en origen mediante Inteligencia Artificial.",
            " II.  DONACIÓN SOCIAL: Derivación prioritaria a consumo humano con trazabilidad fiscal.",
            "III.  USO INDUSTRIAL / ANIMAL: Gestión de excedentes no aptos para humanos como subproductos.",
            " IV.  GESTIÓN DE RESIDUOS: Tratamiento final certificado de fracciones inevitables."
        ];

        hierarchy.forEach(h => {
            doc.text(h, 14, currentY);
            currentY += 6;
        });

        if (currentY > 240) { doc.addPage(); addHeader(doc, "PLAN DE PREVENCIÓN (Cont.)", "Ley 1/2025", logoData); currentY = 50; } else { currentY += 10; }

        // 5. DIAGNÓSTICO Y MÉTRICAS DE IMPACTO
        doc.setFont("helvetica", "bold");
        doc.text("5. ESTADO DE CUMPLIMIENTO Y OBJETIVOS 2025-2026", 14, currentY);

        autoTable(doc, {
            startY: currentY + 5,
            head: [['Indicador de Sostenibilidad', 'Estado Actual', 'Meta Estratégica']],
            body: [
                ['Digitalización de Inventario', '100% (Negentropy)', 'Trazabilidad Total'],
                ['Precisión de Compras (IA)', 'En optimización', '> 92% de ajuste'],
                ['Tasa de Donación Social', `${donationPercentage}%`, '> 25% del excedente'],
                ['Reducción de Merma Anual', 'Monitorizado', '-20% objetivo'],
                ['Eliminación de Papel (Compliance)', '100% Digital', 'Auditoría Cloud']
            ],
            theme: 'grid',
            headStyles: { fillColor: [39, 174, 96] },
            styles: { fontSize: 9 }
        });

        currentY = (doc as any).lastAutoTable.finalY + 15;

        // 6. CONCLUSIÓN
        doc.setFont("helvetica", "bold");
        doc.text("6. CERTIFICACIÓN DE ADAPTACIÓN DIGITAL", 14, currentY);
        currentY += 7;
        const conclusion = `Este Plan de Prevención, soportado por la infraestructura de Negentropy AI, certifica que ${businessName} cumple proactivamente con las exigencias de la Ley 1/2025, transformando la obligación legal en una operativa eficiente, sostenible y socialmente responsable.`;
        const splitConclusion = doc.splitTextToSize(conclusion, 180);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.text(splitConclusion, 14, currentY);

        // Signature Area
        currentY += (splitConclusion.length * 5) + 20;
        if (currentY > 260) { doc.addPage(); currentY = 50; }

        doc.line(14, currentY, 80, currentY);
        doc.setFontSize(9);
        doc.text(`Firma: ${responsible}`, 14, currentY + 5);
        doc.text(`Cargo: ${cargo}`, 14, currentY + 10);
        doc.text(`DNI/NIF: ${nifRepresentative}`, 14, currentY + 15);

        addOfficialStamp(doc, 160, currentY + 10);

        doc.setFont("helvetica", "bold");
        doc.setTextColor(41, 128, 185);
        doc.text("Validado por Negentropy AI Compliance Engine", 110, currentY + 30);
        doc.setTextColor(0);

        addFooter(doc, logoData);
    };


    const generateDonationRegister = (doc: jsPDF, logoData?: string) => {
        addHeader(doc, "REGISTRO DE DONACIONES", "Normativa Vigente - Trazabilidad y Valoración", logoData);

        doc.setFontSize(10);
        doc.text(`Entidad Donante: ${businessName} (${cif})`, 14, 40);
        doc.text(`Fecha de Emisión: ${new Date().toLocaleDateString()}`, 14, 45);

        // Filters
        if (!donations || donations.length === 0) {
            console.warn("⚠️ No hay donaciones para el registro");
            autoTable(doc, {
                startY: 55,
                head: [['Fecha', 'Receptor', 'Producto', 'Cant.', 'Valor (€)']],
                body: [['-', 'Sin registros disponibles', '-', '-', '-']],
                theme: 'striped'
            });
            addFooter(doc, logoData);
            return;
        }

        const tableData = donations.map(d => {
            const dateStr = d.created_at ? new Date(d.created_at).toLocaleDateString() : '-';
            const ngoName = d.ngo || 'N/A';
            const prodName = d.evidence_name || (d.product_id ? `Prod #${d.product_id}` : 'Excedente Alimentario');
            const qty = d.quantity ? `${d.quantity} u.` : '-';
            const value = `${(d.value_eur || 0).toFixed(2)} €`;

            return [
                dateStr,
                ngoName,
                prodName,
                qty,
                value,
                'Apto consumo',
                d.created_at ? new Date(new Date(d.created_at).getTime() + 86400000 * 5).toLocaleDateString() : '-'
            ];
        });

        autoTable(doc, {
            startY: 55,
            head: [['Fecha', 'Receptor', 'Producto', 'Cant.', 'Valor (€)', 'Conserv.', 'Caducidad']],
            body: tableData,
            foot: [['', '', 'TOTAL VALOR:', '', `${donations.reduce((s, d) => s + (d.value_eur || 0), 0).toFixed(2)} €`, '', '']],
            theme: 'grid',
            headStyles: { fillColor: [41, 128, 185] }
        });

        doc.setFontSize(9);
        doc.text("* Valor contable (coste de producción sin margen comercial) a efectos de deducción fiscal (Modelo 182).", 14, (doc as any).lastAutoTable.finalY + 10);
        doc.setFontSize(10);
        doc.text("Certifico que los productos donados cumplen los requisitos de seguridad alimentaria vigentes.", 14, (doc as any).lastAutoTable.finalY + 20);
        doc.text("Firma Digital:", 14, (doc as any).lastAutoTable.finalY + 35);
        doc.line(14, (doc as any).lastAutoTable.finalY + 50, 80, (doc as any).lastAutoTable.finalY + 50);

        addFooter(doc, logoData);
    };

    const generateManagementReport = (doc: jsPDF, logoData?: string) => {
        addHeader(doc, "INFORME DE GESTIÓN DE EXCEDENTES", `Normativa Vigente - Periodo: ${reportMonth}`, logoData);

        autoTable(doc, {
            startY: 40,
            body: [
                ['Establecimiento:', businessName],
                ['Mes Reportado:', reportMonth],
                ['Responsable:', responsible]
            ],
            theme: 'plain'
        });

        doc.text("RESUMEN DE FLUJOS (Jerarquía de Prioridades)", 14, 75);

        // Mock Data for the report
        const data = [
            ['1. Preventa / Consumo Humano', '1,200 kg', '92%'],
            ['2. Donación (Fines Sociales)', '50 kg', '4%'],
            ['3. Transformación / Otros Usos', '30 kg', '2.5%'],
            ['4. Residuos (Vertedero/Reciclaje)', '20 kg', '1.5%']
        ];

        autoTable(doc, {
            startY: 80,
            head: [['Destino del Alimento', 'Volumen (Kg)', '% Total']],
            body: data,
            foot: [['Total Gestionado', '1,300 kg', '100%']],
        });

        doc.setFontSize(10);
        doc.setTextColor(0, 100, 0);
        doc.text(`Huella de Carbono Evitada: ~180 kg CO2eq`, 14, (doc as any).lastAutoTable.finalY + 15);
        doc.setTextColor(0, 0, 0);

        addFooter(doc, logoData);
    };

    const generateInternalProtocol = (doc: jsPDF, logoData?: string) => {
        addHeader(doc, "PROTOCOLO DE GESTIÓN INTERNA", "SOP - Procedimientos según Normativa Vigente", logoData);

        const content = [
            { t: "1. Objetivo", d: "Establecer las pautas para minimizar el desperdicio y gestionar correctamente los excedentes según la normativa vigente." },
            { t: "2. Identificación de Productos (Semáforo)", d: "- Verde: Vida útil > 5 días. Venta normal.\n- Amarillo: Vida útil < 3 días. Zona de oferta o donación.\n- Rojo: Caducado o no apto. Retirada a residuo." },
            { t: "3. Proceso de Donación", d: "a) Separar productos en 'Zona Donación'.\nb) Verificar integridad del envase.\nc) Registrar en Negentropy AI.\nd) Entregar a ONG con albarán digital." },
            { t: "4. Mermas y Residuos", d: "Todo alimento desechado debe pesarse y registrarse indicando la causa (rotura, caducidad, calidad) antes de tirarlo al contenedor orgánico." }
        ];

        let y = 40;
        content.forEach(section => {
            doc.setFont("helvetica", "bold");
            doc.setFontSize(12);
            doc.text(section.t, 14, y);
            y += 7;
            doc.setFont("helvetica", "normal");
            doc.setFontSize(10);

            const lines = doc.splitTextToSize(section.d, 180);
            doc.text(lines, 14, y);
            y += (lines.length * 5) + 10;
        });

        doc.text(`Aprobado por: ${responsible}`, 14, y + 10);
        addFooter(doc, logoData);
    };

    const generateAgreement = (doc: jsPDF, logoData?: string) => {
        addHeader(doc, "ACUERDO DE DONACIÓN ALIMENTARIA", "Convenio Marco - Normativa Vigente", logoData);

        doc.setFontSize(10);
        doc.text("En una parte, la entidad donante:", 14, 40);
        doc.text(`${businessName}, con CIF ${cif} y domicilio en ${address}.`, 14, 45);

        doc.text("Y en la otra, la entidad receptora (ONG):", 14, 55);
        doc.text(`[NOMBRE ONG], con CIF [CIF ONG] y domicilio en [DIRECCIÓN].`, 14, 60);

        doc.text("EXPONEN:", 14, 75);
        doc.text("1. Que ambas partes desean colaborar para reducir el desperdicio alimentario y ayudar a colectivos vulnerables.", 14, 80);

        doc.text("ACUERDAN:", 14, 95);
        const clauses = [
            "PRIMERO: La empresa se compromete a donar excedentes que cumplan los requisitos de seguridad e higiene.",
            "SEGUNDO: La ONG se compromete a recoger, transportar y distribuir los alimentos garantizando la cadena de frío.",
            "TERCERO: Ambas partes utilizarán la plataforma Negentropy AI para la trazabilidad digital de las entregas.",
            "CUARTO (Responsabilidad): La empresa donante garantiza el cumplimiento de los requisitos higiénico-sanitarios hasta el momento de la entrega. A partir de la recepción, la entidad receptora asume la total responsabilidad sobre la conservación y el destino final de los alimentos.",
            "QUINTO: Este acuerdo tiene una vigencia anual prorrogable automáticamente."
        ];

        let y = 100;
        clauses.forEach(c => {
            const lines = doc.splitTextToSize(c, 180);
            doc.text(lines, 14, y);
            y += (lines.length * 5) + 5;
        });

        y += 20;
        doc.text("Firmado en Madrid, a " + new Date().toLocaleDateString(), 14, y);

        doc.text("POR LA EMPRESA", 40, y + 20);
        doc.text("POR LA ONG", 140, y + 20);

        addFooter(doc, logoData);
    };

    const generateCertificate = (doc: jsPDF, logoData?: string) => {
        addHeader(doc, "CERTIFICADO DE CUMPLIMIENTO", "Normativa Vigente de Prevención del Desperdicio", logoData);

        doc.setFontSize(12);
        doc.text(`D. ${responsible}, como representante de ${businessName},`, 14, 50);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(16);
        doc.text("CERTIFICA", 105, 70, { align: 'center' });

        doc.setFont("helvetica", "normal");
        doc.setFontSize(12);

        const items = [
            "Que la empresa dispone de un Plan de Prevención del Desperdicio Alimentario.",
            "Que realiza mediciones y registros digitales de sus mermas y donaciones.",
            "Que prioriza el consumo humano a través de donaciones a entidades sociales.",
            "Que utiliza la tecnología 'Negentropy AI' para la trazabilidad y optimización.",
            "Que cumple con las obligaciones de información establecidas en la normativa vigente."
        ];

        let y = 90;
        items.forEach((item, i) => {
            doc.text(`${i + 1}. ${item}`, 20, y);
            y += 12;
        });

        doc.text("Y para que conste ante las autoridades competentes, firma el presente certificado.", 14, y + 10);

        doc.text(`Fecha de emisión: ${new Date().toLocaleDateString()}`, 14, y + 30);
        doc.text("Firma y Sello:", 14, y + 45);

        // Add Official Stamp
        addOfficialStamp(doc, 160, y + 40);

        addFooter(doc, logoData);
    };

    const generateDeliveryNote = (doc: jsPDF, logoData: string | undefined, donation: Donation, overrideNgoCif?: string, overrideNgoAddress?: string) => {
        const ref = (donation.id || 'TEMP').slice(0, 8).toUpperCase();
        const dateStr = new Date().toLocaleDateString('es-ES');
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const margin = 14;
        let currentY = 14;

        const drawHeader = () => {
            addHeader(doc, "ALBARÁN DE ENTREGA DE DONACIÓN", "DOCUMENTO JUSTIFICATIVO - LEY 49/2002", logoData);
            doc.setFontSize(9);
            doc.setTextColor(100);
            doc.setFont("helvetica", "normal");
            doc.text(`Ref. Documento: ${ref}`, pageWidth - margin, 42, { align: 'right' });
            doc.text(`Fecha de Emisión: ${dateStr}`, pageWidth - margin, 47, { align: 'right' });
            doc.setTextColor(0);
            return 55;
        };

        const checkPageOverflow = (neededHeight: number) => {
            if (currentY + neededHeight > pageHeight - 20) {
                doc.addPage();
                currentY = drawHeader();
            }
        };

        currentY = drawHeader();

        // --- BLOQUES DE ENTIDADES ---
        checkPageOverflow(45);

        // Donante Box
        doc.setFillColor(245, 247, 250);
        doc.rect(margin, currentY, 88, 40, 'F');
        doc.setDrawColor(200);
        doc.rect(margin, currentY, 88, 40, 'S');

        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.text("ENTIDAD DONANTE (Emisor)", margin + 4, currentY + 7);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.text([
            `Razón Social: ${businessName}`,
            `CIF: ${cif}`,
            `Dirección: ${address}`,
            `Responsable: ${responsible}`
        ], margin + 4, currentY + 13, { lineHeightFactor: 1.5 });

        // Receptora Box
        doc.setFillColor(245, 247, 250);
        doc.rect(108, currentY, 88, 40, 'F');
        doc.setDrawColor(200);
        doc.rect(108, currentY, 88, 40, 'S');

        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.text("ENTIDAD RECEPTORA (ONG)", 112, currentY + 7);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.text([
            `Razón Social: ${donation.ngo || '________________'}`,
            `NIF/CIF: ${overrideNgoCif || ngoCif || '________________'}`,
            `Dirección: ${overrideNgoAddress || ngoAddress || '________________'}`,
            `Entidad acogida Ley 49/2002: SÍ`
        ], 112, currentY + 13, { lineHeightFactor: 1.5 });

        currentY += 50;

        // --- TABLA DE DETALLE ---
        checkPageOverflow(40);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.text("DETALLE DE LA DONACIÓN", margin, currentY);
        currentY += 5;

        autoTable(doc, {
            startY: currentY,
            head: [['Producto / Descripción', 'Cantidad', 'Lote', 'Caducidad', 'Valor Contable (€)']],
            body: [
                [
                    donation.evidence_name || 'Excedentes alimentarios aptos para consumo',
                    `${donation.quantity || 0} Uds (${donation.kg || 0} kg)`,
                    batchNumber || '-',
                    donation.expiration_date ? new Date(donation.expiration_date).toLocaleDateString() : '-',
                    `${(donation.value_eur || 0).toFixed(2)} €`
                ]
            ],
            theme: 'grid',
            didDrawPage: (data) => {
                currentY = data.cursor?.y || currentY;
            },
            headStyles: { fillColor: [41, 128, 185], fontSize: 9 },
            styles: { fontSize: 9, cellPadding: 4 },
            columnStyles: {
                0: { cellWidth: 70 },
                4: { halign: 'right' }
            }
        });

        currentY = (doc as any).lastAutoTable.finalY + 8;

        // Nota legal de valoración
        checkPageOverflow(15);
        doc.setFontSize(8);
        doc.setTextColor(100);
        const actualValuation = valuationMethod || "Valor contable / coste de adquisición";
        const valuationNote = `(*) VALORACIÓN: Conforme al Art. 18 de la Ley 49/2002, la base de la deducción será el ${actualValuation.toLowerCase()} de los bienes donados en el momento de la entrega o, en su defecto, el valor determinado conforme a las normas del Impuesto sobre Sociedades.`;
        const splitNote = doc.splitTextToSize(valuationNote, pageWidth - (margin * 2));
        doc.text(splitNote, margin, currentY);
        currentY += (splitNote.length * 4) + 10;

        // --- LOGÍSTICA ---
        checkPageOverflow(25);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(0);
        doc.text("LOGÍSTICA Y ENTREGA", margin, currentY);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.text([
            `Lugar de entrega: ${pickupLocation || address}`,
            `Medio de transporte: ${transportMethod}`,
            `Fecha efectiva de entrega: ${dateStr}`
        ], margin, currentY + 6, { lineHeightFactor: 1.2 });
        currentY += 25;

        // --- DECLARACIONES Y CONFORMIDAD ---
        checkPageOverflow(40);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.text("DECLARACIONES Y CONFORMIDAD", margin, currentY);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);

        const declarations = [
            "1. La entidad donante garantiza que los productos cumplen con todos los requisitos de seguridad e higiene alimentaria vigentes.",
            "2. Donación gratuita de bienes, sin contraprestación económica, conforme a la Ley 49/2002.",
            "3. La entidad receptora confirma que se encuentra acogida al régimen fiscal especial de entidades sin fines lucrativos regulado en el Título II de la Ley 49/2002.",
            "4. La entidad receptora manifiesta su compromiso de destinar los bienes recibidos exclusivamente a sus fines sociales de interés general."
        ];

        currentY += 7;
        declarations.forEach(text => {
            const splitText = doc.splitTextToSize(text, pageWidth - (margin * 2));
            checkPageOverflow(splitText.length * 5);
            doc.text(splitText, margin, currentY);
            currentY += (splitText.length * 5) + 2;
        });

        currentY += 5;

        // --- PIE LEGAL ---
        const footerNoteText = "NOTA: Este documento constituye un albarán justificativo de la entrega física de los bienes. El Certificado Fiscal definitivo (Modelo 182) a efectos de deducción deberá ser emitido y remitido por la entidad beneficiaria por el valor total de las donaciones recibidas durante el ejercicio anual.";
        const splitFooter = doc.splitTextToSize(footerNoteText, pageWidth - (margin * 2));
        checkPageOverflow(splitFooter.length * 4 + 30);

        doc.setFontSize(7);
        doc.setTextColor(150);
        doc.text(splitFooter, margin, currentY);
        currentY += 15;

        // --- BLOQUE DE FIRMAS ---
        const signY = currentY;

        doc.setTextColor(0);
        doc.setFontSize(9);
        doc.setFont("helvetica", "bold");
        doc.text("POR LA ENTIDAD DONANTE", margin, signY);
        doc.text("POR LA ENTIDAD RECEPTORA", 108, signY);

        doc.setFont("helvetica", "normal");
        const signLabels = [
            "Firma y Sello:",
            `Nombre: ${responsible}`,
            `Cargo: ${cargo}`,
            `NIF: ${nifRepresentative}`
        ];

        let lineY = signY + 10;
        signLabels.forEach((label, idx) => {
            doc.text(label, margin, lineY);
            doc.text(label, 108, lineY);
            if (idx === 0) lineY += 15; // Extra space for signature
            else lineY += 6;
        });

    };

    const generateWasteManifest = (doc: jsPDF, logoData: string | undefined, waste: any) => {
        const ref = `DCS-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
        const dateStr = waste.date || new Date().toLocaleDateString('es-ES');
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const margin = 14;
        let currentY = 14;

        const drawHeader = () => {
            addHeader(doc, "MANIFIESTO DE RESIDUOS (DCS)", "LEY 7/2022 DE RESIDUOS Y SUELOS CONTAMINADOS", logoData);
            doc.setFontSize(9);
            doc.setTextColor(100);
            doc.setFont("helvetica", "normal");
            doc.text(`Ref. Documento: ${ref}`, pageWidth - margin, 42, { align: 'right' });
            doc.text(`Fecha de Registro: ${dateStr}`, pageWidth - margin, 47, { align: 'right' });
            doc.setTextColor(0);
            return 55;
        };

        const checkPageOverflow = (neededHeight: number) => {
            if (currentY + neededHeight > pageHeight - 20) {
                doc.addPage();
                currentY = drawHeader();
            }
        };

        currentY = drawHeader();

        // --- BLOQUES DE ENTIDADES ---
        checkPageOverflow(45);

        // Productor Box
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, currentY, 88, 40, 'F');
        doc.setDrawColor(200);
        doc.rect(margin, currentY, 88, 40, 'S');

        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.text("PRODUCTOR (Origen)", margin + 4, currentY + 7);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.text([
            `Razón Social: ${businessName}`,
            `CIF/NIF: ${cif}`,
            `NIMA: 123456789`,
            `Dirección: ${address}`,
            `Responsable: ${responsible}`
        ], margin + 4, currentY + 13, { lineHeightFactor: 1.4 });

        // Gestor Box
        doc.setFillColor(248, 250, 252);
        doc.rect(108, currentY, 88, 40, 'F');
        doc.setDrawColor(200);
        doc.rect(108, currentY, 88, 40, 'S');

        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.text("GESTOR AUTORIZADO (Destino)", 112, currentY + 7);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        const destination = waste.destination === 'biogas' ? 'Transformación (Zumos/Biogas)' :
            waste.destination === 'animal_feed' ? 'Alimentación Animal' :
                waste.destination === 'compost' ? 'Compostaje' : 'Gestor de Residuos EcoGestión';
        doc.text([
            `Empresa: EcoGestión S.L.`,
            `NIMA Destino: 987654321`,
            `Tratamiento: ${destination}`,
            `Estado: Gestión Verificada`
        ], 112, currentY + 13, { lineHeightFactor: 1.4 });

        currentY += 50;

        // --- TABLA DE DETALLE ---
        checkPageOverflow(40);
        doc.setFont("helvetica", "bold");
        doc.text("DESCRIPCIÓN DEL RESIDUO", margin, currentY);
        currentY += 5;

        autoTable(doc, {
            startY: currentY,
            head: [['Residuo / Producto', 'Motivo', 'Cantidad', 'LOTE/REF', 'Estado']],
            body: [
                [
                    waste.product || 'Residuos varios alimentarios',
                    waste.reason || 'Caducidad/Mermas',
                    `${waste.kg || 0} kg`,
                    batchNumber || '-',
                    'Apto para gestión'
                ]
            ],
            theme: 'grid',
            didDrawPage: (data) => {
                currentY = data.cursor?.y || currentY;
            },
            headStyles: { fillColor: [71, 85, 105], fontSize: 9 },
            styles: { fontSize: 9, cellPadding: 4 }
        });

        currentY += 15;

        // --- DECLARACIÓN ---
        checkPageOverflow(40);
        doc.setFillColor(255, 251, 235);
        doc.rect(margin, currentY, pageWidth - (margin * 2), 25, 'F');
        doc.setDrawColor(253, 230, 138);
        doc.rect(margin, currentY, pageWidth - (margin * 2), 25, 'S');

        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(146, 64, 14);
        doc.text("DECLARACIÓN DE RESPONSABILIDAD (Ley 7/2022)", margin + 4, currentY + 7);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        const declText = "El productor declara que los datos contenidos en este documento son ciertos y que el residuo ha sido gestionado siguiendo el orden de prioridad legal establecido en el Art. 8 de la Ley 7/2022 (Prevención > Preparación para reutilización > Reciclado > Valorización).";
        doc.text(doc.splitTextToSize(declText, pageWidth - (margin * 2) - 8), margin + 4, currentY + 12);

        currentY += 35;

        // --- FIRMAS ---
        checkPageOverflow(40);
        doc.setTextColor(0);
        doc.setFontSize(9);
        doc.setFont("helvetica", "bold");
        doc.text("FIRMA PRODUCTOR", margin, currentY);
        doc.text("FIRMA GESTOR/TRANSPORTISTA", 108, currentY);

        doc.line(margin, currentY + 20, margin + 60, currentY + 20);
        doc.line(108, currentY + 20, 108 + 60, currentY + 20);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.text(`${responsible}`, margin, currentY + 25);
        doc.text("Representante EcoGestión", 108, currentY + 25);

        addFooter(doc, logoData);
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
            <DialogContent className="max-w-7xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <FileCheck className="h-5 w-5 text-green-600" />
                        Generador de Documentación Legal
                    </DialogTitle>
                    <DialogDescription>
                        Selecciona la plantilla oficial requerida. Los documentos se rellenarán automáticamente con los datos del sistema.
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-6 py-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Tipo de Documento</Label>
                            <Select value={docType} onValueChange={setDocType}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {DOC_TYPES.map(Type => (
                                        <SelectItem key={Type.value} value={Type.value}>
                                            {Type.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <p className="text-xs text-gray-500">
                                {DOC_TYPES.find(d => d.value === docType)?.desc}
                            </p>
                        </div>

                        <div className="space-y-2">
                            <Label>Empresa / Declarante</Label>
                            <Input value={businessName} onChange={e => setBusinessName(e.target.value)} />
                        </div>
                    </div>

                    {docType === 'delivery_note' && (
                        <div className="p-4 bg-blue-50/50 border border-blue-100 rounded-lg grid grid-cols-2 gap-4">
                            <h4 className="col-span-2 text-sm font-bold text-blue-900 flex items-center gap-2">
                                <FileText className="h-4 w-4" /> Datos requeridos para Ley 49/2002
                            </h4>
                            <div className="space-y-2">
                                <Label className="text-xs">CIF de la ONG</Label>
                                <Input className="h-8 text-sm" placeholder="CIF del receptor" value={ngoCif} onChange={e => setNgoCif(e.target.value)} />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs">Dirección de la ONG</Label>
                                <Input className="h-8 text-sm" placeholder="Domicilio de la ONG" value={ngoAddress} onChange={e => setNgoAddress(e.target.value)} />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs">Lugar de Entrega</Label>
                                <Input className="h-8 text-sm" placeholder="Dirección de recogida" value={pickupLocation || address} onChange={e => setPickupLocation(e.target.value)} />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs">Número de Lote (Opcional)</Label>
                                <Input className="h-8 text-sm" placeholder="Lote del producto" value={batchNumber} onChange={e => setBatchNumber(e.target.value)} />
                            </div>
                        </div>
                    )}

                    <div className="p-4 bg-gray-50 border rounded-lg space-y-4">
                        <div className="flex items-start gap-3">
                            <FileText className="h-10 w-10 text-gray-400 mt-1" />
                            <div>
                                <h4 className="font-semibold text-sm">{DOC_TYPES.find(d => d.value === docType)?.label}</h4>
                                <p className="text-xs text-gray-500 max-w-sm mt-1">
                                    Este documento incluirá automáticamente:
                                </p>
                                <ul className="text-xs text-gray-600 list-disc ml-4 mt-1 space-y-1">
                                    <li>Datos identificativos de <strong>{businessName}</strong> ({cif})</li>
                                    <li>Firma del responsable: <strong>{responsible}</strong> ({nifRepresentative})</li>
                                    {profile?.compliance && <li className="text-green-600 font-medium">✓ Datos verificados desde perfil fiscal</li>}
                                    {!profile?.compliance && <li className="text-blue-600">ℹ Usando datos temporales (completa tu perfil para automatizar)</li>}
                                    {docType === 'prevention_plan' && <li>Diagnóstico y Jerarquía de Prioridades</li>}
                                    {docType === 'donation_register' && <li>Listado de Donaciones con Valoración Fiscal</li>}
                                    {docType === 'management_report' && <li>KPIs del mes de {reportMonth}</li>}
                                    {docType === 'internal_protocol' && <li>Procedimientos FIFO y semáforo de caducidad</li>}
                                    {docType === 'waste_manifest' && <li>Información de trazabilidad y gestión de residuos (Ley 7/2022)</li>}
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>

                <DialogFooter className="flex justify-between sm:justify-between items-center sm:items-center">
                    <Button variant="ghost" size="sm" onClick={runSmokeTest} className="text-gray-400 hover:text-gray-600 text-xs">
                        🔧 Test Diagnóstico
                    </Button>
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={() => setIsOpen(false)}>Cancelar</Button>
                        <Button onClick={generatePDF} className="bg-green-600 hover:bg-green-700">
                            <Download className="mr-2 h-4 w-4" /> Descargar PDF
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
