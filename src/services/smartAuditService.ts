import { Product } from '@/types/product.types';
import { productService } from './productService';

export interface AuditStop {
    locationName: string; // "Pasillo 1" or "Lácteos"
    products: Product[];
    priority: 'high' | 'medium' | 'low'; // High if expiring soon
}

export interface AuditRoute {
    totalStops: number;
    totalProducts: number;
    stops: AuditStop[];
}

export const smartAuditService = {
    /**
     * Generates an optimized route for checking expiring products.
     * Logic:
     * 1. Filter products expiring soon (default 30 days).
     * 2. Group by Aisle (or Category if Aisle missing).
     * 3. Sort groups alphabetically (or by a custom sequence map if we had one).
     * 4. Sort products within groups by Expiration Date (ASC).
     */
    async generateAuditRoute(userId: string, daysThreshold: number = 30): Promise<AuditRoute> {
        const allProducts = await productService.getProductsByUser(userId);

        // 1. Filter critical products
        const today = new Date();
        const thresholdDate = new Date();
        thresholdDate.setDate(today.getDate() + daysThreshold);

        const criticalProducts = allProducts.filter(p => {
            if (!p.expiration_date) return false;
            const exp = new Date(p.expiration_date);
            return exp <= thresholdDate;
        });

        // 2. Group by Location (Aisle > Zone > Category)
        const groups: Record<string, Product[]> = {};

        criticalProducts.forEach(p => {
            // Priority: Aisle -> Zone -> Category -> "Sin Ubicación"
            const locationKey = p.aisle
                ? `${p.aisle} ${p.shelf || ''}`.trim()
                : (p.zone || p.category || "General");

            if (!groups[locationKey]) {
                groups[locationKey] = [];
            }
            groups[locationKey].push(p);
        });

        // 3. Create Audit Stops
        const stops: AuditStop[] = Object.keys(groups).sort().map(location => {
            const products = groups[location].sort((a, b) => {
                // Sort by shelf if available, then by date needed
                if (a.shelf && b.shelf && a.shelf !== b.shelf) {
                    return a.shelf.localeCompare(b.shelf);
                }
                const dateA = new Date(a.expiration_date!).getTime();
                const dateB = new Date(b.expiration_date!).getTime();
                return dateA - dateB;
            });

            // Determine Priority based on most urgent item
            const minExp = new Date(products[0].expiration_date!).getTime();
            const daysLeft = Math.ceil((minExp - today.getTime()) / (1000 * 60 * 60 * 24));
            let priority: 'high' | 'medium' | 'low' = 'low';
            if (daysLeft <= 3) priority = 'high';
            else if (daysLeft <= 7) priority = 'medium';

            return {
                locationName: location,
                products,
                priority
            };
        });

        // Sort stops: High priority locations first? Or logical path?
        // Let's do Logical Path (Alpha) primarily, but maybe we can offer modes later.
        // For now, simple alphabetical sort of location names acts as the "path".

        return {
            totalStops: stops.length,
            totalProducts: criticalProducts.length,
            stops
        };
    }
};
