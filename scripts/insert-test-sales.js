/**
 * Script para insertar datos de prueba de ventas con nested items
 * Estructura: Cada venta tiene un array de items vendidos
 * 
 * Uso:
 * 1. npm install firebase-admin (si no está instalado)
 * 2. Exportar service account key como GOOGLE_APPLICATION_CREDENTIALS
 * 3. node scripts/insert-test-sales.js
 */

import admin from 'firebase-admin';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Cargar service account
const serviceAccountPath = join(__dirname, '../python-forecasting-worker/service-account.json');
const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf8'));

// Inicializar Firebase Admin
if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        projectId: 'negentropyai'
    });
}

const db = admin.firestore();

// Tenant ID del usuario actual
const TENANT_ID = '0HiiAijldlcDbpOSwLLiYXhgs4j1';

// Datos de prueba: Ventas con items nested
const testSales = [
    {
        tenant_id: TENANT_ID,
        sale_date: new Date('2026-01-15T14:30:00.000Z'),
        total_amount: 38.0,
        items: [
            {
                product_name: 'Leche Entera',
                quantity: 10,
                unit_price: 2.5,
                subtotal: 25.0
            },
            {
                product_name: 'Pan Integral',
                quantity: 2,
                unit_price: 6.5,
                subtotal: 13.0
            }
        ],
        created_at: admin.firestore.FieldValue.serverTimestamp()
    },
    {
        tenant_id: TENANT_ID,
        sale_date: new Date('2026-01-16T10:00:00.000Z'),
        total_amount: 12.5,
        items: [
            {
                product_name: 'Leche Entera',
                quantity: 5,
                unit_price: 2.5,
                subtotal: 12.5
            }
        ],
        created_at: admin.firestore.FieldValue.serverTimestamp()
    },
    {
        tenant_id: TENANT_ID,
        sale_date: new Date('2026-01-17T16:45:00.000Z'),
        total_amount: 52.0,
        items: [
            {
                product_name: 'Leche Entera',
                quantity: 8,
                unit_price: 2.5,
                subtotal: 20.0
            },
            {
                product_name: 'Pan Integral',
                quantity: 3,
                unit_price: 6.5,
                subtotal: 19.5
            },
            {
                product_name: 'Yogurt Natural',
                quantity: 5,
                unit_price: 2.5,
                subtotal: 12.5
            }
        ],
        created_at: admin.firestore.FieldValue.serverTimestamp()
    },
    {
        tenant_id: TENANT_ID,
        sale_date: new Date('2026-01-18T11:20:00.000Z'),
        total_amount: 19.5,
        items: [
            {
                product_name: 'Pan Integral',
                quantity: 3,
                unit_price: 6.5,
                subtotal: 19.5
            }
        ],
        created_at: admin.firestore.FieldValue.serverTimestamp()
    },
    {
        tenant_id: TENANT_ID,
        sale_date: new Date('2026-01-19T09:15:00.000Z'),
        total_amount: 35.0,
        items: [
            {
                product_name: 'Leche Entera',
                quantity: 6,
                unit_price: 2.5,
                subtotal: 15.0
            },
            {
                product_name: 'Yogurt Natural',
                quantity: 8,
                unit_price: 2.5,
                subtotal: 20.0
            }
        ],
        created_at: admin.firestore.FieldValue.serverTimestamp()
    }
];

async function insertTestSales() {
    console.log('🚀 Iniciando inserción de ventas de prueba...\n');

    try {
        let totalInserted = 0;
        let totalItems = 0;

        for (const sale of testSales) {
            const docRef = await db.collection('sales').add(sale);
            totalInserted++;
            totalItems += sale.items.length;

            console.log(`✅ Venta insertada: ${sale.sale_date.toISOString()}`);
            console.log(`   ID: ${docRef.id}`);
            console.log(`   Total: $${sale.total_amount}`);
            console.log(`   Items: ${sale.items.length}`);
            console.log(`   Productos: ${sale.items.map(i => i.product_name).join(', ')}\n`);
        }

        console.log('━'.repeat(60));
        console.log(`🎉 Completado!`);
        console.log(`   Total ventas insertadas: ${totalInserted}`);
        console.log(`   Total items vendidos: ${totalItems}`);
        console.log(`   Revenue total: $${testSales.reduce((sum, s) => sum + s.total_amount, 0)}`);
        console.log('━'.repeat(60));
        console.log('\n⏳ Espera 1-2 minutos para que los datos se exporten a BigQuery\n');

    } catch (error) {
        console.error('❌ Error insertando datos:', error);
        process.exit(1);
    }

    process.exit(0);
}

// Ejecutar
insertTestSales();
