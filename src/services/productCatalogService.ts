/**
 * Product Catalog Service — Catálogo GS1 de Productos por GTIN
 *
 * Resuelve GTIN-14 → datos completos del producto (nombre, alergenos,
 * cadena de frío, vida útil, etc.) para uso en el escáner y la recepción.
 *
 * Ref: GS1 Product Data Model v6.0
 */

import { collection, addDoc, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { gs1Utils } from './gs1Service';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Product {
    id?: string;
    tenant_id: string;
    gtin: string;               // GTIN-14 normalizado (14 dígitos)
    ean13?: string;             // EAN-13 para visualización
    name: string;
    brand?: string;
    description?: string;
    category: string;
    subcategory?: string;
    allergens?: string[];       // Lista de alergenos (Regl. UE 1169/2011)
    requires_cold_chain: boolean;
    min_temp_c?: number;
    max_temp_c?: number;
    shelf_life_days?: number;   // Vida útil desde producción
    typical_weight_kg?: number; // Peso habitual de un palé
    units_per_pallet?: number;
    units_per_case?: number;
    supplier_gln?: string;      // GLN del proveedor habitual
    country_of_origin?: string;
    harvest_region?: string;    // Para frutas/verduras
    notes?: string;
    active: boolean;
    created_at?: string;
}

// ─── Service ──────────────────────────────────────────────────────────────────

export const productCatalogService = {

    async getProductByGTIN(gtin: string, tenantId: string): Promise<Product | null> {
        const normalized = gs1Utils.normalizeGTIN(gtin);
        // Try GTIN-14 first
        const q = query(
            collection(db, 'products'),
            where('tenant_id', '==', tenantId),
            where('gtin', '==', normalized),
            where('active', '==', true)
        );
        const snap = await getDocs(q);
        if (!snap.empty) return { id: snap.docs[0].id, ...snap.docs[0].data() } as Product;

        // Try EAN-13 fallback
        const ean13 = normalized.slice(1);
        const q2 = query(
            collection(db, 'products'),
            where('tenant_id', '==', tenantId),
            where('ean13', '==', ean13),
            where('active', '==', true)
        );
        const snap2 = await getDocs(q2);
        if (!snap2.empty) return { id: snap2.docs[0].id, ...snap2.docs[0].data() } as Product;

        return null;
    },

    async getProducts(tenantId: string): Promise<Product[]> {
        const q = query(
            collection(db, 'products'),
            where('tenant_id', '==', tenantId),
            where('active', '==', true)
        );
        const snap = await getDocs(q);
        return snap.docs.map(d => ({ id: d.id, ...d.data() } as Product));
    },

    async addProduct(product: Omit<Product, 'id'>): Promise<string> {
        const gtin14 = gs1Utils.normalizeGTIN(product.gtin);
        const ref = await addDoc(collection(db, 'products'), {
            ...product,
            gtin: gtin14,
            ean13: gtin14.slice(1),
            created_at: new Date().toISOString(),
        });
        return ref.id;
    },

    /**
     * Seeds catálogo de productos demo de Negentropy v1
     * Refleja los SKUs de los proveedores reales del sistema
     */
    async seedDemoProducts(tenantId: string): Promise<void> {
        const existing = await this.getProducts(tenantId);
        if (existing.length > 0) return; // Already seeded

        const products: Omit<Product, 'id'>[] = [
            {
                tenant_id: tenantId,
                gtin: '08415028000014',
                name: 'Almendra Marcona Extra',
                brand: 'Almetllet',
                description: 'Almendra Marcona Extra categoría I, calibre 30/34. Cosecha Lleida 2025. Libre de aflatoxinas.',
                category: 'Frutos Secos',
                subcategory: 'Almendra',
                allergens: ['almendra'],
                requires_cold_chain: false,
                shelf_life_days: 365,
                typical_weight_kg: 450,
                units_per_pallet: 1,
                units_per_case: 10,
                supplier_gln: '0841502800001',
                country_of_origin: 'España',
                harvest_region: 'Lleida, Catalunya',
                active: true,
            },
            {
                tenant_id: tenantId,
                gtin: '08414141000123',
                name: 'Naranja Navelina BIO',
                brand: 'Cooperativa La Plana',
                description: 'Naranja Navelina ecológica certificada CAECV. Cosecha Castelló.',
                category: 'Cítricos',
                subcategory: 'Naranja',
                allergens: [],
                requires_cold_chain: true,
                min_temp_c: 2,
                max_temp_c: 8,
                shelf_life_days: 21,
                typical_weight_kg: 320,
                supplier_gln: '0846400000001',
                country_of_origin: 'España',
                harvest_region: 'Castelló, Comunitat Valenciana',
                active: true,
            },
            {
                tenant_id: tenantId,
                gtin: '08414141000456',
                name: 'Pechuga de Pollo Fresca',
                brand: 'Cárnicas del Ebro',
                category: 'Carne',
                subcategory: 'Pollo',
                allergens: [],
                requires_cold_chain: true,
                min_temp_c: 0,
                max_temp_c: 2,
                shelf_life_days: 5,
                typical_weight_kg: 180,
                country_of_origin: 'España',
                active: true,
            },
            {
                tenant_id: tenantId,
                gtin: '08414141000789',
                name: 'Merluza del Norte Fresca',
                brand: 'Distribuciones MedFresh',
                category: 'Pescado',
                allergens: ['pescado'],
                requires_cold_chain: true,
                min_temp_c: -2,
                max_temp_c: 0,
                shelf_life_days: 3,
                typical_weight_kg: 95,
                country_of_origin: 'España',
                active: true,
            },
        ];

        for (const p of products) await this.addProduct(p);
    },
};
