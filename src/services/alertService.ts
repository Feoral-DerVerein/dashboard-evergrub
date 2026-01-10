import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { donationService } from './donationService';
import { wasteService } from './wasteService';

export interface Alert {
    id: string;
    type: 'expiring' | 'low_stock' | 'high_waste' | 'compliance';
    priority: 'urgent' | 'warning' | 'info';
    title: string;
    message: string;
    productId?: string;
    productName?: string;
    daysLeft?: number;
    stockLevel?: number;
    actionLabel: string;
    actionRoute: string;
    createdAt: Date;
}

/**
 * AlertService - Intelligent alert generation system
 * 
 * @class AlertService
 * 
 * @description
 * Automatically detects business risks and generates prioritized alerts.
 * Monitors products, stock levels, and waste to provide actionable insights.
 * 
 * @responsibilities
 * - Detect expiring products (< 7 days)
 * - Detect low stock situations (< 10 units)
 * - Detect high waste levels
 * - Prioritize alerts (urgent, warning, info)
 * 
 * @alertPriorities
 * - `urgent` - Immediate action required (expires today/tomorrow)
 * - `warning` - Attention needed soon (expires in 3-7 days)
 * - `info` - Informational (low stock, trends)
 * 
 * @example
 * ```typescript
 * import { alertService } from '@/services/alertService';
 * 
 * // Get top 5 alerts
 * const alerts = await alertService.getTopAlerts(userId, 5);
 * alerts.forEach(alert => {
 *   console.log(`${alert.priority}: ${alert.message}`);
 * });
 * ```
 */
class AlertService {
    /**
     * Get all active alerts for a user
     */
    async getAlerts(userId: string): Promise<Alert[]> {
        const alerts: Alert[] = [];

        try {
            // 1. Check for expiring products
            const expiringAlerts = await this.checkExpiringProducts(userId);
            alerts.push(...expiringAlerts);

            // 2. Check for low stock
            const lowStockAlerts = await this.checkLowStock(userId);
            alerts.push(...lowStockAlerts);

            // 3. Check for high waste
            const wasteAlerts = await this.checkHighWaste(userId);
            alerts.push(...wasteAlerts);

            // 4. Trigger push notifications for urgent alerts
            await this.triggerPushNotifications(userId, alerts);

            // Sort by priority: urgent > warning > info
            const priorityOrder = { urgent: 0, warning: 1, info: 2 };
            return alerts.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
        } catch (error) {
            console.error('Error fetching alerts:', error);
            return [];
        }
    }

    /**
     * Trigger push notifications for urgent alerts
     * Creates alert documents in Firestore which trigger Cloud Function
     * @private
     */
    private async triggerPushNotifications(userId: string, alerts: Alert[]): Promise<void> {
        const urgentAlerts = alerts.filter(a => a.priority === 'urgent');

        if (urgentAlerts.length === 0) return;

        try {
            // Create alert documents in Firestore to trigger Cloud Function
            const alertsRef = collection(db, 'users', userId, 'alerts');

            for (const alert of urgentAlerts) {
                await addDoc(alertsRef, {
                    title: alert.title,
                    message: alert.message,
                    route: alert.actionRoute,
                    priority: alert.priority,
                    type: alert.type,
                    productId: alert.productId,
                    productName: alert.productName,
                    created_at: serverTimestamp(),
                });
            }

            console.log(`📬 Triggered ${urgentAlerts.length} push notifications for urgent alerts`);
        } catch (error) {
            console.error('Error triggering push notifications:', error);
            // Don't throw - alerts should still be returned even if push fails
        }
    }


