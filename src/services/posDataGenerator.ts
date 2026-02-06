/**
 * POS Data Generator for Ametller-style Retail Demo
 * Generates 1 year of realistic sales, inventory, and product data
 */

import { Timestamp } from 'firebase/firestore';

// Product categories following Ametller style
const PRODUCT_CATEGORIES = {
    bakery: {
        name: 'Panadería',
        products: [
            { name: 'Croissant Mantequilla', price: 1.50, shelfLife: 2 },
            { name: 'Pan Integral', price: 2.20, shelfLife: 3 },
            { name: 'Baguette Tradicional', price: 1.80, shelfLife: 2 },
            { name: 'Ensaimada', price: 2.50, shelfLife: 3 },
            { name: 'Pan de Espelta', price: 3.00, shelfLife: 4 },
            { name: 'Magdalenas Artesanas', price: 3.50, shelfLife: 7 },
            { name: 'Pan de Molde Integral', price: 2.80, shelfLife: 7 },
            { name: 'Coca de Verduras', price: 4.20, shelfLife: 2 },
        ]
    },
    dairy: {
        name: 'Lácteos',
        products: [
            { name: 'Yogur Natural', price: 3.20, shelfLife: 14 },
            { name: 'Yogur Griego', price: 3.80, shelfLife: 14 },
            { name: 'Queso Manchego', price: 8.50, shelfLife: 30 },
            { name: 'Queso Fresco Burgos', price: 2.90, shelfLife: 10 },
            { name: 'Leche Entera', price: 1.50, shelfLife: 7 },
            { name: 'Mantequilla', price: 2.40, shelfLife: 30 },
            { name: 'Nata para Cocinar', price: 1.80, shelfLife: 14 },
            { name: 'Kefir Natural', price: 2.60, shelfLife: 10 },
        ]
    },
    fruits: {
        name: 'Frutas & Verduras',
        products: [
            { name: 'Manzanas Rojas', price: 2.50, shelfLife: 7 },
            { name: 'Plátanos', price: 1.80, shelfLife: 5 },
            { name: 'Naranjas Valencia', price: 2.20, shelfLife: 10 },
            { name: 'Fresas Frescas', price: 3.50, shelfLife: 3 },
            { name: 'Tomates Cherry', price: 2.80, shelfLife: 5 },
            { name: 'Lechugas', price: 1.50, shelfLife: 4 },
            { name: 'Aguacates Hass', price: 4.20, shelfLife: 5 },
            { name: 'Uvas Blancas', price: 3.80, shelfLife: 5 },
        ]
    },
    meat: {
        name: 'Carnes & Pescados',
        products: [
            { name: 'Pollo Entero', price: 7.50, shelfLife: 5 },
            { name: 'Filete de Ternera', price: 12.00, shelfLife: 4 },
            { name: 'Salmón Fresco', price: 15.00, shelfLife: 3 },
            { name: 'Merluza', price: 10.50, shelfLife: 3 },
            { name: 'Lomo de Cerdo', price: 8.00, shelfLife: 5 },
            { name: 'Pechuga de Pollo', price: 6.50, shelfLife: 5 },
        ]
    },
    prepared: {
        name: 'Platos Preparados',
        products: [
            { name: 'Lasaña Vegetariana', price: 5.50, shelfLife: 7 },
            { name: 'Paella Valenciana', price: 6.80, shelfLife: 3 },
            { name: 'Canelones Carne', price: 5.20, shelfLife: 5 },
            { name: 'Sopa de Verduras', price: 3.20, shelfLife: 5 },
            { name: 'Ensalada César', price: 4.50, shelfLife: 2 },
            { name: 'Tortilla Patatas', price: 4.80, shelfLife: 3 },
            { name: 'Empanada Gallega', price: 5.00, shelfLife: 4 },
        ]
    },
    pantry: {
        name: 'Productos Secos',
        products: [
            { name: 'Pasta Espagueti', price: 1.80, shelfLife: 365 },
            { name: 'Arroz Blanco', price: 2.20, shelfLife: 365 },
            { name: 'Aceite Vegetal', price: 4.50, shelfLife: 180 },
            { name: 'Legumbres Variadas', price: 2.50, shelfLife: 365 },
            { name: 'Galletas Saladas', price: 2.80, shelfLife: 120 },
            { name: 'Cereales Integrales', price: 3.50, shelfLife: 180 },
        ]
    }
};

