#!/usr/bin/env node

/**
 * Script para poblar Firebase con datos de prueba
 * Ejecutar: node populate-firebase-data.mjs
 */

import { initializeApp } from 'firebase/app';
import { getFirestore, collection, addDoc, Timestamp } from 'firebase/firestore';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';

// Configuración de Firebase (debe coincidir con tu proyecto)
const firebaseConfig = {
    apiKey: process.env.VITE_FIREBASE_API_KEY || "AIzaSyC4R8VN_example", // Reemplazar
    authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN || "your-project.firebaseapp.com",
    projectId: process.env.VITE_FIREBASE_PROJECT_ID || "your-project-id",
    storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET || "your-project.appspot.com",
    messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "123456789",
    appId: process.env.VITE_FIREBASE_APP_ID || "1:123456789:web:abc123"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

async function populateData() {
    console.log('🚀 Iniciando población de datos...\n');

    // 1. Autenticarse (usar tu email/password)
    const email = process.argv[2] || 'tu-email@example.com';
    const password = process.argv[3] || 'tu-password';

    try {
        console.log(`🔐 Autenticando como: ${email}`);
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const userId = userCredential.user.uid;
        console.log(`✅ Autenticado. User ID: ${userId}\n`);

        // 2. Crear donaciones
        console.log('📦 Creando donaciones...');
        const donationsRef = collection(db, 'users', userId, 'donations');

        const donations = [
            {
                tenant_id: userId,
                product_name: 'Lote de Yogurt',
                quantity: 50,
                kg: 25.0,
                value_eur: 75.00,
                ngo: 'Banco de Alimentos Madrid',
                status: 'completed',
                pickup_time: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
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
                created_at: Timestamp.now()
            }
        ];

        for (const donation of donations) {
            await addDoc(donationsRef, donation);
            console.log(`  ✅ ${donation.product_name} - ${donation.kg} kg, €${donation.value_eur}`);
        }

        // 3. Crear productos para Motor de Riesgos
        console.log('\n📊 Creando productos...');
        const productsRef = collection(db, 'products');

        const products = [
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
                product_name: 'Arroz Blanco',
                sku: 'RICE-005',
                quantity: 150,
                stock_quantity: 150,
                price: 2.20,
                category: 'Almacén',
                status: 'active'
            }
        ];

        for (const product of products) {
            await addDoc(productsRef, product);
            console.log(`  ✅ ${product.product_name} - Stock: ${product.stock_quantity}`);
        }

        // Resumen
        const totalKg = donations.reduce((sum, d) => sum + d.kg, 0);
        const totalValue = donations.reduce((sum, d) => sum + d.value_eur, 0);
        const totalCO2 = totalKg * 2.5;

        console.log('\n🎉 ¡Datos creados exitosamente!\n');
        console.log('📊 Métricas esperadas en Dashboard:');
        console.log(`   💰 Ahorro Operativo: €${totalValue.toFixed(2)}`);
        console.log(`   ♻️  Desperdicio Evitado: ${totalKg.toFixed(1)} kg`);
        console.log(`   🌍 CO₂ Ahorrado: ${(totalCO2 / 1000).toFixed(3)} t`);
        console.log(`   🔴 Riesgo de Agotamiento: ~33% (1/3 productos)`);
        console.log(`   🟠 Riesgo de Sobre-stock: ~33% (1/3 productos)`);
        console.log('\n🔄 Recarga el Dashboard para ver los cambios\n');

    } catch (error) {
        console.error('❌ Error:', error.message);
        console.log('\n💡 Uso: node populate-firebase-data.mjs <email> <password>');
    }
}

populateData();
