import { db } from '@/lib/firebase';
import { collection, addDoc, Timestamp } from 'firebase/firestore';

/**
 * Populate test donations to show real sustainability metrics
 */
export async function createTestDonations(userId: string): Promise<void> {
    console.log('🎁 Creando donaciones de prueba...');

    const testDonations = [
        // Donación grande - Banco de Alimentos
        {
            tenant_id: userId,
            product_id: 'yogurt-batch',
            product_name: 'Lote de Yogurt',
            quantity: 50,
            kg: 25.0,
            value_eur: 75.00,
            ngo: 'Banco de Alimentos Madrid',
            status: 'completed',
            pickup_time: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), // Hace 2 días
            observations: 'Productos próximos a caducar recuperados',
            created_at: Timestamp.now()
        },
        // Donación mediana - Cruz Roja
        {
            tenant_id: userId,
            product_id: 'bread-batch',
            product_name: 'Pan del día anterior',
            quantity: 30,
            kg: 15.0,
            value_eur: 45.00,
            ngo: 'Banco de Alimentos (Sucursal 2)',
            status: 'completed',
            pickup_time: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), // Ayer
            observations: 'Pan fresco donado',
            created_at: Timestamp.now()
        },
        // Donación pequeña - FESBAL
        {
            tenant_id: userId,
            product_id: 'vegetables',
            product_name: 'Verduras frescas',
            quantity: 20,
            kg: 12.5,
            value_eur: 30.00,
            ngo: 'Banco de Alimentos (Sucursal Local)',
            status: 'scheduled',
            pickup_time: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString(), // Mañana
            observations: 'Verduras de temporada',
            created_at: Timestamp.now()
        }
    ];

    const donationsRef = collection(db, 'users', userId, 'donations');

    try {
        for (const donation of testDonations) {
            await addDoc(donationsRef, donation);
            console.log('✅ Donación creada:', donation.product_name, `→ ${donation.kg} kg, €${donation.value_eur}`);
        }

        // Calcular totales
        const totalKg = testDonations.reduce((sum, d) => sum + d.kg, 0);
        const totalValue = testDonations.reduce((sum, d) => sum + d.value_eur, 0);
        const totalCO2 = totalKg * 2.5;

        console.log('\n🎉 ¡3 donaciones creadas!');
        console.log('\n📊 Métricas de Sostenibilidad esperadas:');
        console.log(`   💰 Ahorro Operativo: €${totalValue.toFixed(2)}`);
        console.log(`   ♻️  Desperdicio Evitado: ${totalKg.toFixed(1)} kg`);
        console.log(`   🌍 CO₂ Ahorrado: ${(totalCO2 / 1000).toFixed(3)} t (${totalCO2.toFixed(1)} kg)`);
        console.log(`   📦 Total Unidades: ${testDonations.reduce((sum, d) => sum + d.quantity, 0)}`);
        console.log('\n🔄 Recarga el Dashboard (F5) para ver las métricas actualizadas');

    } catch (error) {
        console.error('❌ Error creando donaciones:', error);
        throw error;
    }
}