// Weekly pattern multipliers (Monday = 0, Sunday = 6)
const WEEKLY_PATTERN = [0.7, 0.75, 0.8, 0.85, 1.2, 1.5, 0.4];

// Seasonal multipliers by month (0 = Jan, 11 = Dec)
const SEASONAL_PATTERN = [
    0.9,  // Jan - Post-holidays slow
    0.85, // Feb - Low
    1.0,  // Mar - Normal
    1.05, // Apr - Spring
    1.1,  // May - Good
    1.15, // Jun - Summer start
    1.2,  // Jul - Peak summer
    1.15, // Aug - Still high
    1.05, // Sep - Back to normal
    1.0,  // Oct - Normal
    1.1,  // Nov - Pre-holidays
    1.4   // Dec - Holiday peak
];

interface GeneratorConfig {
    startDate: Date;
    endDate: Date;
    productsCount: number;
    avgSalesPerDay: number;
    tenantId: string;
    storeName: string;
}

export interface GeneratedProduct {
    id: string;
    name: string;
    price: number;
    category: string;
    brand: string;
    stock_quantity: number;
    expiration_date: Date;
    tenant_id: string;
    image_url: string;
    created_at: Date;
}

export interface GeneratedSale {
    id: string;
    tenant_id: string;
    timestamp: Timestamp;
    items: Array<{
        product_id: string;
        product_name: string;
        quantity: number;
        unit_price: number;
        total: number;
    }>;
    total: number;
    payment_method: string;
}

export class POSDataGenerator {

    /**
     * Generate realistic product catalog
     */
    static generateProducts(config: GeneratorConfig): GeneratedProduct[] {
        const products: GeneratedProduct[] = [];
        let productId = 1;

        // Iterate through categories
        for (const [categoryKey, categoryData] of Object.entries(PRODUCT_CATEGORIES)) {
            const categoryProducts = categoryData.products;

            for (const prodTemplate of categoryProducts) {
                const product: GeneratedProduct = {
                    id: `prod_${productId.toString().padStart(4, '0')}`,
                    name: prodTemplate.name,
                    price: prodTemplate.price,
                    category: categoryData.name,
                    brand: categoryKey === 'bakery' || categoryKey === 'prepared' ? 'Ametller Origen' : this.getRandomBrand(),
                    stock_quantity: Math.floor(Math.random() * 200) + 50,
                    expiration_date: new Date(Date.now() + prodTemplate.shelfLife * 24 * 60 * 60 * 1000),
                    tenant_id: config.tenantId,
                    image_url: `/products/${categoryKey}.jpg`,
                    created_at: new Date(config.startDate)
                };

                products.push(product);
                productId++;
            }
        }

        return products;
    }

