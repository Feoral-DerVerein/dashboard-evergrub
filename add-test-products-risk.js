// Script para añadir productos de prueba al Motor de Riesgos
// Ejecutar en consola del navegador

async function addTestProductsForRiskEngine() {
    const { db } = await import('./lib/firebase');
    const { collection, addDoc } = await import('firebase/firestore');
    const { auth } = await import('./lib/firebase');

    const userId = auth.currentUser?.uid;
    if (!userId) {
        console.error('No hay usuario autenticado');
        return;
    }

    console.log('🔧 Creando productos de prueba para Motor de Riesgos...');

    const testProducts = [
        // Productos próximos a caducar (URGENTE)
        {
            tenant_id: userId,
            product_name: 'Leche Entera',
            sku: 'MILK-001',
            quantity: 8,
            stock_quantity: 8,
            price: 2.50,
            cost: 1.20,
            category: 'Lácteos',
            expiration_date: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Mañana
            status: 'active',
            createdAt: new Date()
        },
        {
            tenant_id: userId,
            product_name: 'Yogurt Natural',
            sku: 'YOG-002',
            quantity: 5,
            stock_quantity: 5,
            price: 1.80,
            cost: 0.90,
            category: 'Lácteos',
            expiration_date: new Date(Date.now() + 0 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // HOY
            status: 'active',
            createdAt: new Date()
        },
        // Productos con stock bajo
        {
            tenant_id: userId,
            product_name: 'Pan Integral',
            sku: 'BREAD-003',
            quantity: 3,
            stock_quantity: 3,
            price: 3.50,
            cost: 1.50,
            category: 'Panadería',
            expiration_date: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 5 días
            status: 'active',
            createdAt: new Date()
        },
        {
            tenant_id: userId,
            product_name: 'Tomates',
            sku: 'VEG-004',
            quantity: 2,
            stock_quantity: 2,
            price: 4.00,
            cost: 2.00,
            category: 'Frutas y Verduras',
            expiration_date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 3 días
            status: 'active',
            createdAt: new Date()
        },
        // Productos con sobre-stock
        {
            tenant_id: userId,
            product_name: 'Arroz Blanco 1kg',
            sku: 'RICE-005',
            quantity: 150,
            stock_quantity: 150,
            price: 2.20,
            cost: 1.00,
            category: 'Almacén',
            status: 'active',
            createdAt: new Date()
        },
        // Productos normales
        {
            tenant_id: userId,
            product_name: 'Aceite de Oliva',
            sku: 'OIL-006',
            quantity: 25,
            stock_quantity: 25,
            price: 8.50,
            cost: 4.00,
            category: 'Almacén',
            expiration_date: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 6 meses
            status: 'active',
            createdAt: new Date()
        }
    ];

    const productsRef = collection(db, 'products');

    for (const product of testProducts) {
        await addDoc(productsRef, product);
        console.log('✅ Creado:', product.product_name);
    }

    console.log('🎉 ¡6 productos de prueba creados!');
    console.log('🔄 Recarga el Dashboard para ver el Motor de Riesgos actualizado');
}

// Ejecutar
addTestProductsForRiskEngine();
