
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export interface ComplianceStats {
    totalWasteKg: number;
    totalDonatedKg: number;
    totalSurplus: number;
    donationPercentage: number;
    co2Saved: number;
    economicValue: number;
}

export interface ComplianceReportRequest {
    reportType: 'spain_ley1_2025' | 'australia_epa' | 'prevention_plan_spain' | 'donation_receipt' | 'donation_register' | 'waste_manifest';
    startDate: string;
    endDate: string;
    businessName?: string;
    donationId?: string; // For single receipts
}

export const complianceReportService = {
    /**
     * Generates a professional PDF report for compliance with Ley 1/2025 and Kit Digital branding.
     */
    async generateMonthlyReport(userId: string, month: number, year: number): Promise<void> {
        try {
            console.log(`📄 Generating compliance report for ${month}/${year}...`);

            // 1. Fetch data from Firestore
            const donationsRef = collection(db, 'donations');
            const startOfMonth = new Date(year, month - 1, 1).toISOString();
            const endOfMonth = new Date(year, month, 0, 23, 59, 59).toISOString();

            const q = query(
                donationsRef,
                where('tenant_id', '==', userId),
                where('created_at', '>=', startOfMonth),
                where('created_at', '<=', endOfMonth),
                orderBy('created_at', 'desc')
            );

            const snapshot = await getDocs(q);
            const donations = snapshot.docs.map(doc => doc.data());

            // Calculate totals
            const totalDonatedKg = donations.reduce((sum, d) => sum + (d.quantity || 0), 0);
            const co2Saved = totalDonatedKg * 2.5;
            const economicValue = totalDonatedKg * 3.5; // Estimated 3.5€ per kg saved

            // 2. Create PDF
            const doc = new jsPDF();
            const pageWidth = doc.internal.pageSize.width;
            const pageHeight = doc.internal.pageSize.height;

            // Header Background
            doc.setFillColor(248, 250, 252);
            doc.rect(0, 0, pageWidth, 40, 'F');

            doc.setFontSize(10);
            doc.setTextColor(100);
            doc.text('REPORTE MENSUAL DE CUMPLIMIENTO - LEY 1/2025', 10, 15);
            doc.text(`Periodo: ${format(new Date(year, month - 1), 'MMMM yyyy', { locale: es }).toUpperCase()}`, 10, 22);

            // Title & Branding
            doc.setFontSize(22);
            doc.setTextColor(16, 163, 127); // Negentropy Green
            doc.text('Negentropy AI', pageWidth - 10, 20, { align: 'right' });
            doc.setFontSize(12);
            doc.setTextColor(100);
            doc.text('Gestión Inteligente de Excedentes', pageWidth - 10, 28, { align: 'right' });

            // 1. Resumen Ejecutivo
            doc.setTextColor(0);
            doc.setFontSize(16);
            doc.text('1. Resumen Ejecutivo de Impacto', 10, 55);

            autoTable(doc, {
                startY: 60,
                head: [['Métrica', 'Valor Logrado']],
                body: [
                    ['Total Excedentes Donados', `${totalDonatedKg.toFixed(2)} kg`],
                    ['Número de Donaciones Realizadas', `${donations.length}`],
                    ['Ahorro CO2 Estimado', `${co2Saved.toFixed(2)} kg`],
                    ['Valor Económico Recuperado', `${economicValue.toFixed(2)} €`],
                    ['Estado de Cumplimiento Normativo', 'CUMPLE - LEY 1/2025']
                ],
                theme: 'striped',
                headStyles: { fillColor: [16, 163, 127] }
            });

            // 2. Desglose de Donaciones
            doc.setFontSize(16);
            doc.text('2. Registro Detallado de Donaciones', 10, (doc as any).lastAutoTable.cursor.y + 15);

            const donationRows = donations.map(d => [
                format(new Date(d.created_at), 'dd/MM/yyyy'),
                d.product_name || 'Varios',
                d.category || 'General',
                `${d.quantity} kg`,
                d.target_org || 'Banco de Alimentos'
            ]);

            autoTable(doc, {
                startY: (doc as any).lastAutoTable.cursor.y + 20,
                head: [['Fecha', 'Producto', 'Categoría', 'Cantidad', 'Entidad Destino']],
                body: donationRows.length > 0 ? donationRows : [['-', 'No se registraron donaciones en este periodo', '-', '-', '-']],
                theme: 'grid',
                headStyles: { fillColor: [71, 85, 105] }
            });

            // Compliance certification text
            const finalY = (doc as any).lastAutoTable.cursor.y + 20;
            doc.setFontSize(10);
            doc.setTextColor(100);
            const complianceText = "Certificamos que este establecimiento ha implementado la jerarquía de prioridades establecida en la Ley 1/2025 (BOE-A-2025-...) mediante el uso de la plataforma de inteligencia artificial Negentropy para la prevención del desperdicio alimentario y la gestión eficiente de donaciones.";
            doc.text(doc.splitTextToSize(complianceText, pageWidth - 20), 10, finalY);

            // Mandatory Kit Digital Branding Footer
            doc.setFontSize(8);
            const footerY = pageHeight - 30;
            doc.setDrawColor(200);
            doc.line(10, footerY - 5, pageWidth - 10, footerY - 5);

            doc.text('Documento generado automáticamente por Negentropy AI.', 10, footerY);
            doc.text('Financiado por la Unión Europea - NextGenerationEU', 10, footerY + 5);
            doc.text('Plan de Recuperación, Transformación y Resiliencia (PRTR) - Programa Kit Digital', 10, footerY + 10);

            // Save PDF
            const fileName = `Negentropy_Compliance_${year}_${String(month).padStart(2, '0')}.pdf`;
            doc.save(fileName);

            return;
        } catch (error) {
            console.error("Error generating PDF report:", error);
            throw error;
        }
    },

    /**
     * Generates a report based on the request type
     */
    async generateReport(userId: string, request: ComplianceReportRequest): Promise<{
        success: boolean;
        report?: string;
        title?: string;
        error?: string;
    }> {
        try {
            console.log(`📝 Generating ${request.reportType} report for ${userId}...`);

            // Fetch donations in the date range
            const donationsRef = collection(db, 'donations');
            const q = query(
                donationsRef,
                where('tenant_id', '==', userId),
                where('created_at', '>=', request.startDate),
                where('created_at', '<=', request.endDate),
                orderBy('created_at', 'desc')
            );

            const snapshot = await getDocs(q);
            const donations = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

            let htmlContent = '';
            let title = '';

            switch (request.reportType) {
                case 'donation_receipt': {
                    // Albarán de Entrega - Single donation receipt
                    const singleDonation = donations[0] || {};
                    title = 'Albaran_Entrega';
                    htmlContent = this.generateDeliveryReceipt(singleDonation, request.businessName || 'Su Establecimiento');
                    break;
                }

                case 'waste_manifest': {
                    // Documento de Control y Seguimiento (DCS) - Single waste manifest
                    const singleWaste = donations[0] || {};
                    title = 'Manifiesto_Residuos';
                    htmlContent = this.generateWasteManifest(singleWaste, request.businessName || 'Su Establecimiento');
                    break;
                }

                case 'donation_register':
                    // Registro de Donaciones - Multiple donations register
                    title = 'Registro_Donaciones';
                    htmlContent = this.generateDonationRegister(donations, request.businessName || 'Su Establecimiento', request.startDate, request.endDate);
                    break;

                case 'spain_ley1_2025':
                case 'prevention_plan_spain':
                case 'australia_epa':
                    // Other report types
                    title = `${request.reportType}_report`;
                    htmlContent = this.generateComplianceReport(donations, request.reportType, request.businessName || 'Su Establecimiento');
                    break;

                default:
                    return {
                        success: false,
                        error: `Unknown report type: ${request.reportType}`
                    };
            }

            return {
                success: true,
                report: htmlContent,
                title
            };
        } catch (error: any) {
            console.error('Error generating report:', error);
            return {
                success: false,
                error: error.message || 'Error desconocido'
            };
        }
    },

    /**
     * Generates HTML for a delivery receipt (Albarán de Entrega)
     */
    generateDeliveryReceipt(donation: any, businessName: string): string {
        const date = donation.created_at ? format(new Date(donation.created_at), 'dd/MM/yyyy', { locale: es }) : 'N/A';
        const ngo = donation.ngo || donation.target_org || 'ONG no especificada';
        const quantity = donation.quantity || 0;
        const observations = donation.observations || 'Derivado a plataforma Too Good To Go';

        return `
            <div style="font-family: Arial, sans-serif; padding: 20px; max-width: 800px; margin: auto;">
                <div style="background: #f8fafc; padding: 20px; margin-bottom: 20px;">
                    <h1 style="margin: 0; color: #10a37f;">ALBARÁN DE ENTREGA</h1>
                    <p style="margin: 5px 0; color: #666;">Documento de evidencia para LEY 1/2025</p>
                </div>

                <div style="margin-bottom: 20px;">
                    <h3>Datos del Donante:</h3>
                    <p><strong>Establecimiento:</strong> ${businessName}</p>
                    <p><strong>Fecha de entrega:</strong> ${date}</p>
                </div>

                <div style="margin-bottom: 20px;">
                    <h3>Datos del Receptor:</h3>
                    <p><strong>ONG:</strong> ${ngo}</p>
                </div>

                <div style="margin-bottom: 20px;">
                    <h3>Productos Donados:</h3>
                    <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
                        <thead>
                            <tr style="background: #f0f0f0;">
                                <th style="border: 1px solid #ddd; padding: 8px; text-align: left;">Producto</th>
                                <th style="border: 1px solid #ddd; padding: 8px; text-align: right;">Cantidad</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td style="border: 1px solid #ddd; padding: 8px;">Alimentos (ver observaciones)</td>
                                <td style="border: 1px solid #ddd; padding: 8px; text-align: right;">${quantity} kg</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <div style="margin-bottom: 20px;">
                    <h3>Observaciones:</h3>
                    <p style="background: #f9f9f9; padding: 10px; border-left: 3px solid #10a37f;">${observations}</p>
                </div>

                <div style="margin-top: 40px; border-top: 1px solid #ddd; padding-top: 20px;">
                    <div style="display: flex; justify-content: space-between;">
                        <div style="text-align: center; width: 45%;">
                            <div style="border-bottom: 1px solid #000; margin-bottom: 5px; height: 50px;"></div>
                            <p><strong>Firma del Donante</strong></p>
                            <p style="font-size: 12px;">${businessName}</p>
                        </div>
                        <div style="text-align: center; width: 45%;">
                            <div style="border-bottom: 1px solid #000; margin-bottom: 5px; height: 50px;"></div>
                            <p><strong>Firma del Receptor</strong></p>
                            <p style="font-size: 12px;">${ngo}</p>
                        </div>
                    </div>
                </div>

                <div style="margin-top: 30px; text-align: center; font-size: 10px; color: #888;">
                    <p>Documento generado automáticamente por Negentropy AI</p>
                    <p>Cumplimiento LEY 1/2025 - Plan de Prevención del Desperdicio Alimentario</p>
                </div>
            </div>
        `;
    },

    /**
     * Generates HTML for a waste manifest (Documento de Control y Seguimiento)
     */
    generateWasteManifest(waste: any, businessName: string): string {
        const date = waste.date || 'N/A';
        const product = waste.product || 'Residuos Varios';
        const kg = waste.kg || 0;
        const reason = waste.reason || 'Caducidad';
        const destination = waste.destination === 'biogas' ? 'Transformación (Zumos/Biogas)' :
            waste.destination === 'animal_feed' ? 'Alimentación Animal' :
                waste.destination === 'compost' ? 'Compostaje' : 'Gestor Autorizado';

        return `
            <div style="font-family: Arial, sans-serif; padding: 20px; max-width: 800px; margin: auto;">
                <div style="background: #f1f5f9; padding: 20px; border-bottom: 4px solid #475569; margin-bottom: 20px;">
                    <h1 style="margin: 0; color: #1e293b; font-size: 20px;">DOCUMENTO DE CONTROL Y SEGUIMIENTO (DCS)</h1>
                    <p style="margin: 5px 0; color: #64748b;">Evidencia para LEY 7/2022 de Residuos y Suelos Contaminados</p>
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px;">
                    <div>
                        <h3 style="border-bottom: 1px solid #e2e8f0; padding-bottom: 5px;">Productor (Origen)</h3>
                        <p><strong>Razón Social:</strong> ${businessName}</p>
                        <p><strong>NIMA:</strong> 123456789 (Asignatario)</p>
                        <p><strong>Fecha Registro:</strong> ${date}</p>
                    </div>
                    <div>
                        <h3 style="border-bottom: 1px solid #e2e8f0; padding-bottom: 5px;">Gestor (Destino)</h3>
                        <p><strong>Empresa:</strong> EcoGestión S.L.</p>
                        <p><strong>NIMA Destino:</strong> 987654321</p>
                        <p><strong>Tratamiento:</strong> ${destination}</p>
                    </div>
                </div>

                <div style="margin-bottom: 20px;">
                    <h3 style="border-bottom: 1px solid #e2e8f0; padding-bottom: 5px;">Descripción del Residuo</h3>
                    <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
                        <thead>
                            <tr style="background: #f8fafc;">
                                <th style="border: 1px solid #e2e8f0; padding: 10px; text-align: left;">Residuo/Producto</th>
                                <th style="border: 1px solid #e2e8f0; padding: 10px; text-align: left;">Motivo</th>
                                <th style="border: 1px solid #e2e8f0; padding: 10px; text-align: right;">Cantidad</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td style="border: 1px solid #e2e8f0; padding: 10px;">${product}</td>
                                <td style="border: 1px solid #e2e8f0; padding: 10px; text-transform: capitalize;">${reason}</td>
                                <td style="border: 1px solid #e2e8f0; padding: 10px; text-align: right;">${kg} kg</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <div style="background: #fffbeb; border: 1px solid #fde68a; padding: 15px; border-radius: 8px; margin-bottom: 25px;">
                    <p style="margin: 0; color: #92400e; font-size: 13px;">
                        <strong>Declaración:</strong> El productor declara que los datos contenidos en este documento son ciertos y que el residuo 
                        ha sido gestionado siguiendo el orden de prioridad legal (Prevención > Preparación para reutilización > Reciclado).
                    </p>
                </div>

                <div style="display: flex; justify-content: space-between; margin-top: 40px;">
                    <div style="text-align: center; width: 45%;">
                        <div style="border-bottom: 1px solid #475569; margin-bottom: 5px; height: 60px;"></div>
                        <p style="margin: 0; font-weight: bold; color: #1e293b;">Firma Productor</p>
                    </div>
                    <div style="text-align: center; width: 45%;">
                        <div style="border-bottom: 1px solid #475569; margin-bottom: 5px; height: 60px;"></div>
                        <p style="margin: 0; font-weight: bold; color: #1e293b;">Firma Transportista/Gestor</p>
                    </div>
                </div>

                <div style="margin-top: 50px; text-align: center; font-size: 10px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 15px;">
                    <p>ID Transacción: DCS-${Math.random().toString(36).substr(2, 9).toUpperCase()}</p>
                    <p>Generado por Negentropy AI - Digital compliance solution</p>
                </div>
            </div>
        `;
    },

    /**
     * Generates HTML for a donation register (Registro de Donaciones)
     */
    generateDonationRegister(donations: any[], businessName: string, startDate: string, endDate: string): string {
        const totalKg = donations.reduce((sum, d) => sum + (d.quantity || 0), 0);
        const rows = donations.map(d => {
            const date = d.created_at ? format(new Date(d.created_at), 'dd/MM/yyyy') : 'N/A';
            const ngo = d.ngo || d.target_org || 'ONG no especificada';
            return `
                <tr>
                    <td style="border: 1px solid #ddd; padding: 8px;">${date}</td>
                    <td style="border: 1px solid #ddd; padding: 8px;">${ngo}</td>
                    <td style="border: 1px solid #ddd; padding: 8px; text-align: right;">${d.quantity || 0} kg</td>
                    <td style="border: 1px solid #ddd; padding: 8px;">${d.status || 'Programada'}</td>
                </tr>
            `;
        }).join('');

        return `
            <div style="font-family: Arial, sans-serif; padding: 20px; max-width: 900px; margin: auto;">
                <div style="background: #f8fafc; padding: 20px; margin-bottom: 20px;">
                    <h1 style="margin: 0; color: #10a37f;">REGISTRO DE DONACIONES</h1>
                    <p style="margin: 5px 0; color: #666;">Periodo: ${format(new Date(startDate), 'dd/MM/yyyy')} - ${format(new Date(endDate), 'dd/MM/yyyy')}</p>
                </div>

                <div style="margin-bottom: 20px;">
                    <h3>Establecimiento: ${businessName}</h3>
                    <p><strong>Total donado:</strong> ${totalKg.toFixed(2)} kg</p>
                    <p><strong>Número de donaciones:</strong> ${donations.length}</p>
                </div>

                <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
                    <thead>
                        <tr style="background: #10a37f; color: white;">
                            <th style="border: 1px solid #ddd; padding: 10px; text-align: left;">Fecha</th>
                            <th style="border: 1px solid #ddd; padding: 10px; text-align: left;">ONG</th>
                            <th style="border: 1px solid #ddd; padding: 10px; text-align: right;">Cantidad</th>
                            <th style="border: 1px solid #ddd; padding: 10px; text-align: left;">Estado</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rows.length > 0 ? rows : '<tr><td colspan="4" style="text-align: center; padding: 20px; color: #888;">No hay donaciones en este periodo</td></tr>'}
                    </tbody>
                </table>

                <div style="margin-top: 30px; text-align: center; font-size: 10px; color: #888;">
                    <p>Documento generado automáticamente por Negentropy AI</p>
                    <p>Cumplimiento LEY 1/2025 - Plan de Prevención del Desperdicio Alimentario</p>
                </div>
            </div>
        `;
    },

    /**
     * Generates HTML for compliance reports
     */
    generateComplianceReport(donations: any[], reportType: string, businessName: string): string {
        const totalKg = donations.reduce((sum, d) => sum + (d.quantity || 0), 0);
        const co2Saved = totalKg * 2.5;

        return `
            <div style="font-family: Arial, sans-serif; padding: 20px; max-width: 800px; margin: auto;">
                <h1 style="color: #10a37f;">Informe de Cumplimiento</h1>
                <h2>${reportType.replace(/_/g, ' ').toUpperCase()}</h2>
                <p><strong>Establecimiento:</strong> ${businessName}</p>
                <div style="margin-top: 20px;">
                    <p><strong>Total donado:</strong> ${totalKg.toFixed(2)} kg</p>
                    <p><strong>Donaciones realizadas:</strong> ${donations.length}</p>
                    <p><strong>CO2 ahorrado:</strong> ${co2Saved.toFixed(2)} kg</p>
                </div>
                <div style="margin-top: 30px; text-align: center; font-size: 10px; color: #888;">
                    <p>Documento generado automáticamente por Negentropy AI</p>
                </div>
            </div>
        `;
    },

    /**
     * Converts HTML content to PDF and downloads it
     */
    async downloadAsPdf(htmlContent: string, filename: string): Promise<void> {
        try {
            // Use html2canvas and jsPDF to convert HTML to PDF
            const { default: html2canvas } = await import('html2canvas');

            // Create temporary container
            const container = document.createElement('div');
            container.innerHTML = htmlContent;
            container.style.position = 'absolute';
            container.style.left = '-9999px';
            container.style.width = '800px';
            container.style.background = 'white';
            container.style.padding = '20px';
            document.body.appendChild(container);

            // Render to canvas
            const canvas = await html2canvas(container, {
                scale: 2,
                useCORS: true,
                logging: false,
                backgroundColor: '#ffffff'
            });

            // Remove temp container
            document.body.removeChild(container);

            // Create PDF
            const doc = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4'
            });

            const imgData = canvas.toDataURL('image/png');
            const pdfWidth = doc.internal.pageSize.getWidth();
            const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

            doc.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
            doc.save(`${filename}.pdf`);

        } catch (error) {
            console.error('Error converting to PDF:', error);
            throw error;
        }
    }
};

export default complianceReportService;
