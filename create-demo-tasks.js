// Script para crear tareas operativas de demostración
import { db } from './lib/firebase.js';
import { collection, addDoc, Timestamp } from 'firebase/firestore';

const userId = 'tu_user_id_aqui'; // Reemplazar con tu ID real

async function createDemoTasks() {
    const tasks = [
        {
            tenant_id: userId,
            title: 'Aplicar descuento urgente - Yogur Natural',
            description: 'Considera crear promoción o donar 30 unidades',
            priority: 'high',
            category: 'discount',
            location: 'Sección Frescos, Pasillo 4, Estante B',
            products: [{
                product_id: 'prod_001',
                product_name: 'Yogur Natural',
                quantity: 30,
                action: 'Aplicar etiqueta amarilla -30%'
            }],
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
            products: [{
                product_id: 'prod_002',
                product_name: 'Pan Integral',
                quantity: 20,
                action: 'Reponer desde almacén'
            }],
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
                    product_id: 'prod_003',
                    product_name: 'Manzanas',
                    quantity: 15,
                    action: 'Separar para donación'
                },
                {
                    product_id: 'prod_004',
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

    console.log('Creando tareas de demostración...');

    for (const task of tasks) {
        await addDoc(collection(db, 'operational_tasks'), task);
        console.log('✅ Tarea creada:', task.title);
    }

    console.log('🎉 Tareas de demo creadas exitosamente!');
}

createDemoTasks();
