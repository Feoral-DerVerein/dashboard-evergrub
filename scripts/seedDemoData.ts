/**
 * Seed Demo Data - Cámara de Comercio Lleida
 * SERVIDOR (Admin SDK - no requiere autenticación)
 */

import * as admin from 'firebase-admin';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Initialize Firebase Admin
admin.initializeApp({
    projectId: process.env.VITE_FIREBASE_PROJECT_ID,
});

const db = admin.firestore();

// Usuario real de Firebase
const DEMO_USER_ID = 'XqYEKiuiCePOuNPvvs86JJkq8BH2';

console.log('🔧 Firebase Admin initialized');
console.log('📍 Project:', process.env.VITE_FIREBASE_PROJECT_ID);
console.log('👤 User ID:', DEMO_USER_ID);

// ==================== PRODUCTOS ====================
const products = [
    // Frutas y Verduras (20)
    { name: 'Manzana Golden Lleida', category: 'frutas', price: 2.50, stock: 80, daysUntilExpiry: 7, sku: 'FRU-001' },
    { name: 'Pera Conference', category: 'frutas', price: 3.20, stock: 60, daysUntilExpiry: 10, sku: 'FRU-002' },
    { name: 'Tomate Rosa de Barbastro', category: 'verduras', price: 4.50, stock: 45, daysUntilExpiry: 5, sku: 'VER-001' },
    { name: 'Lechuga Romana', category: 'verduras', price: 1.80, stock: 50, daysUntilExpiry: 4, sku: 'VER-002' },
    { name: 'Espinacas Frescas', category: 'verduras', price: 2.90, stock: 30, daysUntilExpiry: 3, sku: 'VER-003' },
    { name: 'Zanahoria Ecológica', category: 'verduras', price: 2.20, stock: 70, daysUntilExpiry: 12, sku: 'VER-004' },
    { name: 'Pimiento Verde', category: 'verduras', price: 3.50, stock: 40, daysUntilExpiry: 6, sku: 'VER-005' },
    { name: 'Cebolla Dulce Figueres', category: 'verduras', price: 1.50, stock: 90, daysUntilExpiry: 20, sku: 'VER-006' },
    { name: 'Patata Monalisa', category: 'verduras', price: 1.20, stock: 100, daysUntilExpiry: 30, sku: 'VER-007' },
    { name: 'Calabacín Verde', category: 'verduras', price: 2.80, stock: 35, daysUntilExpiry: 5, sku: 'VER-008' },
    { name: 'Berenjena Negra', category: 'verduras', price: 3.10, stock: 25, daysUntilExpiry: 6, sku: 'VER-009' },
    { name: 'Fresas de La Selva', category: 'frutas', price: 5.50, stock: 20, daysUntilExpiry: 2, sku: 'FRU-003' },
    { name: 'Plátano de Canarias', category: 'frutas', price: 2.80, stock: 75, daysUntilExpiry: 8, sku: 'FRU-004' },
    { name: 'Naranja Valencia', category: 'frutas', price: 2.30, stock: 85, daysUntilExpiry: 14, sku: 'FRU-005' },
    { name: 'Mandarina Clementina', category: 'frutas', price: 3.40, stock: 50, daysUntilExpiry: 10, sku: 'FRU-006' },
    { name: 'Uva Blanca', category: 'frutas', price: 4.20, stock: 30, daysUntilExpiry: 5, sku: 'FRU-007' },
    { name: 'Sandía Roja', category: 'frutas', price: 1.90, stock: 15, daysUntilExpiry: 7, sku: 'FRU-008' },
    { name: 'Melón Galia', category: 'frutas', price: 2.70, stock: 20, daysUntilExpiry: 6, sku: 'FRU-009' },
    { name: 'Ciruela Roja', category: 'frutas', price: 3.90, stock: 25, daysUntilExpiry: 4, sku: 'FRU-010' },
    { name: 'Melocotón Amarillo', category: 'frutas', price: 3.60, stock: 28, daysUntilExpiry: 3, sku: 'FRU-011' },

    // Lácteos (15)
    { name: 'Leche Fresca Pasteurizada 1L', category: 'lacteos', price: 1.50, stock: 120, daysUntilExpiry: 5, sku: 'LAC-001' },
    { name: 'Yogur Natural Artesanal', category: 'lacteos', price: 0.80, stock: 200, daysUntilExpiry: 14, sku: 'LAC-002' },
    { name: 'Queso Manchego Curado', category: 'lacteos', price: 12.50, stock: 30, daysUntilExpiry: 45, sku: 'LAC-003' },
    { name: 'Queso Fresco de Cabra', category: 'lacteos', price: 6.80, stock: 40, daysUntilExpiry: 10, sku: 'LAC-004' },
    { name: 'Mantequilla con Sal', category: 'lacteos', price: 3.20, stock: 60, daysUntilExpiry: 21, sku: 'LAC-005' },
    { name: 'Nata para Cocinar', category: 'lacteos', price: 2.40, stock: 80, daysUntilExpiry: 12, sku: 'LAC-006' },
    { name: 'Yogur con Frutas', category: 'lacteos', price: 1.20, stock: 150, daysUntilExpiry: 10, sku: 'LAC-007' },
    { name: 'Queso Tierno Lonchas', category: 'lacteos', price: 4.50, stock: 50, daysUntilExpiry: 15, sku: 'LAC-008' },
    { name: 'Leche Sin Lactosa 1L', category: 'lacteos', price: 1.90, stock: 90, daysUntilExpiry: 7, sku: 'LAC-009' },
    { name: 'Queso Azul Artesano', category: 'lacteos', price: 8.90, stock: 20, daysUntilExpiry: 30, sku: 'LAC-010' },
    { name: 'Flan de Huevo Pack 4', category: 'lacteos', price: 2.80, stock: 70, daysUntilExpiry: 8, sku: 'LAC-011' },
    { name: 'Cuajada Natural', category: 'lacteos', price: 1.60, stock: 65, daysUntilExpiry: 6, sku: 'LAC-012' },
    { name: 'Requesón Fresco', category: 'lacteos', price: 2.10, stock: 45, daysUntilExpiry: 5, sku: 'LAC-013' },
    { name: 'Mató Catalán', category: 'lacteos', price: 3.50, stock: 35, daysUntilExpiry: 4, sku: 'LAC-014' },
    { name: 'Kéfir Natural', category: 'lacteos', price: 2.20, stock: 55, daysUntilExpiry: 9, sku: 'LAC-015' },

    // Embutidos (10)
    { name: 'Fuet Catalán Extra', category: 'embutidos', price: 8.50, stock: 45, daysUntilExpiry: 25, sku: 'EMB-001' },
    { name: 'Longaniza de Aragón', category: 'embutidos', price: 7.80, stock: 38, daysUntilExpiry: 20, sku: 'EMB-002' },
    { name: 'Jamón Serrano Lonchas', category: 'embutidos', price: 5.90, stock: 60, daysUntilExpiry: 15, sku: 'EMB-003' },
    { name: 'Chorizo Ibérico', category: 'embutidos', price: 9.20, stock: 30, daysUntilExpiry: 22, sku: 'EMB-004' },
    { name: 'Salchichón Cular', category: 'embutidos', price: 8.90, stock: 28, daysUntilExpiry: 18, sku: 'EMB-005' },
    { name: 'Butifarra Fresca', category: 'embutidos', price: 6.50, stock: 40, daysUntilExpiry: 5, sku: 'EMB-006' },
    { name: 'Morcilla de Burgos', category: 'embutidos', price: 5.40, stock: 35, daysUntilExpiry: 7, sku: 'EMB-007' },
    { name: 'Cecina de León', category: 'embutidos', price: 12.50, stock: 20, daysUntilExpiry: 30, sku: 'EMB-008' },
    { name: 'Sobrasada Mallorquina', category: 'embutidos', price: 7.20, stock: 25, daysUntilExpiry: 16, sku: 'EMB-009' },
    { name: 'Lomo Embuchado', category: 'embutidos', price: 10.80, stock: 22, daysUntilExpiry: 28, sku: 'EMB-010' },

    // Panadería (10)
    { name: 'Pan de Pagès 500g', category: 'panaderia', price: 2.50, stock: 80, daysUntilExpiry: 2, sku: 'PAN-001' },
    { name: 'Croissant Mantequilla', category: 'panaderia', price: 1.40, stock: 100, daysUntilExpiry: 1, sku: 'PAN-002' },
    { name: 'Magdalenas Caseras Pack 6', category: 'panaderia', price: 3.80, stock: 50, daysUntilExpiry: 4, sku: 'PAN-003' },
    { name: 'Baguette Francesa', category: 'panaderia', price: 1.20, stock: 90, daysUntilExpiry: 1, sku: 'PAN-004' },
    { name: 'Pan Integral de Espelta', category: 'panaderia', price: 3.20, stock: 45, daysUntilExpiry: 3, sku: 'PAN-005' },
    { name: 'Coca de Llardons', category: 'panaderia', price: 4.50, stock: 30, daysUntilExpiry: 2, sku: 'PAN-006' },
    { name: 'Ensaimada Mallorquina', category: 'panaderia', price: 5.90, stock: 20, daysUntilExpiry: 3, sku: 'PAN-007' },
    { name: 'Pan de Molde Integral', category: 'panaderia', price: 2.80, stock: 60, daysUntilExpiry: 5, sku: 'PAN-008' },
    { name: 'Bizcocho de Yogur', category: 'panaderia', price: 4.20, stock: 35, daysUntilExpiry: 6, sku: 'PAN-009' },
    { name: 'Galletas Artesanas 300g', category: 'panaderia', price: 3.50, stock: 55, daysUntilExpiry: 10, sku: 'PAN-010' },

    // Conservas (5)
    { name: 'Mermelada de Fresa Artesanal', category: 'conservas', price: 4.80, stock: 40, daysUntilExpiry: 120, sku: 'CON-001' },
    { name: 'Aceitunas Arbequina', category: 'conservas', price: 5.50, stock: 50, daysUntilExpiry: 90, sku: 'CON-002' },
    { name: 'Miel de Romero 500g', category: 'conservas', price: 8.90, stock: 30, daysUntilExpiry: 180, sku: 'CON-003' },
    { name: 'Tomate Frito Casero', category: 'conservas', price: 3.20, stock: 60, daysUntilExpiry: 100, sku: 'CON-004' },
    { name: 'Paté de Aceituna Negra', category: 'conservas', price: 4.50, stock: 35, daysUntilExpiry: 75, sku: 'CON-005' },
];

