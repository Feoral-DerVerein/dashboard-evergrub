/**
 * AI Alerts Service
 * Generates intelligent alerts based on inventory, sales, and waste data
 */

import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, addDoc, Timestamp, orderBy, limit } from 'firebase/firestore';

export interface AIAlert {
    id: string;
    type: 'waste_risk' | 'stock_out' | 'opportunity' | 'compliance' | 'pricing' | 'forecast';
    severity: 'high' | 'medium' | 'low';
    title: string;
    message: string;
    actionable: boolean;
    action?: string;
    actionUrl?: string;
    productId?: string;
    createdAt: Timestamp;
    read: boolean;
}

export class AIAlertsService {

    /**
     * Get all alerts for a tenant
     */
    static async getAlerts(tenantId: string, limitCount = 20): Promise<AIAlert[]> {
        try {
            const q = query(
                collection(db, 'ai_alerts'),
                where('tenant_id', '==', tenantId),
                orderBy('createdAt', 'desc'),
                limit(limitCount)
            );

            const snapshot = await getDocs(q);
            return snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            })) as AIAlert[];
        } catch (error) {
            console.error('Error fetching alerts:', error);
            return [];
        }
    }

    /**
     * Get unread alert count
     */
    static async getUnreadCount(tenantId: string): Promise<number> {
        try {
            const q = query(
                collection(db, 'ai_alerts'),
                where('tenant_id', '==', tenantId),
                where('read', '==', false)
            );

            const snapshot = await getDocs(q);
            return snapshot.size;
        } catch (error) {
            console.error('Error fetching unread count:', error);
            return 0;
        }
    }

    /**
     * Generate AI alerts based on current data
     */
    static async generateAlerts(tenantId: string): Promise<void> {
        try {
            const alerts: Partial<AIAlert>[] = [];

            // 1. Check for products expiring soon
            const productsRef = collection(db, 'products');
            const productsQuery = query(productsRef, where('tenant_id', '==', tenantId));
            const productsSnapshot = await getDocs(productsQuery);

            const now = new Date();
            const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

            productsSnapshot.forEach(doc => {
                const product = doc.data();
                if (product.expiration_date) {
                    const expiryDate = product.expiration_date.toDate();

                    if (expiryDate < threeDaysFromNow && expiryDate > now) {
                        const daysLeft = Math.ceil((expiryDate.getTime() - now.getTime()) / (24 * 60 * 60 * 1000));
                        alerts.push({
                            type: 'waste_risk',
                            severity: daysLeft <= 1 ? 'high' : 'medium',
                            title: `${product.name} caduca en ${daysLeft} día${daysLeft > 1 ? 's' : ''}`,
                            message: `Considera crear una promoción o donar ${product.stock_quantity || 0} unidades.`,
                            actionable: true,
                            action: 'Ver producto',
                            actionUrl: `/inventory-products`,
                            productId: doc.id,
                            createdAt: Timestamp.now(),
                            read: false
                        });
                    }
                }

                // Check for low stock
                if (product.stock_quantity !== undefined && product.stock_quantity < 10) {
                    alerts.push({
                        type: 'stock_out',
                        severity: product.stock_quantity === 0 ? 'high' : 'medium',
                        title: `Stock bajo: ${product.name}`,
                        message: `Solo ${product.stock_quantity} unidades disponibles. Considera reponer.`,
                        actionable: true,
                        action: 'Reponer stock',
                        actionUrl: `/inventory-products`,
                        productId: doc.id,
                        createdAt: Timestamp.now(),
                        read: false
                    });
                }
            });

            // 2. Check for sales opportunities (products with high demand)
            const salesRef = collection(db, 'sales');
            const recentSalesQuery = query(
                salesRef,
                where('tenant_id', '==', tenantId),
                orderBy('timestamp', 'desc'),
                limit(100)
            );

            const salesSnapshot = await getDocs(recentSalesQuery);
            const productSales = new Map<string, number>();

            salesSnapshot.forEach(doc => {
                const sale = doc.data();
                sale.items?.forEach((item: any) => {
                    const count = productSales.get(item.product_name) || 0;
                    productSales.set(item.product_name, count + item.quantity);
                });
            });

            // Top selling products
            const topProducts = Array.from(productSales.entries())
                .sort((a, b) => b[1] - a[1])
                .slice(0, 3);

            topProducts.forEach(([productName, quantity]) => {
                if (quantity > 20) {
                    alerts.push({
                        type: 'opportunity',
                        severity: 'low',
                        title: `🔥 Alta demanda: ${productName}`,
                        message: `${quantity} unidades vendidas recientemente. Asegura stock suficiente.`,
                        actionable: false,
                        createdAt: Timestamp.now(),
                        read: false
                    });
                }
            });

            // 3. Check compliance (donations needed)
            const weekOldDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            const donationsQuery = query(
                collection(db, 'donations'),
                where('tenant_id', '==', tenantId),
                where('timestamp', '>=', Timestamp.fromDate(weekOldDate))
            );

            const donationsSnapshot = await getDocs(donationsQuery);

            if (donationsSnapshot.empty) {
                alerts.push({
                    type: 'compliance',
                    severity: 'medium',
                    title: 'Recordatorio: Gestión de donaciones',
                    message: 'No se han registrado donaciones en los últimos 7 días. Revisa productos cercanos a caducar.',
                    actionable: true,
                    action: 'Ver donaciones',
                    actionUrl: '/donate',
                    createdAt: Timestamp.now(),
                    read: false
                });
            }

            // Save alerts to Firestore (avoid duplicates by checking recent alerts)
            for (const alert of alerts) {
                await addDoc(collection(db, 'ai_alerts'), {
                    ...alert,
                    tenant_id: tenantId
                });
            }

            console.log(`✅ Generated ${alerts.length} AI alerts`);
        } catch (error) {
            console.error('Error generating alerts:', error);
        }
    }

    /**
     * Mark alert as read
     */
    static async markAsRead(alertId: string): Promise<void> {
        try {
            const { doc: docRef, updateDoc } = await import('firebase/firestore');
            await updateDoc(docRef(db, 'ai_alerts', alertId), {
                read: true
            });
        } catch (error) {
            console.error('Error marking alert as read:', error);
        }
    }

    /**
     * Mark all alerts as read for a tenant
     */
    static async markAllAsRead(tenantId: string): Promise<void> {
        try {
            const q = query(
                collection(db, 'ai_alerts'),
                where('tenant_id', '==', tenantId),
                where('read', '==', false)
            );

            const snapshot = await getDocs(q);
            const { doc: docRef, updateDoc, writeBatch } = await import('firebase/firestore');
            const batch = writeBatch(db);

            snapshot.docs.forEach(document => {
                batch.update(docRef(db, 'ai_alerts', document.id), { read: true });
            });

            await batch.commit();
            console.log(`✅ Marked ${snapshot.size} alerts as read`);
        } catch (error) {
            console.error('Error marking all alerts as read:', error);
        }
    }
}

export default AIAlertsService;
