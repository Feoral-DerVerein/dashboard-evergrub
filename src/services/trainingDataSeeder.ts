import { db } from "@/lib/firebase";
import { collection, writeBatch, doc, serverTimestamp } from "firebase/firestore";
import { AMETLLER_MOVEMENTS_1 } from "@/data/ametller_movements_data_1";
import { seedLightGBMForecasts } from "@/services/lightgbmSeeder";

interface ProductSeed {
    id: string;
    sku: string;
    barcode: string;
    name: string;
    category: string;
    unit_weight_kg: number;
    base_price: number;
}

const AMETLLER_PRODUCTS: ProductSeed[] = [
    {
        "id": "ame-001",
        "sku": "AME-001",
        "barcode": "8410001000010",
        "name": "Tomates rama",
        "category": "Produce",
        "unit_weight_kg": 0.5,
        "base_price": 2.95
    },
    {
        "id": "ame-002",
        "sku": "AME-002",
        "barcode": "8410001000027",
        "name": "Fresas bandeja 500g",
        "category": "Produce",
        "unit_weight_kg": 0.5,
        "base_price": 3.5
    },
    {
        "id": "ame-003",
        "sku": "AME-003",
        "barcode": "8410001000034",
        "name": "Melocotones bolsa 1kg",
        "category": "Produce",
        "unit_weight_kg": 1.0,
        "base_price": 3.2
    },
    {
        "id": "ame-004",
        "sku": "AME-004",
        "barcode": "8410001000041",
        "name": "Espinacas bolsa 300g",
        "category": "Produce",
        "unit_weight_kg": 0.3,
        "base_price": 2.1
    },
    {
        "id": "ame-005",
        "sku": "AME-005",
        "barcode": "8410001000058",
        "name": "Alcachofas bandeja x4",
        "category": "Produce",
        "unit_weight_kg": 0.6,
        "base_price": 3.75
    },
    {
        "id": "ame-006",
        "sku": "AME-006",
        "barcode": "8410001000065",
        "name": "Lechugas mesclun 150g",
        "category": "Produce",
        "unit_weight_kg": 0.15,
        "base_price": 1.99
    },
    {
        "id": "ame-007",
        "sku": "AME-007",
        "barcode": "8410001000072",
        "name": "Cerezas bolsa 500g",
        "category": "Produce",
        "unit_weight_kg": 0.5,
        "base_price": 5.5
    },
    {
        "id": "ame-008",
        "sku": "AME-008",
        "barcode": "8410001000089",
        "name": "Calçots bandeja x6",
        "category": "Produce",
        "unit_weight_kg": 0.4,
        "base_price": 2.8
    },
    {
        "id": "ame-009",
        "sku": "AME-009",
        "barcode": "8410001000096",
        "name": "Yogur natural 500g",
        "category": "Lácteos",
        "unit_weight_kg": 0.5,
        "base_price": 1.85
    },
    {
        "id": "ame-010",
        "sku": "AME-010",
        "barcode": "8410001000102",
        "name": "Kéfir de vaca 500ml",
        "category": "Lácteos",
        "unit_weight_kg": 0.5,
        "base_price": 2.4
    },
    {
        "id": "ame-011",
        "sku": "AME-011",
        "barcode": "8410001000119",
        "name": "Queso tierno 250g",
        "category": "Lácteos",
        "unit_weight_kg": 0.25,
        "base_price": 4.2
    },
    {
        "id": "ame-012",
        "sku": "AME-012",
        "barcode": "8410001000126",
        "name": "Huevos camperos docena",
        "category": "Lácteos",
        "unit_weight_kg": 0.72,
        "base_price": 3.6
    },
    {
        "id": "ame-013",
        "sku": "AME-013",
        "barcode": "8410001000133",
        "name": "Canelones carne asada x4",
        "category": "Platos preparados",
        "unit_weight_kg": 0.4,
        "base_price": 5.95
    },
    {
        "id": "ame-014",
        "sku": "AME-014",
        "barcode": "8410001000140",
        "name": "Canelones boletus x4",
        "category": "Platos preparados",
        "unit_weight_kg": 0.4,
        "base_price": 6.5
    },
    {
        "id": "ame-015",
        "sku": "AME-015",
        "barcode": "8410001000157",
        "name": "Canelones jamón ibérico x4",
        "category": "Platos preparados",
        "unit_weight_kg": 0.4,
        "base_price": 7.2
    },
    {
        "id": "ame-016",
        "sku": "AME-016",
        "barcode": "8410001000164",
        "name": "Tortilla de alcachofa 400g",
        "category": "Platos preparados",
        "unit_weight_kg": 0.4,
        "base_price": 4.8
    },
    {
        "id": "ame-017",
        "sku": "AME-017",
        "barcode": "8410001000171",
        "name": "Croquetas calçot x8",
        "category": "Platos preparados",
        "unit_weight_kg": 0.3,
        "base_price": 5.25
    },
    {
        "id": "ame-018",
        "sku": "AME-018",
        "barcode": "8410001000188",
        "name": "Pan artesano hogaza 500g",
        "category": "Panadería",
        "unit_weight_kg": 0.5,
        "base_price": 3.1
    },
    {
        "id": "ame-019",
        "sku": "AME-019",
        "barcode": "8410001000195",
        "name": "Bizcocho zanahoria sin gluten",
        "category": "Panadería",
        "unit_weight_kg": 0.35,
        "base_price": 4.5
    },
    {
        "id": "ame-020",
        "sku": "AME-020",
        "barcode": "8410001000201",
        "name": "Galletas avena artesanas 200g",
        "category": "Panadería",
        "unit_weight_kg": 0.2,
        "base_price": 3.3
    },
    {
        "id": "ame-021",
        "sku": "AME-021",
        "barcode": "8410001000218",
        "name": "Aceite oliva virgen extra 500ml",
        "category": "Despensa",
        "unit_weight_kg": 0.5,
        "base_price": 8.9
    },
    {
        "id": "ame-022",
        "sku": "AME-022",
        "barcode": "8410001000225",
        "name": "Crema de almendra 250g",
        "category": "Despensa",
        "unit_weight_kg": 0.25,
        "base_price": 5.75
    },
    {
        "id": "ame-023",
        "sku": "AME-023",
        "barcode": "8410001000232",
        "name": "Mermelada fresa artesana 250g",
        "category": "Despensa",
        "unit_weight_kg": 0.25,
        "base_price": 3.95
    },
    {
        "id": "ame-024",
        "sku": "AME-024",
        "barcode": "8410001000249",
        "name": "Miel milflores 500g",
        "category": "Despensa",
        "unit_weight_kg": 0.5,
        "base_price": 7.5
    },
    {
        "id": "ame-025",
        "sku": "AME-025",
        "barcode": "8410001000256",
        "name": "Pechuga pollo fileteada 400g",
        "category": "Cárnicos",
        "unit_weight_kg": 0.4,
        "base_price": 5.4
    },
    {
        "id": "ame-026",
        "sku": "AME-026",
        "barcode": "8410001000263",
        "name": "Longaniza artesana 200g",
        "category": "Cárnicos",
        "unit_weight_kg": 0.2,
        "base_price": 4.1
    },
    {
        "id": "ame-027",
        "sku": "AME-027",
        "barcode": "8410001000270",
        "name": "Lubina entera fresca 400g",
        "category": "Pescado",
        "unit_weight_kg": 0.4,
        "base_price": 7.8
    },
    {
        "id": "ame-028",
        "sku": "AME-028",
        "barcode": "8410001000294",
        "name": "Zumo naranja fresco 1L",
        "category": "Bebidas",
        "unit_weight_kg": 1.0,
        "base_price": 3.9
    },
    {
        "id": "ame-029",
        "sku": "AME-029",
        "barcode": "8410001000294",
        "name": "Tomates cherry ecológicos 250g",
        "category": "Produce",
        "unit_weight_kg": 0.25,
        "base_price": 2.6
    },
    {
        "id": "ame-030",
        "sku": "AME-030",
        "barcode": "8410001000300",
        "name": "Leche ecológica entera 1L",
        "category": "Lácteos",
        "unit_weight_kg": 1.0,
        "base_price": 1.95
    }
];

