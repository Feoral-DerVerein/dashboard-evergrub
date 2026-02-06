/**
 * Script para cargar datos de Sales e Inventory Batches
 * Ejecutar en la consola del navegador (ya autenticado)
 */

import { db, auth } from './src/lib/firebase';
import { collection, addDoc, getDocs, query, where } from 'firebase/firestore';

// Productos de ejemplo
const PRODUCTS = [
    { name: 'Leche Entera', category: 'Lácteos', price: 1.50, sku: 'LAC-001' },
    { name: 'Yogurt Natural', category: 'Lácteos', price: 0.80, sku: 'LAC-002' },
    { name: 'Queso Manchego', category: 'Lácteos', price: 8.50, sku: 'LAC-003' },
    { name: 'Pan Integral', category: 'Panadería', price: 1.20, sku: 'PAN-001' },
    { name: 'Croissant', category: 'Panadería', price: 1.50, sku: 'PAN-002' },
    { name: 'Manzanas', category: 'Frutas', price: 2.50, sku: 'FRU-001' },
    { name: 'Plátanos', category: 'Frutas', price: 1.80, sku: 'FRU-002' },
    { name: 'Tomates', category: 'Verduras', price: 2.20, sku: 'VER-001' },
    { name: 'Lechuga', category: 'Verduras', price: 1.50, sku: 'VER-002' },
    { name: 'Pollo Fileteado', category: 'Carnes', price: 6.50, sku: 'CAR-001' },
    { name: 'Carne Picada', category: 'Carnes', price: 5.80, sku: 'CAR-002' },
    { name: 'Arroz Blanco', category: 'Almacén', price: 2.20, sku: 'ALM-001' },
    { name: 'Pasta Italiana', category: 'Almacén', price: 1.80, sku: 'ALM-002' },
];

function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function getDateDaysAgo(days) {
    const date = new Date();
    date.setDate(date.getDate() - days);
    return date;
}

function formatDate(date) {
    return date.toISOString().split('T')[0];
}

