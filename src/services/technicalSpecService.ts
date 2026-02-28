import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { NEGENTROPY_LOGO_BASE64 } from '@/lib/pdf-assets';

export const technicalSpecService = {
    generateTechnicalSpecPDF: (companyName: string = "Ametller Origen") => {
        const doc = new jsPDF();
        const today = new Date().toLocaleDateString('es-ES');

        // --- Header ---
        doc.setFillColor(15, 23, 42); // Slate 900
        doc.rect(0, 0, 210, 35, 'F');

        // Logo
        try {
            doc.addImage(NEGENTROPY_LOGO_BASE64, 'PNG', 15, 7, 20, 20);
        } catch (e) {
            console.error('Error adding logo:', e);
        }

        doc.setTextColor(255, 255, 255);
        doc.setFontSize(16);
        doc.setFont("helvetica", "bold");
        doc.text("Negentropy AI", 40, 18);
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.text("TECHNICAL INTEGRATION SPECIFICATION", 40, 26);

        doc.setFontSize(14);
        doc.text("REQUERIMIENTOS POS/ERP", 200, 20, { align: 'right' });

        // --- Body ---
        let yPos = 45;
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text(`Propuesta de Integración: ${companyName}`, 15, yPos);

        yPos += 10;
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.text("Este documento detalla la estructura de datos necesaria para la sincronización entre el sistema POS de origen y el Dashboard de Negentropy AI, optimizando la reducción de desperdicio alimentario y el cumplimiento ESG.", 15, yPos, { maxWidth: 180 });

        // Block 1: Maestro de Productos
        yPos += 20;
        doc.setFont("helvetica", "bold");
        doc.text("1. Maestro de Artículos (products.json)", 15, yPos);

        autoTable(doc, {
            startY: yPos + 5,
            head: [['Campo', 'Tipo', 'Descripción', 'Importancia']],
            body: [
                ['sku', 'String', 'Identificador único interno del producto', 'CRÍTICO'],
                ['barcode', 'String', 'EAN / Código de barras (GTIN)', 'CUMPLIMIENTO'],
                ['name', 'String', 'Nombre descriptivo del artículo', 'VISUAL'],
                ['category', 'String', 'Lácteos, Cárnicos, Produce, Panadería...', 'ESG/CO2'],
                ['unit_weight_kg', 'Decimal', 'Peso neto por unidad (indispensable para kilos de desperdicio)', 'CRÍTICO'],
                ['base_price', 'Decimal', 'Precio de venta al público sin descuentos', 'ROI'],
            ],
            headStyles: { fillColor: [16, 163, 127] }, // Negentropy Green
            margin: { left: 15 }
        });

        // Block 2: Inventario y Caducidad
        yPos = (doc as any).lastAutoTable.finalY + 15;
        doc.setFont("helvetica", "bold");
        doc.text("2. Entradas y Caducidad (inventory_batches.json)", 15, yPos);

        autoTable(doc, {
            startY: yPos + 5,
            head: [['Campo', 'Tipo', 'Descripción', 'Importancia']],
            body: [
                ['batch_id', 'String', 'Número de lote asignado por proveedor o interno', 'TRAZABILIDAD'],
                ['expiration_date', 'Date', 'Fecha de vencimiento (ISO 8601: YYYY-MM-DD)', 'CRÍTICO'],
                ['received_at', 'DateTime', 'Fecha y hora de entrada en tienda', 'PREVENCIÓN'],
                ['quantity', 'Decimal', 'Cantidad recibida en stock inicial', 'AJUSTE'],
            ],
            headStyles: { fillColor: [16, 163, 127] },
            margin: { left: 15 }
        });

        // Block 3: Movimientos Diarios
        yPos = (doc as any).lastAutoTable.finalY + 15;
        doc.setFont("helvetica", "bold");
        doc.text("3. Transacciones y Mermas (movements.json)", 15, yPos);

        autoTable(doc, {
            startY: yPos + 5,
            head: [['Campo', 'Tipo', 'Descripción', 'Importancia']],
            body: [
                ['type', 'Enum', 'SALE / WASTE / DONATION / RETURN', 'CRÍTICO'],
                ['reason_code', 'String', 'Motivo (Caducidad, Rotura, Donación ONG)', 'DIAGNÓSTICO'],
                ['quantity', 'Decimal', 'Unidades o kilos del movimiento', 'CRÍTICO'],
                ['final_price', 'Decimal', 'Precio real de venta (incluyendo descuentos/flash)', 'ROI'],
            ],
            headStyles: { fillColor: [16, 163, 127] },
            margin: { left: 15 }
        });

        // --- Footer ---
        const pageCount = (doc as any).internal.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
            doc.setPage(i);
            doc.setFillColor(241, 245, 249);
            doc.rect(0, 282, 210, 15, 'F');
            doc.setFontSize(8);
            doc.setTextColor(100, 116, 139);
            doc.text(`Documento de Propuesta Técnica - Negentropy AI Platform v2.5 - Generado: ${today}`, 105, 291, { align: 'center' });
        }

        doc.save(`Especificacion_POS_Negentropy_${companyName.replace(/\s+/g, '_')}.pdf`);
    }
};
