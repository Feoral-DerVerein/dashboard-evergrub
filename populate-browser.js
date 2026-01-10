// ========================================
// Script para ejecutar en CONSOLA del NAVEGADOR
// ========================================
// Abre http://localhost:8082 → F12 (Consola) → Pega esto
// ========================================

(async () => {
    console.log('🚀 Iniciando población de datos...\n');

    const { db } = await import('/src/lib/firebase.ts');
    const { collection, addDoc, Timestamp } = await import('firebase/firestore');
    const { auth } = await import('/src/lib/firebase.ts');

    const userId = auth.currentUser?.uid;
    if (!userId) {
        console.error('❌ No estás autenticado. Inicia sesión primero.');
        return;
    }

    console.log(`✅ Usuario autenticado: ${userId}\n`);

    // ==========================================
    // 1. CREAR DONACIONES
    // ==========================================
    console.log('📦 Creando donaciones...');

    const testDonations = [
        {
            tenant_id: userId,
            product_name: 'Lote de Yogurt',
            quantity: 50,
            kg: 25.0,
            value_eur: 75.00,
            ngo: 'Banco de Alimentos Madrid',
            status: 'completed',
            pickup_time: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
            observations: 'Productos próximos a caducar recuperados',
            created_at: Timestamp.now()
        },
        {
            tenant_id: userId,
            product_name: 'Pan del día anterior',
            quantity: 30,
            kg: 15.0,
            value_eur: 45.00,
            ngo: 'Cruz Roja',
            status: 'completed',
            pickup_time: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
            observations: 'Pan fresco donado',
            created_at: Timestamp.now()
        },
        {
            tenant_id: userId,
            product_name: 'Verduras frescas',
            quantity: 20,
            kg: 12.5,
            value_eur: 30.00,
            ngo: 'Cáritas',
            status: 'scheduled',
            pickup_time: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString(),
            observations: 'Verduras de temporada',
            created_at: Timestamp.now()
        }
    ];

    const donationsRef = collection(db, 'users', userId, 'donations');

    for (const donation of testDonations) {
        await addDoc(donationsRef, donation);
        console.log(`  ✅ ${donation.product_name} - ${donation.kg} kg, €${donation.value_eur}`);
    }

    // ==========================================
    // 2. CREAR PRODUCTOS PARA MOTOR DE RIESGOS
    // ==========================================
    console.log('\n📊 Creando productos...');

    const testProducts = [
        {
            tenant_id: userId,
            product_name: 'Yogurt Natural',
            sku: 'YOG-002',
            quantity: 5,
            stock_quantity: 5,
            price: 1.80,
            category: 'Lácteos',
            expiration_date: new Date().toISOString().split('T')[0], // HOY
            status: 'active'
        },
        {
            tenant_id: userId,
            product_name: 'Leche Entera',
            sku: 'MILK-001',
            quantity: 8,
            stock_quantity: 8,
            price: 2.50,
            category: 'Lácteos',
            expiration_date: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Mañana
            status: 'active'
        },
        {
            tenant_id: userId,
            product_name: 'Pan Integral',
            sku: 'BREAD-003',
            quantity: 3,
            stock_quantity: 3,
            price: 3.50,
            category: 'Panadería',
            expiration_date: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            status: 'active'
        },
        {
            tenant_id: userId,
            product_name: 'Arroz Blanco',
            sku: 'RICE-005',
            quantity: 150,
            stock_quantity: 150,
            price: 2.20,
            category: 'Almacén',
            status: 'active'
        }
    ];

    const productsRef = collection(db, 'products');

    for (const product of testProducts) {
        await addDoc(productsRef, product);
        console.log(`  ✅ ${product.product_name} - Stock: ${product.stock_quantity}`);
    }

    // ==========================================
    // RESUMEN
    // ==========================================
    const totalKg = testDonations.reduce((sum, d) => sum + d.kg, 0);
    const totalValue = testDonations.reduce((sum, d) => sum + d.value_eur, 0);
    const totalCO2 = totalKg * 2.5;

    console.log('\n🎉 ¡Datos creados exitosamente!\n');
    console.log('📊 Métricas esperadas en Dashboard:');
    console.log(`   💰 Ahorro Operativo: €${totalValue.toFixed(2)}`);
    console.log(`   ♻️  Desperdicio Evitado: ${totalKg.toFixed(1)} kg`);
    console.log(`   🌍 CO₂ Ahorrado: ${(totalCO2 / 1000).toFixed(3)} t`);
    console.log(`   🔴 Riesgo de Agotamiento: ~37.5%`);
    console.log(`   🟠 Riesgo de Sobre-stock: ~25%`);
    console.log('\n🔄 Recarga el Dashboard (F5) para ver los cambios\n');
})();
