import { db } from "@/lib/firebase";
import { collection, addDoc, getDocs, query, where, deleteDoc, doc, Timestamp } from "firebase/firestore";

const DEMO_PRODUCTS = [
    {
        product_name: "Yogur Griego 500g",
        category: "Lácteos",
        price: 3.49,
        discount_price: 1.75,
        stock_quantity: 45,
        barcode: "74210001",
        expiration_offset: 1, // Caduca mañana
        section_code: "REF"
    },
    {
        product_name: "Pan de Masa Madre",
        category: "Panadería",
        price: 4.99,
        discount_price: 2.50,
        stock_quantity: 18,
        barcode: "74210002",
        expiration_offset: 2, // Caduca en 2 días
        section_code: "OBR"
    },
    {
        product_name: "Espinacas Baby 200g",
        category: "Verduras",
        price: 2.99,
        discount_price: 2.09,
        stock_quantity: 32,
        barcode: "74210003",
        expiration_offset: 3, // Caduca en 3 días (Advertencia)
        section_code: "FRU"
    },
    {
        product_name: "Filete de Salmón Fresco",
        category: "Pescadería",
        price: 8.99,
        discount_price: 6.29,
        stock_quantity: 12,
        barcode: "74210004",
        expiration_offset: 4, // Caduca en 4 días
        section_code: "REF"
    },
    {
        product_name: "Leche Entera 1L",
        category: "Lácteos",
        price: 1.20,
        stock_quantity: 150,
        barcode: "74210005",
        expiration_offset: 7, // OK
        section_code: "REF"
    },
    {
        product_name: "Manzanas Pack x6",
        category: "Frutas",
        price: 3.99,
        stock_quantity: 80,
        barcode: "74210006",
        expiration_offset: 10, // OK
        section_code: "FRU"
    }
];

export async function seedExpiringProducts(userId: string): Promise<boolean> {
    try {
        console.log("🌱 Seeding expiring products for user:", userId);

        const now = new Date();
        const productsRef = collection(db, "products");

        for (const p of DEMO_PRODUCTS) {
            const expirationDate = new Date();
            expirationDate.setDate(now.getDate() + p.expiration_offset);

            await addDoc(productsRef, {
                product_name: p.product_name,
                category: p.category,
                price: p.price,
                discount_price: p.discount_price || null,
                stock_quantity: p.stock_quantity,
                barcode: p.barcode,
                expiration_date: expirationDate.toISOString(),
                tenant_id: userId,
                section_code: p.section_code,
                created_at: now.toISOString(),
                updated_at: now.toISOString()
            });
        }

        console.log("✅ Seed complete!");
        return true;
    } catch (error) {
        console.error("❌ Error seeding products:", error);
        return false;
    }
}
