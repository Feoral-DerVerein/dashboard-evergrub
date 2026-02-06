/**
 * Operational Task Service
 * Generates actionable to-do lists from AI recommendations
 */

import { db } from '@/lib/firebase';
import { collection, addDoc, query, where, getDocs, Timestamp, updateDoc, doc } from 'firebase/firestore';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface OperationalTask {
    id: string;
    tenant_id: string;
    title: string;
    description: string;
    priority: 'high' | 'medium' | 'low';
    category: 'discount' | 'restock' | 'donation' | 'quality_check' | 'other';
    location?: string; // e.g., "Pasillo 4, Estante B"
    products: Array<{
        product_id: string;
        product_name: string;
        quantity: number;
        action: string; // e.g., "Aplicar etiqueta amarilla -30%"
    }>;
    assigned_to?: string;
    status: 'pending' | 'in_progress' | 'completed';
    created_at: Timestamp;
    completed_at?: Timestamp;
    estimated_time_minutes?: number;
}

export class OperationalTaskService {

    /**
     * Generate tasks from AI alerts
     */
    static async generateTasksFromAlerts(tenantId: string): Promise<OperationalTask[]> {
        const tasks: Omit<OperationalTask, 'id'>[] = [];

        // Fetch recent AI alerts that need action
        const alertsQuery = query(
            collection(db, 'ai_alerts'),
            where('tenant_id', '==', tenantId),
            where('actionable', '==', true),
            where('read', '==', false)
        );

        const alertsSnapshot = await getDocs(alertsQuery);

        for (const alertDoc of alertsSnapshot.docs) {
            const alert = alertDoc.data();

            if (alert.type === 'waste_risk') {
                // Generate discount task
                tasks.push({
                    tenant_id: tenantId,
                    title: `Aplicar descuento urgente - ${alert.title}`,
                    description: alert.message,
                    priority: alert.severity === 'high' ? 'high' : 'medium',
                    category: 'discount',
                    location: 'Sección Frescos', // Could be dynamic from product data
                    products: [{
                        product_id: alert.productId || '',
                        product_name: alert.title.split(' caduca')[0],
                        quantity: 1,
                        action: 'Aplicar etiqueta amarilla -30%'
                    }],
                    status: 'pending',
                    created_at: Timestamp.now(),
                    estimated_time_minutes: 5
                });
            } else if (alert.type === 'stock_out') {
                // Generate restock task
                tasks.push({
                    tenant_id: tenantId,
                    title: `Reponer stock - ${alert.title}`,
                    description: alert.message,
                    priority: alert.severity === 'high' ? 'high' : 'medium',
                    category: 'restock',
                    products: [{
                        product_id: alert.productId || '',
                        product_name: alert.title.replace('Stock bajo: ', ''),
                        quantity: 20,
                        action: 'Reponer desde almacén'
                    }],
                    status: 'pending',
                    created_at: Timestamp.now(),
                    estimated_time_minutes: 10
                });
            }
        }

        return tasks as OperationalTask[];
    }

    /**
     * Create manual task
     */
    static async createTask(task: Omit<OperationalTask, 'id'>): Promise<string> {
        const docRef = await addDoc(collection(db, 'operational_tasks'), task);
        return docRef.id;
    }