    /**
     * Generate 1 year of sales data with realistic patterns
     */
    static generateSales(config: GeneratorConfig, products: GeneratedProduct[]): GeneratedSale[] {
        const sales: GeneratedSale[] = [];
        let saleId = 1;

        const currentDate = new Date(config.startDate);
        const endDate = new Date(config.endDate);

        while (currentDate <= endDate) {
            // Calculate daily multipliers
            const dayOfWeek = currentDate.getDay();
            const month = currentDate.getMonth();

            const weeklyMultiplier = WEEKLY_PATTERN[dayOfWeek];
            const seasonalMultiplier = SEASONAL_PATTERN[month];

            // Calculate actual sales for this day
            const baseSales = config.avgSalesPerDay;
            const actualSales = Math.round(baseSales * weeklyMultiplier * seasonalMultiplier * (0.9 + Math.random() * 0.2));

            // Generate sales for this day
            for (let i = 0; i < actualSales; i++) {
                const itemsCount = Math.floor(Math.random() * 4) + 1; // 1-5 items per sale
                const items = [];
                let saleTotal = 0;

                for (let j = 0; j < itemsCount; j++) {
                    const product = products[Math.floor(Math.random() * products.length)];
                    const quantity = Math.floor(Math.random() * 2) + 1; // 1-3 units
                    const itemTotal = product.price * quantity;

                    items.push({
                        product_id: product.id,
                        product_name: product.name,
                        quantity,
                        unit_price: product.price,
                        total: itemTotal
                    });

                    saleTotal += itemTotal;
                }

                // Add some time variation throughout the day
                const hourOffset = Math.floor(Math.random() * 12) + 9; // 9am - 9pm
                const minuteOffset = Math.floor(Math.random() * 60);
                const saleTimestamp = new Date(currentDate);
                saleTimestamp.setHours(hourOffset, minuteOffset, 0, 0);

                sales.push({
                    id: `sale_${saleId.toString().padStart(6, '0')}`,
                    tenant_id: config.tenantId,
                    timestamp: Timestamp.fromDate(saleTimestamp),
                    items,
                    total: parseFloat(saleTotal.toFixed(2)),
                    payment_method: Math.random() > 0.4 ? 'card' : 'cash'
                });

                saleId++;
            }

            // Move to next day
            currentDate.setDate(currentDate.getDate() + 1);
        }

        return sales;
    }

    /**
     * Generate inventory batches
     */
    static generateInventoryBatches(products: GeneratedProduct[], config: GeneratorConfig) {
        const batches = [];
        let batchId = 1;

        for (const product of products) {
            // Create 3-5 batches per product over the year
            const batchCount = Math.floor(Math.random() * 3) + 3;

            for (let i = 0; i < batchCount; i++) {
                const dayOffset = Math.floor((365 / batchCount) * i);
                const batchDate = new Date(config.startDate);
                batchDate.setDate(batchDate.getDate() + dayOffset);

                batches.push({
                    id: `batch_${batchId.toString().padStart(6, '0')}`,
                    tenant_id: config.tenantId,
                    product_id: product.id,
                    product_name: product.name,
                    quantity: Math.floor(Math.random() * 100) + 50,
                    received_date: Timestamp.fromDate(batchDate),
                    expiration_date: Timestamp.fromDate(new Date(batchDate.getTime() + 14 * 24 * 60 * 60 * 1000)),
                    status: 'active'
                });

                batchId++;
            }
        }

        return batches;
    }

    /**
     * Helper: Get random brand name
     */
    private static getRandomBrand(): string {
        const brands = [
            'Ametller Origen',
            'Hacendado',
            'Nestlé',
            'Danone',
            'President',
            'Central Lechera',
            'La Fageda',
            'Casa Tarradellas'
        ];
        return brands[Math.floor(Math.random() * brands.length)];
    }

    /**
     * Generate waste/donation events
     */
    static generateWasteEvents(products: GeneratedProduct[], sales: GeneratedSale[], config: GeneratorConfig) {
        const wasteEvents = [];
        let wasteId = 1;

        // Generate 1-2 waste events per week (52-104 events per year)
        const currentDate = new Date(config.startDate);
        const endDate = new Date(config.endDate);

        while (currentDate <= endDate) {
            // Random waste event every 3-7 days
            if (Math.random() > 0.5) {
                const product = products[Math.floor(Math.random() * products.length)];
                const quantity = Math.floor(Math.random() * 5) + 1;
                const isDonation = Math.random() > 0.6;

                wasteEvents.push({
                    id: `waste_${wasteId.toString().padStart(5, '0')}`,
                    tenant_id: config.tenantId,
                    product_id: product.id,
                    product_name: product.name,
                    quantity,
                    type: isDonation ? 'donation' : 'waste',
                    reason: isDonation ? 'near_expiry' : 'expired',
                    timestamp: Timestamp.fromDate(new Date(currentDate)),
                    value_lost: isDonation ? 0 : product.price * quantity
                });

                wasteId++;
            }

            currentDate.setDate(currentDate.getDate() + Math.floor(Math.random() * 4) + 3);
        }

        return wasteEvents;
    }
}

export default POSDataGenerator;
