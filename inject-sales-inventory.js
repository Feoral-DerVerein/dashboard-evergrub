/**
 * Script para cargar datos de Sales e Inventory Batches
 * Ejecutar: npm run inject-data (agregar script en package.json)
 * o directamente: node inject-sales-inventory.js
 */

import { initializeApp } from 'firebase/app';
import { getFirestore, collection, addDoc, getDocs, query, where } from 'firebase/firestore';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import dotenv from 'dotenv';

dotenv.config();

// Configuración de Firebase desde variables de entorno
const firebaseConfig = {
    apiKey: process.env.VITE_FIREBASE_API_KEY,
    authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.VITE_FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// Productos de ejemplo con sus categorías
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

function randomFloat(min, max) {
    return parseFloat((Math.random() * (max - min) + min).toFixed(2));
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
    console.log('🚀 Iniciando carga de datos de Sales e Inventory...\n');

    // Autenticar - Puedes pasar email y password como argumentos
    const email = process.argv[2] || 'tu-email@example.com';
    const password = process.argv[3] || 'tu-password';

    try {
        console.log(`🔐 Autenticando como: ${email}`);
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const userId = userCredential.user.uid;
        console.log(`✅ Autenticado. User ID: ${userId}\n`);

        // 1. Primero, obtener o crear productos en Firestore
        console.log('📦 Verificando productos existentes...');
        const productsRef = collection(db, 'products');
        const existingProductsQuery = query(productsRef, where('tenant_id', '==', userId));
        const existingProductsSnapshot = await getDocs(existingProductsQuery);
        
        let productMap = new Map(); // Map de SKU -> product_id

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

        console.log(`\n📊 Mapa de productos: ${productMap.size} productos cargados.\n`);

        // 2. Crear Inventory Batches
        console.log('📦 Creando lotes de inventario (inventory_batches)...');
        const inventoryBatchesRef = collection(db, 'inventory_batches');
        const batches = [];
        const batchMap = new Map(); // Map de product_id -> array de batches

        for (const product of PRODUCTS) {
            const productId = productMap.get(product.sku);
            if (!productId) continue;

            // Crear 2-4 lotes por producto con diferentes fechas de expiración
            const numBatches = randomInt(2, 4);
            const productBatches = [];

            for (let i = 0; i < numBatches; i++) {
                // Fechas de expiración variables: algunos expirando pronto, otros más lejos
                const daysUntilExpiration = i === 0 ? randomInt(2, 7) : randomInt(10, 30);
                const expirationDate = new Date();
                expirationDate.setDate(expirationDate.getDate() + daysUntilExpiration);

                const receptionDate = getDateDaysAgo(randomInt(5, 20));
                const initialQuantity = randomInt(20, 80);
                const currentQuantity = randomInt(Math.floor(initialQuantity * 0.3), initialQuantity);

                const batch = {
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
                };

                const docRef = await addDoc(inventoryBatchesRef, batch);
                productBatches.push({ id: docRef.id, ...batch });
                batches.push(batch);
            }

            batchMap.set(productId, productBatches);
            console.log(`  ✅ ${product.name}: ${numBatches} lotes creados`);
        }

        console.log(`\n✅ Total: ${batches.length} lotes de inventario creados.\n`);

        // 3. Crear Sales (ventas) - coherentes con los productos
        console.log('💰 Creando historial de ventas (últimos 30 días)...');
        const salesRef = collection(db, 'sales');
        const sales = [];
        const today = new Date();

        // Generar ventas para los últimos 30 días
        for (let i = 0; i < 30; i++) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            
            // 3-8 ventas por día
            const salesPerDay = randomInt(3, 8);

            for (let j = 0; j < salesPerDay; j++) {
                // Seleccionar 1-4 productos aleatorios para esta venta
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

                // Calcular items y total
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

                const sale = {
                    tenant_id: userId,
                    sale_date: date.toISOString(),
                    created_at: date.toISOString(),
                    total_price: parseFloat(totalPrice.toFixed(2)),
                    amount: parseFloat(totalPrice.toFixed(2)),
                    items: items,
                    items_count: items.length,
                    payment_method: ['credit_card', 'cash', 'debit_card'][randomInt(0, 2)],
                    status: 'completed'
                };

                await addDoc(salesRef, sale);
                sales.push(sale);
            }

            if ((i + 1) % 10 === 0) {
                console.log(`  📅 Procesados ${i + 1} días...`);
            }
        }

        console.log(`\n✅ Total: ${sales.length} ventas creadas.\n`);

        // Resumen final
        const totalRevenue = sales.reduce((sum, s) => sum + s.total_price, 0);
        const totalItems = sales.reduce((sum, s) => sum + s.items_count, 0);
        const avgSaleValue = totalRevenue / sales.length;

        console.log('═══════════════════════════════════════════════');
        console.log('🎉 ¡Datos cargados exitosamente!\n');
        console.log('📊 RESUMEN:');
        console.log(`   📦 Productos: ${productMap.size}`);
        console.log(`   🏷️  Lotes de Inventario: ${batches.length}`);
        console.log(`   💰 Ventas: ${sales.length}`);
        console.log(`   📈 Ingresos Totales: €${totalRevenue.toFixed(2)}`);
        console.log(`   🛒 Items Vendidos: ${totalItems}`);
        console.log(`   💵 Valor Promedio de Venta: €${avgSaleValue.toFixed(2)}`);
        console.log('\n🔄 Recarga el Dashboard para ver los cambios');
        console.log('═══════════════════════════════════════════════\n');

    } catch (error) {
        console.error('❌ Error:', error.message);
        console.log('\n💡 Uso: node inject-sales-inventory.js <email> <password>');
        console.log('Ejemplo: node inject-sales-inventory.js user@example.com mypassword\n');
    }
}

injectSalesAndInventory();