    /**
     * Get all tasks for tenant
     */
    static async getTasks(tenantId: string, status?: string): Promise<OperationalTask[]> {
        let q = query(
            collection(db, 'operational_tasks'),
            where('tenant_id', '==', tenantId)
        );

        if (status) {
            q = query(q, where('status', '==', status));
        }

        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        })) as OperationalTask[];
    }

    /**
     * Update task status
     */
    static async updateTaskStatus(taskId: string, status: OperationalTask['status']): Promise<void> {
        const taskRef = doc(db, 'operational_tasks', taskId);
        const updates: any = { status };

        if (status === 'completed') {
            updates.completed_at = Timestamp.now();
        }

        await updateDoc(taskRef, updates);
    }

    /**
     * Generate PDF for task list and return as Blob
     */
    static async generateTaskListPDF(tasks: OperationalTask[], storeName: string, reportTitle: string = 'Lista de Tareas'): Promise<Blob> {
        try {
            const pdf = new jsPDF();
            const pageWidth = pdf.internal.pageSize.getWidth();
            const pageHeight = pdf.internal.pageSize.getHeight();

            // 1. Header Background
            pdf.setFillColor(248, 250, 252);
            pdf.rect(0, 0, pageWidth, 40, 'F');

            // 2. Branding (Green)
            pdf.setFontSize(22);
            pdf.setTextColor(16, 163, 127); // Negentropy Green
            pdf.text('Negentropy AI', pageWidth - 15, 20, { align: 'right' });

            pdf.setFontSize(10);
            pdf.setTextColor(100, 100, 100);
            pdf.text('OPERATIONAL EXCELLENCE', pageWidth - 15, 26, { align: 'right' });

            // Report Title
            pdf.setFontSize(18);
            pdf.setTextColor(0, 0, 0);
            pdf.text(reportTitle.toUpperCase(), 15, 25);

            pdf.setFontSize(10);
            pdf.setTextColor(80, 80, 80);
            pdf.text(`Fecha: ${new Date().toLocaleDateString('es-ES')}  |  Tienda: ${storeName}`, 15, 32);

            // 3. Prepare Table Data
            const tableRows = tasks.map(task => {
                let statusText = 'Pendiente';
                if (task.status === 'in_progress') statusText = 'En Progreso';
                if (task.status === 'completed') statusText = 'Completada';

                const priorityLabels = { high: 'ALTA', medium: 'MEDIA', low: 'BAJA' };
                const priorityText = priorityLabels[task.priority] || task.priority;

                const productDetails = task.products.map(p =>
                    `- ${p.product_name} (${p.quantity} ud)`
                ).join('\n');

                return [
                    statusText,
                    priorityText,
                    task.title,
                    task.location || 'Almacén',
                    productDetails
                ];
            });

            // 4. Draw Table
            autoTable(pdf, {
                startY: 50,
                head: [['Estado', 'Prioridad', 'Tarea', 'Ubicación', 'Productos']],
                body: tableRows,
                theme: 'grid',
                headStyles: {
                    fillColor: [16, 163, 127],
                    textColor: [255, 255, 255],
                    fontSize: 10,
                    fontStyle: 'bold'
                },
                styles: {
                    fontSize: 9,
                    cellPadding: 4,
                    overflow: 'linebreak',
                    textColor: [0, 0, 0]
                },
                columnStyles: {
                    0: { cellWidth: 25 },
                    1: { cellWidth: 25 },
                    2: { cellWidth: 45 },
                    3: { cellWidth: 30 },
                    4: { cellWidth: 'auto' }
                },
                didParseCell: (data) => {
                    if (data.section === 'body' && data.column.index === 0) {
                        const text = data.cell.raw as string;
                        if (text === 'Pendiente') data.cell.styles.textColor = [200, 0, 0];
                        if (text === 'En Progreso') data.cell.styles.textColor = [0, 0, 200];
                        if (text === 'Completada') data.cell.styles.textColor = [0, 150, 0];
                    }
                }
            });

            // 5. Footer
            const footerY = pageHeight - 15;
            pdf.setFontSize(8);
            pdf.setTextColor(150, 150, 150);
            pdf.text('Documento de control operativo generado por Negentropy AI', pageWidth / 2, footerY, { align: 'center' });

            return pdf.output('blob');

        } catch (error) {
            console.error("Error generating PDF in service:", error);
            throw error;
        }
    }

    /**
     * Simulate label printer integration
     */
    static async sendToPrinter(task: OperationalTask): Promise<boolean> {
        // Simulate ZPL command for Zebra printer
        const zplCommands = task.products.map(product => {
            return `
^XA
^FO50,50^A0N,50,50^FD${product.product_name}^FS
^FO50,120^A0N,40,40^FD${product.action}^FS
^FO50,180^BY2^BCN,100,Y,N,N^FD${product.product_id}^FS
^XZ
      `.trim();
        });

        console.log('📄 Enviando a impresora de etiquetas:');
        console.log(zplCommands.join('\n---\n'));

        // In production, this would send to actual printer via:
        // - USB (using Web USB API)
        // - Network (sending to printer IP)
        // - Bluetooth (using Web Bluetooth API)

        return true;
    }
}

export default OperationalTaskService;