const generateProducts = (): ProductSeed[] => {
    return AMETLLER_PRODUCTS;
};

import { AMETLLER_BATCHES } from "@/data/ametller_batches_data";
import { AMETLLER_BATCHES_2 } from "@/data/ametller_batches_data_2";
import { AMETLLER_BATCHES_3 } from "@/data/ametller_batches_data_3";
import { AMETLLER_BATCHES_4 } from "@/data/ametller_batches_data_4";
import { AMETLLER_BATCHES_5 } from "@/data/ametller_batches_data_5";

const seedBatchChunk = async (userId: string, items: any[]): Promise<void> => {
    const CHUNK_SIZE = 450;
    for (let i = 0; i < items.length; i += CHUNK_SIZE) {
        const chunk = items.slice(i, i + CHUNK_SIZE);
        const firestoreBatch = writeBatch(db);
        chunk.forEach(b => {
            const ref = doc(collection(db, "inventory_batches"));
            firestoreBatch.set(ref, {
                tenant_id: userId,
                product_id: b.sku.toLowerCase(),
                batch_id: b.batch_id,
                sku: b.sku,
                expiration_date: b.expiration_date,
                received_at: b.received_at,
                quantity: b.quantity,
                created_at: serverTimestamp()
            });
        });
        await firestoreBatch.commit();
    }
};

export const seedAmetllerBatches = async (userId: string): Promise<boolean> => {
    try {
        const allBatches = [
            ...AMETLLER_BATCHES,
            ...AMETLLER_BATCHES_2,
            ...AMETLLER_BATCHES_3,
            ...AMETLLER_BATCHES_4,
            ...AMETLLER_BATCHES_5,
        ];
        await seedBatchChunk(userId, allBatches);
        return true;
    } catch (error) {
        console.error("Error seeding Ametller batches:", error);
        return false;
    }
};

