/**
 * Script to create demo operational tasks in Firebase
 * Run this in the browser console while logged in
 */

import { db } from './lib/firebase';
import { collection, addDoc, Timestamp } from 'firebase/firestore';

async function createDemoTasks() {
    // Get current user ID from Firebase Auth
    const userId = 'fes@gmail.com'; // Replace with actual user ID

    const demoTasks = [
        {
            tenant_id: userId,
            title: 'Aplicar descuento urgente - Yogur Natural',
            description: 'Considera crear promoción o donar 30 unidades. Caduca en 2 días.',
            priority: 'high',
            category: 'discount',
            location: 'Sección Frescos, Pasillo 4, Estante B',
            products: [
                {
                    product_id: 'prod_yogur_001',
                    product_name: 'Yogur Natural',
                    quantity: 30,
                    action: 'Aplicar etiqueta amarilla -30%'
                }
            ],
            status: 'pending',
            created_at: Timestamp.now(),
            estimated_time_minutes: 5
        },
        {
            tenant_id: userId,
            title: 'Reponer stock - Pan Integral',
            description: 'Solo 5 unidades disponibles. Considera reponer.',
            priority: 'medium',
            category: 'restock',
            location: 'Sección Panadería',
            products: [
                {
                    product_id: 'prod_pan_002',
                    product_name: 'Pan Integral',
                    quantity: 20,
                    action: 'Reponer desde almacén'
                }
            ],
            status: 'pending',
            created_at: Timestamp.now(),
            estimated_time_minutes: 10
        },
        {
            tenant_id: userId,
            title: 'Preparar donación - Frutas próximas a caducar',
            description: 'Separar para Banco de Alimentos',
            priority: 'medium',
            category: 'donation',
            location: 'Sección Frutas',
            products: [
                {
                    product_id: 'prod_manzanas_003',
                    product_name: 'Manzanas',
                    quantity: 15,
                    action: 'Separar para donación'
                },
                {
                    product_id: 'prod_platanos_004',
                    product_name: 'Plátanos',
                    quantity: 10,
                    action: 'Separar para donación'
                }
            ],
            status: 'pending',
            created_at: Timestamp.now(),
            estimated_time_minutes: 8
        }
    ];

    console.log('🚀 Creando tareas de demostración...');

    for (const task of demoTasks) {
        try {
            const docRef = await addDoc(collection(db, 'operational_tasks'), task);
            console.log('✅ Tarea creada:', task.title, '(ID:', docRef.id, ')');
        } catch (error) {
            console.error('❌ Error creando tarea:', task.title, error);
        }
    }

    console.log('🎉 ¡Proceso completado! Ahora pregunta al chatbot: "tareas pendientes"');
}

// Auto-execute
createDemoTasks();