    /**
     * Check for products expiring soon
     */
    private async checkExpiringProducts(userId: string): Promise<Alert[]> {
        const alerts: Alert[] = [];

        try {
            const productsRef = collection(db, 'products');
            const q = query(
                productsRef,
                where('tenant_id', '==', userId),
                where('status', '==', 'active')
            );

            const snapshot = await getDocs(q);
            const now = new Date();

            snapshot.docs.forEach(doc => {
                const product = doc.data();

                if (product.expiration_date) {
                    const expDate = new Date(product.expiration_date);
                    const daysLeft = Math.ceil((expDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

                    if (daysLeft >= 0 && daysLeft <= 7) {
                        const priority = daysLeft <= 2 ? 'urgent' : daysLeft <= 5 ? 'warning' : 'info';

                        alerts.push({
                            id: `expiring-${doc.id}`,
                            type: 'expiring',
                            priority,
                            title: daysLeft === 0 ? '¡Caduca hoy!' : daysLeft === 1 ? 'Caduca mañana' : `Caduca en ${daysLeft} días`,
                            message: `${product.name || product.product_name} - ${product.quantity || 10} unidades`,
                            productId: doc.id,
                            productName: product.name || product.product_name,
                            daysLeft,
                            actionLabel: 'Donar ahora',
                            actionRoute: '/inventory-products',
                            createdAt: now,
                        });
                    }
                }
            });
        } catch (error) {
            console.error('Error checking expiring products:', error);
        }

        return alerts;
    }

    /**
     * Check for low stock products
     */
    private async checkLowStock(userId: string): Promise<Alert[]> {
        const alerts: Alert[] = [];

        try {
            const productsRef = collection(db, 'products');
            const q = query(
                productsRef,
                where('tenant_id', '==', userId),
                where('status', '==', 'active')
            );

            const snapshot = await getDocs(q);

            snapshot.docs.forEach(doc => {
                const product = doc.data();
                const stock = product.quantity || product.stock_quantity || 0;

                if (stock > 0 && stock < 10) {
                    const priority = stock <= 3 ? 'urgent' : 'warning';

                    alerts.push({
                        id: `low-stock-${doc.id}`,
                        type: 'low_stock',
                        priority,
                        title: 'Stock bajo',
                        message: `${product.name || product.product_name} - Solo ${stock} unidades`,
                        productId: doc.id,
                        productName: product.name || product.product_name,
                        stockLevel: stock,
                        actionLabel: 'Ver producto',
                        actionRoute: '/inventory-products',
                        createdAt: new Date(),
                    });
                }
            });
        } catch (error) {
            console.error('Error checking low stock:', error);
        }

        return alerts;
    }

    /**
     * Check for high waste levels
     */
    private async checkHighWaste(userId: string): Promise<Alert[]> {
        const alerts: Alert[] = [];

        try {
            // Get waste from last 7 days
            const sevenDaysAgo = new Date();
            sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

            const recentWaste = await wasteService.getWasteRecords(userId, {
                startDate: sevenDaysAgo,
            });

            const totalWeight = recentWaste.reduce((sum, w) => sum + w.weight_kg, 0);

            // Alert if more than 50kg in a week
            if (totalWeight > 50) {
                alerts.push({
                    id: 'high-waste-week',
                    type: 'high_waste',
                    priority: 'warning',
                    title: 'Residuos elevados',
                    message: `${totalWeight.toFixed(1)} kg en los últimos 7 días`,
                    actionLabel: 'Ver residuos',
                    actionRoute: '/legal?tab=waste',
                    createdAt: new Date(),
                });
            }

            // Alert if more than 5 waste records in a day (check today)
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const todayWaste = recentWaste.filter(w => {
                const wasteDate = new Date(w.date);
                wasteDate.setHours(0, 0, 0, 0);
                return wasteDate.getTime() === today.getTime();
            });

            if (todayWaste.length > 5) {
                alerts.push({
                    id: 'high-waste-today',
                    type: 'high_waste',
                    priority: 'urgent',
                    title: 'Múltiples descartes hoy',
                    message: `${todayWaste.length} registros de residuos hoy`,
                    actionLabel: 'Revisar',
                    actionRoute: '/legal?tab=waste',
                    createdAt: new Date(),
                });
            }
        } catch (error) {
            console.error('Error checking waste:', error);
        }

        return alerts;
    }

    /**
     * Get top N most urgent alerts
     */
    async getTopAlerts(userId: string, count: number = 5): Promise<Alert[]> {
        const allAlerts = await this.getAlerts(userId);
        return allAlerts.slice(0, count);
    }

    /**
     * Get alert count by priority
     */
    async getAlertCounts(userId: string): Promise<{ urgent: number; warning: number; info: number; total: number }> {
        const alerts = await this.getAlerts(userId);

        return {
            urgent: alerts.filter(a => a.priority === 'urgent').length,
            warning: alerts.filter(a => a.priority === 'warning').length,
            info: alerts.filter(a => a.priority === 'info').length,
            total: alerts.length,
        };
    }
}

export const alertService = new AlertService();