async function injectSalesAndInventory() {
    const user = auth.currentUser;

    if (!user) {
        console.error('❌ No estás autenticado. Por favor inicia sesión primero.');
        return;
    }

    console.log('🚀 Iniciando carga de datos...');
    console.log('👤 Usuario:', user.email);
    console.log('🆔 User ID:', user.uid);

    const userId = user.uid;

    try {
        // 1. Verificar o crear productos
        console.log('\n📦 Verificando productos existentes...');
        const productsRef = collection(db, 'products');
        const existingProductsQuery = query(productsRef, where('tenant_id', '==', userId));
        const existingProductsSnapshot = await getDocs(existingProductsQuery);

        let productMap = new Map();

        if (existingProductsSnapshot.empty) {
            console.log('No hay productos, creando nuevos productos...');

            for (const product of PRODUCTS) {
                const docRef = await addDoc(productsRef, {
                    tenant_id: userId,
                    product_name: product.name,
                    name: product.name,
                    sku: product.sku,
                    category: product.category,
                    price: product.price,
                    stock_quantity: randomInt(20, 100),
                    status: 'active',
                    created_at: new Date().toISOString()
                });
                productMap.set(product.sku, docRef.id);
                console.log(`  ✅ Creado: ${product.name} (${product.sku})`);
            }
        } else {
            console.log(`Encontrados ${existingProductsSnapshot.size} productos existentes.`);
            existingProductsSnapshot.forEach(doc => {
                const data = doc.data();
                if (data.sku) {
                    productMap.set(data.sku, doc.id);
                }
            });
        }

        console.log(`\n📊 Total productos: ${productMap.size}\n`);

        // 2. Crear Inventory Batches
        console.log('📦 Creando lotes de inventario...');
        const inventoryBatchesRef = collection(db, 'inventory_batches');
        let batchCount = 0;

        for (const product of PRODUCTS) {
            const productId = productMap.get(product.sku);
            if (!productId) continue;

            const numBatches = randomInt(2, 4);

            for (let i = 0; i < numBatches; i++) {
                const daysUntilExpiration = i === 0 ? randomInt(2, 7) : randomInt(10, 30);
                const expirationDate = new Date();
                expirationDate.setDate(expirationDate.getDate() + daysUntilExpiration);

                const receptionDate = getDateDaysAgo(randomInt(5, 20));
                const initialQuantity = randomInt(20, 80);
                const currentQuantity = randomInt(Math.floor(initialQuantity * 0.3), initialQuantity);

                await addDoc(inventoryBatchesRef, {
                    tenant_id: userId,
                    product_id: productId,
                    sku: product.sku,
                    product_name: product.name,
                    expiration_date: formatDate(expirationDate),
                    reception_date: formatDate(receptionDate),
                    initial_quantity: initialQuantity,
                    current_quantity: currentQuantity,
                    supplier: `Proveedor ${randomInt(1, 5)}`,
                    status: currentQuantity > 0 ? 'active' : 'consumed',
                    created_at: receptionDate.toISOString()
                });

                batchCount++;
            }

            console.log(`  ✅ ${product.name}: ${numBatches} lotes`);
        }

        console.log(`\n✅ Total: ${batchCount} lotes de inventario creados.\n`);

        // 3. Crear Sales
        console.log('💰 Creando ventas (últimos 30 días)...');
        const salesRef = collection(db, 'sales');
        let salesCount = 0;
        let totalRevenue = 0;

        for (let i = 0; i < 30; i++) {
            const date = new Date();
            date.setDate(date.getDate() - i);

            const salesPerDay = randomInt(3, 8);

            for (let j = 0; j < salesPerDay; j++) {
                const numItems = randomInt(1, 4);
                const selectedProducts = [];
                const usedIndices = new Set();

                for (let k = 0; k < numItems; k++) {
                    let randomIndex;
                    do {
                        randomIndex = randomInt(0, PRODUCTS.length - 1);
                    } while (usedIndices.has(randomIndex));
                    usedIndices.add(randomIndex);
                    selectedProducts.push(PRODUCTS[randomIndex]);
                }

                const items = selectedProducts.map(product => {
                    const quantity = randomInt(1, 5);
                    const price = product.price;
                    return {
                        product_id: productMap.get(product.sku),
                        name: product.name,
                        sku: product.sku,
                        quantity: quantity,
                        price: price,
                        total: parseFloat((quantity * price).toFixed(2))
                    };
                });

                const totalPrice = items.reduce((sum, item) => sum + item.total, 0);

                await addDoc(salesRef, {
                    tenant_id: userId,
                    sale_date: date.toISOString(),
                    created_at: date.toISOString(),
                    total_price: parseFloat(totalPrice.toFixed(2)),
                    amount: parseFloat(totalPrice.toFixed(2)),
                    items: items,
                    items_count: items.length,
                    payment_method: ['credit_card', 'cash', 'debit_card'][randomInt(0, 2)],
                    status: 'completed'
                });

                salesCount++;
                totalRevenue += totalPrice;
            }

            if ((i + 1) % 10 === 0) {
                console.log(`  📅 Procesados ${i + 1} días...`);
            }
        }

        console.log(`\n✅ Total: ${salesCount} ventas creadas.\n`);

        // Resumen
        console.log('═══════════════════════════════════════════════');
        console.log('🎉 ¡Datos cargados exitosamente!\n');
        console.log('📊 RESUMEN:');
        console.log(`   📦 Productos: ${productMap.size}`);
        console.log(`   🏷️  Lotes de Inventario: ${batchCount}`);
        console.log(`   💰 Ventas: ${salesCount}`);
        console.log(`   📈 Ingresos Totales: €${totalRevenue.toFixed(2)}`);
        console.log(`   💵 Valor Promedio: €${(totalRevenue / salesCount).toFixed(2)}`);
        console.log('\n🔄 Recarga la página para ver los cambios');
        console.log('═══════════════════════════════════════════════\n');

        return {
            success: true,
            products: productMap.size,
            batches: batchCount,
            sales: salesCount,
            revenue: totalRevenue
        };

    } catch (error) {
        console.error('❌ Error:', error);
        throw error;
    }
}

// Exportar para uso en consola
window.injectSalesAndInventory = injectSalesAndInventory;

export { injectSalesAndInventory };
