import { jsPDF } from 'jspdf';

export interface DonationEmailData {
    donationId: string;
    ngoName: string;
    ngoEmail: string;
    products: Array<{
        name: string;
        quantity: number;
        expiryDate: string;
    }>;
    totalValue: number;
    pickupAddress: string;
    contactPerson: string;
    contactPhone: string;
    notes?: string;
}

class EmailService {
    /**
     * Generate PDF for donation
     */
    generateDonationPDF(data: DonationEmailData): Blob {
        const doc = new jsPDF();

        // Header
        doc.setFontSize(20);
        doc.text('Certificado de Donación', 105, 20, { align: 'center' });

        doc.setFontSize(12);
        doc.text(`Donación ID: ${data.donationId}`, 20, 40);
        doc.text(`Fecha: ${new Date().toLocaleDateString('es-ES')}`, 20, 50);

        // NGO Info
        doc.setFontSize(14);
        doc.text('Destinatario:', 20, 65);
        doc.setFontSize(11);
        doc.text(data.ngoName, 20, 72);

        // Products table
        doc.setFontSize(14);
        doc.text('Productos Donados:', 20, 90);

        let yPos = 100;
        doc.setFontSize(10);
        doc.text('Producto', 20, yPos);
        doc.text('Cantidad', 100, yPos);
        doc.text('Caducidad', 140, yPos);

        yPos += 7;
        doc.line(20, yPos, 190, yPos);
        yPos += 5;

        data.products.forEach(product => {
            doc.text(product.name, 20, yPos);
            doc.text(product.quantity.toString(), 100, yPos);
            doc.text(new Date(product.expiryDate).toLocaleDateString('es-ES'), 140, yPos);
            yPos += 7;
        });

        // Total value
        yPos += 10;
        doc.setFontSize(12);
        doc.text(`Valor Total Estimado: €${data.totalValue.toFixed(2)}`, 20, yPos);

        // Pickup info
        yPos += 15;
        doc.setFontSize(14);
        doc.text('Información de Recogida:', 20, yPos);
        doc.setFontSize(11);
        yPos += 7;
        doc.text(`Dirección: ${data.pickupAddress}`, 20, yPos);
        yPos += 7;
        doc.text(`Contacto: ${data.contactPerson}`, 20, yPos);
        yPos += 7;
        doc.text(`Teléfono: ${data.contactPhone}`, 20, yPos);

        if (data.notes) {
            yPos += 10;
            doc.setFontSize(12);
            doc.text('Notas:', 20, yPos);
            doc.setFontSize(10);
            yPos += 7;
            const splitNotes = doc.splitTextToSize(data.notes, 170);
            doc.text(splitNotes, 20, yPos);
        }

        // Footer
        doc.setFontSize(9);
        doc.text('Generado por Negentropy AI - Sistema de Gestión de Donaciones', 105, 280, { align: 'center' });

        return doc.output('blob');
    }

    /**
     * Send donation email with PDF
     * Note: This requires a backend service (Firebase Cloud Function or similar)
     */
    async sendDonationEmail(data: DonationEmailData): Promise<boolean> {
        try {
            // Generate PDF
            const pdfBlob = this.generateDonationPDF(data);

            // Convert blob to base64 for sending
            const base64PDF = await this.blobToBase64(pdfBlob);

            // Call Firebase Cloud Function or email service
            // For now, we'll use a placeholder that logs the action
            console.log('📧 Sending donation email to:', data.ngoEmail);
            console.log('📄 PDF generated, size:', pdfBlob.size, 'bytes');

            // TODO: Implement actual email sending
            // Option 1: Firebase Cloud Function
            // const response = await fetch('/api/sendDonationEmail', {
            //   method: 'POST',
            //   body: JSON.stringify({
            //     to: data.ngoEmail,
            //     subject: `Nueva Donación - ${data.donationId}`,
            //     pdfBase64: base64PDF,
            //     data
            //   })
            // });

            // Option 2: Third-party service (SendGrid, Mailgun)
            // await sendgrid.send({
            //   to: data.ngoEmail,
            //   from: 'donaciones@negentropy.ai',
            //   subject: `Nueva Donación Disponible`,
            //   html: this.generateEmailHTML(data),
            //   attachments: [{
            //     content: base64PDF,
            //     filename: `donacion-${data.donationId}.pdf`,
            //     type: 'application/pdf'
            //   }]
            // });

            // For demo purposes, download the PDF locally
            this.downloadPDF(pdfBlob, `donacion-${data.donationId}.pdf`);

            return true;
        } catch (error) {
            console.error('Error sending donation email:', error);
            return false;
        }
    }

    /**
     * Convert blob to base64
     */
    private blobToBase64(blob: Blob): Promise<string> {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
                const base64 = reader.result as string;
                resolve(base64.split(',')[1]);
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    }

    /**
     * Download PDF locally (for demo)
     */
    private downloadPDF(blob: Blob, filename: string): void {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    /**
     * Generate HTML email template
     */
    private generateEmailHTML(data: DonationEmailData): string {
        return `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #4F46E5; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9fafb; }
          .product-list { margin: 20px 0; }
          .product-item { padding: 10px; border-bottom: 1px solid #e5e7eb; }
          .footer { text-align: center; padding: 20px; font-size: 12px; color: #6b7280; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Nueva Donación Disponible</h1>
          </div>
          <div class="content">
            <p>Estimado/a ${data.ngoName},</p>
            <p>Se ha registrado una nueva donación de alimentos disponible para recogida.</p>
            
            <h3>Detalles de la Donación:</h3>
            <div class="product-list">
              ${data.products.map(p => `
                <div class="product-item">
                  <strong>${p.name}</strong> - Cantidad: ${p.quantity} - Caduca: ${new Date(p.expiryDate).toLocaleDateString('es-ES')}
                </div>
              `).join('')}
            </div>
            
            <p><strong>Valor Total Estimado:</strong> €${data.totalValue.toFixed(2)}</p>
            
            <h3>Información de Recogida:</h3>
            <p>
              <strong>Dirección:</strong> ${data.pickupAddress}<br>
              <strong>Contacto:</strong> ${data.contactPerson}<br>
              <strong>Teléfono:</strong> ${data.contactPhone}
            </p>
            
            ${data.notes ? `<p><strong>Notas:</strong> ${data.notes}</p>` : ''}
            
            <p>Adjunto encontrará el certificado de donación en formato PDF.</p>
          </div>
          <div class="footer">
            <p>Este email fue generado automáticamente por Negentropy AI</p>
          </div>
        </div>
      </body>
      </html>
    `;
    }
}

export const emailService = new EmailService();