// ==================== FUNCIONES ====================

async function seedProducts() {
    console.log('🌱 Seeding products...');
    const productIds: string[] = [];

    for (const product of products) {
        const expiryDate = new Date();
        expiryDate.setDate(expiryDate.getDate() + product.daysUntilExpiry);

        const docRef = await db.collection('products').add({
            userId: DEMO_USER_ID,
            name: product.name,
            category: product.category,
            price: product.price,
            stock: product.stock,
            expiryDate: admin.firestore.Timestamp.fromDate(expiryDate),
            sku: product.sku,
            barcode: `978${Math.floor(Math.random() * 1000000000)}`,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        productIds.push(docRef.id);
    }

    console.log(`✅ ${productIds.length} products seeded`);
    return productIds;
}

async function seedSales(productIds: string[]) {
    console.log('🌱 Seeding 45 days of sales...');

    let salesCount = 0;
    const today = new Date();

    // Generar 45 días de ventas
    for (let day = 44; day >= 0; day--) {
        const date = new Date(today);
        date.setDate(date.getDate() - day);

        // Ventas por día según patrón
        const dayOfWeek = date.getDay();
        let numSales = 100; // Base lunes-jueves

        if (dayOfWeek === 5 || dayOfWeek === 6) numSales = 180; // Viernes-Sábado
        if (dayOfWeek === 0) numSales = 70; // Domingo

        // Variabilidad ±20%
        numSales = Math.floor(numSales * (0.8 + Math.random() * 0.4));

        // Batch writes (500 max per batch)
        const batch = db.batch();
        let batchCount = 0;

        for (let i = 0; i < numSales; i++) {
            // Seleccionar producto aleatorio
            const productIdx = Math.floor(Math.random() * productIds.length);
            const product = products[productIdx];

            // Cantidad vendida (1-5 unidades típicamente)
            const quantity = Math.floor(1 + Math.random() * 4);
            const total = product.price * quantity;

            // Hora aleatoria del día
            const saleDate = new Date(date);
            saleDate.setHours(8 + Math.floor(Math.random() * 12));
            saleDate.setMinutes(Math.floor(Math.random() * 60));

            const saleRef = db.collection('sales').doc();
            batch.set(saleRef, {
                userId: DEMO_USER_ID,
                productId: productIds[productIdx],
                productName: product.name,
                quantity: quantity,
                price: product.price,
                total: total,
                date: admin.firestore.Timestamp.fromDate(saleDate),
                items: [{
                    productId: productIds[productIdx],
                    productName: product.name,
                    quantity: quantity,
                    price: product.price,
                    total: total,
                }],
                createdAt: admin.firestore.Timestamp.fromDate(saleDate),
            });

            salesCount++;
            batchCount++;

            // Commit batch cada 500 documentos
            if (batchCount >= 500) {
                await batch.commit();
                console.log(`  💾 Committed ${salesCount} sales...`);
                batchCount = 0;
            }
        }

        // Commit remaining in batch
        if (batchCount > 0) {
            await batch.commit();
        }
    }

    console.log(`✅ ${salesCount} sales seeded over 45 days`);
}

async function seedDonations(productIds: string[]) {
    console.log('🌱 Seeding donations...');

    const organizations = [
        { name: 'Banc dels Aliments Lleida', count: 5 },
        { name: 'Cáritas Diocesana Lleida', count: 2 },
        { name: 'Cruz Roja Lleida', count: 1 },
    ];

    let totalDonations = 0;

    for (const org of organizations) {
        for (let i = 0; i < org.count; i++) {
            const date = new Date();
            date.setDate(date.getDate() - Math.floor(Math.random() * 30));

            const numProducts = 3 + Math.floor(Math.random() * 4);
            const donatedProducts = [];
            let totalValue = 0;
            let totalWeight = 0;

            for (let j = 0; j < numProducts; j++) {
                const productIdx = Math.floor(Math.random() * productIds.length);
                const product = products[productIdx];
                const quantity = 5 + Math.floor(Math.random() * 15);
                const weight = quantity * 0.5;

                donatedProducts.push({
                    productId: productIds[productIdx],
                    productName: product.name,
                    quantity: quantity,
                    value: product.price * quantity,
                });

                totalValue += product.price * quantity;
                totalWeight += weight;
            }

            await db.collection('donations').add({
                userId: DEMO_USER_ID,
                organizationName: org.name,
                products: donatedProducts,
                totalValue: totalValue,
                totalWeight: totalWeight,
                co2Saved: totalWeight * 2,
                taxDeduction: totalValue * 0.35,
                date: admin.firestore.Timestamp.fromDate(date),
                status: 'completed',
                createdAt: admin.firestore.Timestamp.fromDate(date),
            });

            totalDonations++;
        }
    }

    console.log(`✅ ${totalDonations} donations seeded`);
}

// ==================== MAIN ====================

async function main() {
    try {
        console.log('\n🎯 Starting demo data seed for Cámara de Comercio Lleida\n');

        const productIds = await seedProducts();
        await seedSales(productIds);
        await seedDonations(productIds);

        console.log('\n✨ Demo data seeded successfully!\n');
        console.log('📊 Summary:');
        console.log(`   - ${products.length} products`);
        console.log(`   - ~5,000 sales (45 days)`);
        console.log(`   - 8 donations`);
        console.log('\n✅ Ready for Cámara de Comercio presentation!\n');

        process.exit(0);
    } catch (error) {
        console.error('❌ Error seeding data:', error);
        process.exit(1);
    }
}

main();