export const seedAmetllerMovements = async (userId: string): Promise<boolean> => {
    try {
        const allMovements = [
            ...AMETLLER_MOVEMENTS_1,
        ];
        const CHUNK_SIZE = 450;
        for (let i = 0; i < allMovements.length; i += CHUNK_SIZE) {
            const chunk = allMovements.slice(i, i + CHUNK_SIZE);
            const firestoreBatch = writeBatch(db);
            chunk.forEach((m: any) => {
                const ref = doc(collection(db, "movements"));
                firestoreBatch.set(ref, {
                    tenant_id: userId,
                    product_id: m.sku.toLowerCase(),
                    movement_id: m.movement_id,
                    batch_id: m.batch_id,
                    sku: m.sku,
                    timestamp: m.timestamp,
                    type: m.type,
                    reason_code: m.reason_code,
                    quantity: m.quantity,
                    final_price: m.final_price ?? null,
                    created_at: serverTimestamp()
                });
            });
            await firestoreBatch.commit();
        }
        return true;
    } catch (error) {
        console.error("Error seeding Ametller movements:", error);
        return false;
    }
};

export const seedTrainingData = async (userId: string): Promise<boolean> => {
    try {
        const batch = writeBatch(db);
        const products = generateProducts();

        // 1. Maestro de Artículos (products)
        products.forEach(p => {
            const ref = doc(db, "products", p.id);
            batch.set(ref, {
                tenant_id: userId,
                ...p,
                product_name: p.name,
                price: p.base_price,
                stock_quantity: Math.floor(Math.random() * 100) + 20,
                quantity: Math.floor(Math.random() * 100) + 20,
                created_at: new Date().toISOString(),
                expiration_date: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString() // Some default expiration
            });
        });

        // 2. Sales History (to feed Sales charts)
        const today = new Date();
        products.forEach(p => {
            // Generate 10 sales per product over the last 7 days
            for (let s = 0; s < 10; s++) {
                const saleDate = new Date(today);
                saleDate.setDate(today.getDate() - Math.floor(Math.random() * 7));
                saleDate.setHours(Math.floor(Math.random() * 12) + 9); // Day shift

                const saleRef = doc(collection(db, "sales"));
                const qty = Math.floor(Math.random() * 3) + 1;

                batch.set(saleRef, {
                    tenant_id: userId,
                    user_id: userId,
                    order_id: `ORD-${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
                    amount: Number((p.base_price * qty).toFixed(2)),
                    total_price: Number((p.base_price * qty).toFixed(2)),
                    customer_name: 'Walk-in Customer',
                    sale_date: saleDate.toISOString(),
                    payment_method: Math.random() > 0.3 ? 'card' : 'cash',
                    products: [{
                        name: p.name,
                        quantity: qty,
                        price: p.base_price,
                        category: p.category
                    }],
                    created_at: saleDate.toISOString()
                });
            }
        });

        // 3. Donations (to feed Sustainability metrics)
        const ngoNames = ["Banco de Alimentos", "Cruz Roja", "Cáritas", "ONG Local"];
        products.slice(0, 10).forEach(p => {
            const donationRef = doc(collection(db, "donations"));
            const qty = Math.floor(Math.random() * 15) + 5;
            const weight = qty * p.unit_weight_kg;
            const value = qty * p.base_price;

            batch.set(donationRef, {
                tenant_id: userId,
                product_id: p.id,
                product_name: p.name,
                quantity: qty,
                kg: Number(weight.toFixed(2)),
                total_weight_kg: Number(weight.toFixed(2)),
                value_eur: Number(value.toFixed(2)),
                total_value: Number(value.toFixed(2)),
                ngo_name: ngoNames[Math.floor(Math.random() * ngoNames.length)],
                category: p.category,
                status: 'completed',
                created_at: serverTimestamp()
            });
        });

        // 4. Waste Logs (to feed Waste Monitor)
        products.slice(10, 15).forEach(p => {
            const wasteRef = doc(collection(db, "waste_logs"));
            const qty = Math.floor(Math.random() * 5) + 1;
            const value = qty * p.base_price;

            batch.set(wasteRef, {
                tenant_id: userId,
                product_id: p.id,
                product_name: p.name,
                quantity: qty,
                loss_value: Number(value.toFixed(2)),
                reason: "Caducidad",
                category: p.category,
                created_at: serverTimestamp()
            });
        });

        // 5. Audit Trail (movements)
        products.forEach(p => {
            const ref = doc(collection(db, "movements"));
            batch.set(ref, {
                tenant_id: userId,
                product_id: p.id,
                type: "SALE",
                reason_code: "Venta regular",
                quantity: 1,
                final_price: p.base_price,
                created_at: new Date().toISOString()
            });
        });

        await batch.commit();

        // 6. Custom Ametller Batches (in a separate batch due to size)
        await seedAmetllerBatches(userId);

        // 7. Custom Ametller Movements
        await seedAmetllerMovements(userId);

        // 8. LightGBM Forecasts (demand predictions + order recommendations)
        await seedLightGBMForecasts();

        return true;
    } catch (error) {
        console.error("Error seeding training data:", error);
        return false;
    }
};
