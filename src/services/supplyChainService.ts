import {
    collection, addDoc, getDocs, getDoc, doc, updateDoc,
    query, where, orderBy, Timestamp, deleteDoc
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { gs1Utils } from './gs1Service';

// ─── Types ────────────────────────────────────────────────────────────────────

export type SupplierCategory = 'farmer' | 'distributor' | 'manufacturer' | 'cooperative';
export type SupplierCert = 'organic' | 'global_gap' | 'ifs' | 'brc' | 'rainforest' | 'none';

export interface Supplier {
    id?: string;
    tenant_id: string;
    name: string;
    location: string;
    category: SupplierCategory;
    certification: SupplierCert;
    contact_email?: string;
    contact_phone?: string;
    gs1_gln?: string;              // GLN del proveedor (13 dígitos GS1)
    gs1_prefix?: string;           // Prefijo GS1 de empresa
    products?: string;             // comma-separated categories they supply
    active: boolean;
    created_at?: string;
}

export type ShipmentStatus = 'pending' | 'in_transit' | 'at_warehouse' | 'delivered' | 'delayed';
export type ChainStage = 'supplier' | 'warehouse' | 'transport' | 'store';

export interface Shipment {
    id?: string;
    tenant_id: string;
    supplier_id: string;
    supplier_name: string;
    product_name: string;
    product_category: string;
    quantity_kg: number;
    batch_number: string;
    lot_number?: string;
    sscc?: string;                 // GS1 SSCC-18 del palé
    gtin?: string;                 // GS1 GTIN-14 del producto
    origin_date: string;           // ISO date string
    estimated_arrival: string;     // ISO date string
    actual_arrival?: string;
    status: ShipmentStatus;
    current_stage: ChainStage;
    requires_cold_chain: boolean;
    max_temp_c?: number;
    carrier?: string;
    vehicle_plate?: string;
    warehouse_name?: string;
    destination_name?: string;     // Nombre del supermercado/punto de venta destino
    destination_city?: string;     // Ciudad de destino
    pos_system?: string;           // Sistema TPV en el destino (ej: Comerzzia, Yoigo)
    route_description?: string;    // Descripción de la ruta logística
    notes?: string;
    created_at?: string;
}

export type EventType =
    | 'dispatched'
    | 'warehouse_arrival'
    | 'warehouse_departure'
    | 'in_transit'
    | 'quality_check'
    | 'delivered'
    | 'donated'             // Donación a banco de alimentos / ONG
    | 'incident';

export interface ChainEvent {
    id?: string;
    shipment_id: string;
    tenant_id: string;
    event_type: EventType;
    stage: ChainStage;
    location: string;
    timestamp: string;             // ISO datetime string
    temperature_c?: number;
    operator?: string;
    notes?: string;
    // EPCIS fields
    epcis_biz_step?: string;       // urn:epcglobal:cbv:bizstep:*
    epcis_disposition?: string;    // urn:epcglobal:cbv:disp:*
    epcis_biz_location_gln?: string;
    // Donación
    donation_recipient?: string;   // Nombre del receptor (banco alimentos, ONG)
    donation_recipient_gln?: string;
}

// ─── Known Locations (GLN Registry) ───────────────────────────────────────────

export const NEGENTROPY_GLN_REGISTRY = {
    // GS1 Spanish company prefix: 84 = España
    STORE_LLEIDA: '0841414100001',  // Tienda piloto Lleida
    WAREHOUSE_CATALONIA: '0841414100002',  // Almacén Central Catalunya
    ALMETLLET_COOP: '0841502800001',  // Cooperativa Almetllet, Lleida (demo)
    EL_PALET_LLEIDA: '0841502899001',  // El Palet - Banc d'Aliments Terres de Lleida
};

// ─── Service ──────────────────────────────────────────────────────────────────

export const supplyChainService = {

    // ── Suppliers ──────────────────────────────────────────────────────────────

    async getSuppliers(tenantId: string): Promise<Supplier[]> {
        const q = query(
            collection(db, 'suppliers'),
            where('tenant_id', '==', tenantId),
            where('active', '==', true)
        );
        const snap = await getDocs(q);
        return snap.docs.map(d => ({ id: d.id, ...d.data() } as Supplier));
    },

    async addSupplier(supplier: Omit<Supplier, 'id'>): Promise<string> {
        const ref = await addDoc(collection(db, 'suppliers'), {
            ...supplier,
            created_at: new Date().toISOString(),
        });
        return ref.id;
    },

    async updateSupplier(id: string, data: Partial<Supplier>): Promise<void> {
        await updateDoc(doc(db, 'suppliers', id), data);
    },

    async deactivateSupplier(id: string): Promise<void> {
        await updateDoc(doc(db, 'suppliers', id), { active: false });
    },

    // ── Shipments ──────────────────────────────────────────────────────────────

    async getShipments(tenantId: string): Promise<Shipment[]> {
        const q = query(
            collection(db, 'shipments'),
            where('tenant_id', '==', tenantId)
        );
        const snap = await getDocs(q);
        const shipments = snap.docs.map(d => ({ id: d.id, ...d.data() } as Shipment));
        return shipments.sort((a, b) =>
            new Date(b.created_at || '').getTime() - new Date(a.created_at || '').getTime()
        );
    },

    async getActiveShipments(tenantId: string): Promise<Shipment[]> {
        const all = await this.getShipments(tenantId);
        return all.filter(s => s.status !== 'delivered');
    },

    async addShipment(shipment: Omit<Shipment, 'id'>): Promise<string> {
        const ref = await addDoc(collection(db, 'shipments'), {
            ...shipment,
            created_at: new Date().toISOString(),
        });
        return ref.id;
    },

    async updateShipmentStage(id: string, stage: ChainStage, status: ShipmentStatus): Promise<void> {
        const updates: any = { current_stage: stage, status };
        if (status === 'delivered') updates.actual_arrival = new Date().toISOString();
        await updateDoc(doc(db, 'shipments', id), updates);
    },

    /**
     * Busca un envío por SSCC (GS1 Serial Shipping Container Code)
     * Usado para autocompletar el formulario de nuevo envío
     */
    async lookupBySSCC(sscc: string, tenantId: string): Promise<Shipment | null> {
        const clean = sscc.replace(/\D/g, '');
        const q = query(
            collection(db, 'shipments'),
            where('tenant_id', '==', tenantId),
            where('sscc', '==', clean)
        );
        const snap = await getDocs(q);
        if (snap.empty) return null;
        return { id: snap.docs[0].id, ...snap.docs[0].data() } as Shipment;
    },

    /**
     * Busca envíos por número de lote
     * Útil para trazabilidad hacia atrás y detección de duplicados
     */
    async lookupByBatch(batchNumber: string, tenantId: string): Promise<Shipment[]> {
        const q = query(
            collection(db, 'shipments'),
            where('tenant_id', '==', tenantId),
            where('batch_number', '==', batchNumber)
        );
        const snap = await getDocs(q);
        return snap.docs.map(d => ({ id: d.id, ...d.data() } as Shipment));
    },

    // ── Chain Events ───────────────────────────────────────────────────────────

    async getEvents(shipmentId: string): Promise<ChainEvent[]> {
        const q = query(
            collection(db, 'chain_events'),
            where('shipment_id', '==', shipmentId)
        );
        const snap = await getDocs(q);
        const events = snap.docs.map(d => ({ id: d.id, ...d.data() } as ChainEvent));
        return events.sort((a, b) =>
            new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
        );
    },

    async addEvent(event: Omit<ChainEvent, 'id'>): Promise<string> {
        const ref = await addDoc(collection(db, 'chain_events'), event);
        return ref.id;
    },

    // ── Demo Seed Data ─────────────────────────────────────────────────────────

    async seedDemoData(tenantId: string): Promise<void> {
        const now = new Date();
        const t = (offsetHours: number) => new Date(now.getTime() + offsetHours * 3600_000);

        // ── Dates ──
        const d_3 = t(-72);  // 3 days ago (origin Almetllet)
        const d_2 = t(-48);  // 2 days ago
        const d_1 = t(-24);  // yesterday
        const d0 = now;     // now
        const d1 = t(24);   // tomorrow
        const d2 = t(48);   // in 2 days

        // ── Generate SSCCs for this seeding session ──
        const ssccAlmetllet = gs1Utils.generateSSCC('8415028', String(Date.now()).slice(-9), 3);
        const ssccPlana = gs1Utils.generateSSCC('8414141', String(Date.now() + 1).slice(-9), 3);
        const ssccEbro = gs1Utils.generateSSCC('8414141', String(Date.now() + 2).slice(-9), 3);
        const ssccMedFresh = gs1Utils.generateSSCC('8414141', String(Date.now() + 3).slice(-9), 3);

        // ═══════════════════════════════════════════════════════════════════════
        // 1. SUPPLIERS — Reales o basados en cooperativas reales de Catalunya / España
        // ═══════════════════════════════════════════════════════════════════════
        const suppliersData: Omit<Supplier, 'id'>[] = [
            {
                // 🌟 PROVEEDOR REAL: Almetllet — Cooperativa agrícola de frutos secos, Lleida
                tenant_id: tenantId,
                name: 'Almetllet',
                location: 'Lleida, Catalunya',
                category: 'cooperative',
                certification: 'global_gap',           // Cooperativas de Lleida suelen tener Global G.A.P.
                contact_email: 'info@almetllet.cat',   // Actualizar con email real cuando disponible
                contact_phone: '+34 973 000 001',
                gs1_gln: '0841502800001',              // GLN demo — reemplazar con GLN GS1 España real
                gs1_prefix: '8415028',
                products: 'Almendra Marcona, Almendra Largueta, Avellana, Nuez',
                active: true,
            },
            {
                tenant_id: tenantId,
                name: 'Cooperativa La Plana',
                location: 'Castelló, Comunitat Valenciana',
                category: 'cooperative',
                certification: 'organic',
                contact_email: 'pedidos@laplana.coop',
                contact_phone: '+34 964 000 001',
                products: 'Naranja Navelina, Clementina, Limón, Mandarina',
                active: true,
            },
            {
                tenant_id: tenantId,
                name: 'Cárnicas del Ebro S.L.',
                location: 'Zaragoza, Aragón',
                category: 'manufacturer',
                certification: 'ifs',
                contact_email: 'comercial@carnicasebro.es',
                contact_phone: '+34 976 000 001',
                products: 'Carne de Cerdo, Pollo, Embutido Ibérico',
                active: true,
            },
            {
                tenant_id: tenantId,
                name: 'Distribuciones MedFresh S.L.',
                location: 'Barcelona, Catalunya',
                category: 'distributor',
                certification: 'brc',
                contact_email: 'pedidos@medfresh.es',
                contact_phone: '+34 933 000 001',
                products: 'Pescado Fresco, Marisco, Acuicultura',
                active: true,
            },
        ];

        const supplierIds: string[] = [];
        for (const s of suppliersData) {
            const id = await this.addSupplier(s);
            supplierIds.push(id);
        }

        // ═══════════════════════════════════════════════════════════════════════
        // 2. SHIPMENTS
        // ═══════════════════════════════════════════════════════════════════════
        const shipmentsData: Omit<Shipment, 'id'>[] = [
            {
                // ── Envío 1: Almendra Marcona Almetllet → Supermercado Negentropy Lleida ──
                tenant_id: tenantId,
                supplier_id: supplierIds[0],
                supplier_name: 'Almetllet',
                product_name: 'Almendra Marcona',
                product_category: 'Frutos Secos',
                quantity_kg: 450,
                batch_number: 'ALM-2026-02-001',
                lot_number: 'ALM-2026-02-001',
                sscc: ssccAlmetllet,
                gtin: '08415028000014',   // GTIN-14 demo para Almendra Marcona Almetllet
                origin_date: d_3.toISOString().split('T')[0],
                estimated_arrival: d1.toISOString().split('T')[0],
                status: 'in_transit',
                current_stage: 'transport',
                requires_cold_chain: false,    // Frutos secos = temperatura ambiente
                carrier: 'Transports Lleida S.L.',
                vehicle_plate: 'L-3421-GS',
                warehouse_name: 'Almacén Logístico Lleida Nord',
                destination_name: 'Supermercado Negentropy',
                destination_city: 'Lleida',
                pos_system: 'Comerzzia',
                route_description: 'Lleida (Almetllet) → Almacén Lleida Nord → Lleida Capital',
                notes: 'Almendra Marcona Extra, calibre 30/34. Saca cosecha 2025. Origen Lleida. Libre de alérgenos no declarados.',
            },
            {
                // ── Envío 2: Naranja Castelló ──
                tenant_id: tenantId,
                supplier_id: supplierIds[1],
                supplier_name: 'Cooperativa La Plana',
                product_name: 'Naranja Navelina',
                product_category: 'Cítricos',
                quantity_kg: 320,
                batch_number: `NAR-2026-02-002`,
                lot_number: 'NAR-2026-02-002',
                sscc: ssccPlana,
                gtin: '08414141000123',
                origin_date: d_1.toISOString().split('T')[0],
                estimated_arrival: d0.toISOString().split('T')[0],
                actual_arrival: d0.toISOString(),
                status: 'delivered',
                current_stage: 'store',
                requires_cold_chain: true, max_temp_c: 8,
                carrier: 'MedTrans S.L.',
                vehicle_plate: 'V-1234-PQ',
                warehouse_name: 'Almacén Valencia Nord',
                destination_name: 'Supermercado Negentropy',
                destination_city: 'Lleida',
                pos_system: 'Comerzzia',
                route_description: 'Castelló → A-7 → Lleida',
            },
            {
                // ── Envío 3: Pollo en cámara frigorífica ──
                tenant_id: tenantId,
                supplier_id: supplierIds[2],
                supplier_name: 'Cárnicas del Ebro S.L.',
                product_name: 'Pechuga de Pollo',
                product_category: 'Carne',
                quantity_kg: 180,
                batch_number: `POL-2026-02-003`,
                lot_number: 'POL-2026-02-003',
                sscc: ssccEbro,
                gtin: '08414141000456',
                origin_date: d0.toISOString().split('T')[0],
                estimated_arrival: d1.toISOString().split('T')[0],
                status: 'at_warehouse',
                current_stage: 'warehouse',
                requires_cold_chain: true, max_temp_c: 2,
                carrier: 'FrigoTrans',
                vehicle_plate: 'Z-8877-AB',
                warehouse_name: 'Cámara Frigorífica Lleida',
                destination_name: 'Supermercado Negentropy',
                destination_city: 'Lleida',
                pos_system: 'Comerzzia',
                route_description: 'Zaragoza → AP-2 → Cámara Lleida → Lleida Capital',
            },
            {
                // ── Envío 4: Pescado pendiente ──
                tenant_id: tenantId,
                supplier_id: supplierIds[3],
                supplier_name: 'Distribuciones MedFresh S.L.',
                product_name: 'Merluza del Norte',
                product_category: 'Pescado',
                quantity_kg: 95,
                batch_number: `MER-2026-02-004`,
                lot_number: 'MER-2026-02-004',
                sscc: ssccMedFresh,
                gtin: '08414141000789',
                origin_date: d0.toISOString().split('T')[0],
                estimated_arrival: d2.toISOString().split('T')[0],
                status: 'pending',
                current_stage: 'supplier',
                requires_cold_chain: true, max_temp_c: 0,
                carrier: 'Pendiente de asignación',
                destination_name: 'Supermercado Negentropy',
                destination_city: 'Lleida',
                pos_system: 'Comerzzia',
            },
        ];

        const shipmentIds: string[] = [];
        for (const s of shipmentsData) {
            const id = await this.addShipment(s);
            shipmentIds.push(id);
        }

        // ═══════════════════════════════════════════════════════════════════════
        // 3. CHAIN EVENTS — Envío 1: Almendra Marcona Almetllet (in_transit)
        //    Ruta: Almetllet Lleida → Almacén Lleida Nord → En ruta Lleida capital
        // ═══════════════════════════════════════════════════════════════════════
        const events1: Omit<ChainEvent, 'id'>[] = [
            {
                shipment_id: shipmentIds[0], tenant_id: tenantId,
                event_type: 'dispatched', stage: 'supplier',
                location: 'Cooperativa Almetllet — Lleida, Catalunya',
                timestamp: d_3.toISOString(),
                operator: 'Joan Puig (Jefe de almacén Almetllet)',
                notes: `Lote ALM-2026-02-001 · 450 kg Almendra Marcona Extra · SSCC: ${ssccAlmetllet} · Temperatura ambiente · Calibre 30/34 · Cosecha 2025.`,
                epcis_biz_step: 'urn:epcglobal:cbv:bizstep:shipping',
                epcis_disposition: 'urn:epcglobal:cbv:disp:in_transit',
                epcis_biz_location_gln: '0841502800001',
            },
            {
                shipment_id: shipmentIds[0], tenant_id: tenantId,
                event_type: 'warehouse_arrival', stage: 'warehouse',
                location: 'Almacén Logístico Lleida Nord · Pol. Ind. El Segre',
                timestamp: t(-48).toISOString(),
                operator: 'M. Ferrer (Recepción Almacén)',
                notes: 'Recepcionado correctamente. Embalaje intacto. Control visual OK.',
                epcis_biz_step: 'urn:epcglobal:cbv:bizstep:receiving',
                epcis_disposition: 'urn:epcglobal:cbv:disp:in_progress',
                epcis_biz_location_gln: '0841414100002',
            },
            {
                shipment_id: shipmentIds[0], tenant_id: tenantId,
                event_type: 'quality_check', stage: 'warehouse',
                location: 'Almacén Logístico Lleida Nord · Lab. Calidad',
                timestamp: t(-46).toISOString(),
                operator: 'Dpt. Calidad Negentropy',
                notes: 'Control organoléptico: APTO. Calibre 30/34 verificado. Humedad 6.2% (dentro del rango). Sin presencia de aflatoxinas (análisis rápido). CONFORME.',
                epcis_biz_step: 'urn:epcglobal:cbv:bizstep:inspecting',
                epcis_disposition: 'urn:epcglobal:cbv:disp:conformant',
            },
            {
                shipment_id: shipmentIds[0], tenant_id: tenantId,
                event_type: 'warehouse_departure', stage: 'warehouse',
                location: 'Almacén Logístico Lleida Nord',
                timestamp: t(-6).toISOString(),
                operator: 'Transports Lleida S.L. — Conductor: P. Olivé',
                notes: `Palé cargado en vehículo L-3421-GS. Ruta: Lleida Nord → Lleida Capital. ETA: ${d1.toLocaleDateString('es-ES')}.`,
                epcis_biz_step: 'urn:epcglobal:cbv:bizstep:loading',
                epcis_disposition: 'urn:epcglobal:cbv:disp:in_transit',
            },
            {
                shipment_id: shipmentIds[0], tenant_id: tenantId,
                event_type: 'in_transit', stage: 'transport',
                location: 'En ruta: Lleida Norte → Lleida Capital (N-240)',
                timestamp: t(-3).toISOString(),
                operator: 'Transports Lleida S.L.',
                notes: 'Última posición GPS: 41.614°N 0.622°E. Temperatura carga: ambiente. ETA estimada en 2h.',
                epcis_biz_step: 'urn:epcglobal:cbv:bizstep:transporting',
                epcis_disposition: 'urn:epcglobal:cbv:disp:in_transit',
            },
        ];

        for (const e of events1) await this.addEvent(e);

        // ═══════════════════════════════════════════════════════════════════════
        // 4. CHAIN EVENTS — Envío 2: Naranja Navelina (delivered)
        //    Incluye evento EPCIS de DONACIÓN a El Palet - Banc d'Aliments
        // ═══════════════════════════════════════════════════════════════════════
        const events2: Omit<ChainEvent, 'id'>[] = [
            {
                shipment_id: shipmentIds[1], tenant_id: tenantId,
                event_type: 'dispatched', stage: 'supplier',
                location: 'Cooperativa La Plana — Castelló',
                timestamp: d_1.toISOString(),
                operator: 'Cooperativa La Plana (Dpt. Expediciones)',
                notes: 'Lote NAR-2026-02-002 · 320 kg Naranja Navelina BIO · Certificado Ecológico CAECV. Salida 06:30h.',
                epcis_biz_step: 'urn:epcglobal:cbv:bizstep:shipping',
                epcis_disposition: 'urn:epcglobal:cbv:disp:in_transit',
            },
            {
                shipment_id: shipmentIds[1], tenant_id: tenantId,
                event_type: 'in_transit', stage: 'transport',
                location: 'En ruta A-7 dirección Lleida',
                timestamp: t(-20).toISOString(),
                operator: 'MedTrans S.L. — Conductor: A. Gómez',
                epcis_biz_step: 'urn:epcglobal:cbv:bizstep:transporting',
                epcis_disposition: 'urn:epcglobal:cbv:disp:in_transit',
            },
            {
                shipment_id: shipmentIds[1], tenant_id: tenantId,
                event_type: 'delivered', stage: 'store',
                location: 'Supermercado Negentropy — Lleida Capital · TPV Comerzzia',
                timestamp: t(-1).toISOString(),
                operator: 'Almacén Tienda (R. Jové)',
                notes: 'Recepción conforme. Mercancía en buen estado. 320 kg verificados en báscula. Entrada registrada en Comerzzia TPV como lote NAR-2026-02-002.',
                epcis_biz_step: 'urn:epcglobal:cbv:bizstep:receiving',
                epcis_disposition: 'urn:epcglobal:cbv:disp:conformant',
                epcis_biz_location_gln: '0841414100001',
            },
            {
                // 🌟 EVENTO DE DONACIÓN — El Palet Banc d'Aliments Terres de Lleida
                // Excedente de naranja próxima a caducar → donación a banco de alimentos
                shipment_id: shipmentIds[1], tenant_id: tenantId,
                event_type: 'donated', stage: 'store',
                location: 'El Palet — Banc d\'Aliments Terres de Lleida · Carrer…, Lleida',
                timestamp: t(12).toISOString(),
                operator: 'Negentropy AI (Donación Automática)',
                notes: `Donación de 45 kg de excedente de Naranja Navelina próxima a vencimiento. Destino: El Palet - Banc d\'Aliments Terres de Lleida. Negentropy AI detectó que el producto alcanzará la fecha límite de venta en <48h y activó el protocolo de donación preferente a banco de alimentos. Documento de donación: DON-2026-02-001.`,
                epcis_biz_step: 'urn:negentropy:cbv:bizstep:donating',
                epcis_disposition: 'urn:epcglobal:cbv:disp:donated',
                epcis_biz_location_gln: NEGENTROPY_GLN_REGISTRY.EL_PALET_LLEIDA,
                donation_recipient: 'El Palet — Banc d\'Aliments Terres de Lleida',
                donation_recipient_gln: NEGENTROPY_GLN_REGISTRY.EL_PALET_LLEIDA,
            },
        ];

        for (const e of events2) await this.addEvent(e);

        // ═══════════════════════════════════════════════════════════════════════
        // 5. CHAIN EVENTS — Envío 3: Pollo (at_warehouse)
        // ═══════════════════════════════════════════════════════════════════════
        const events3: Omit<ChainEvent, 'id'>[] = [
            {
                shipment_id: shipmentIds[2], tenant_id: tenantId,
                event_type: 'dispatched', stage: 'supplier',
                location: 'Cárnicas del Ebro S.L. — Zaragoza',
                timestamp: t(-10).toISOString(),
                temperature_c: 1.8, operator: 'Cárnicas del Ebro (Dpt. Frío)',
                notes: 'Carga frigorífica sellada. Temperatura inicial: 1.8°C. Verificado por veterinario oficial.',
                epcis_biz_step: 'urn:epcglobal:cbv:bizstep:shipping',
                epcis_disposition: 'urn:epcglobal:cbv:disp:in_transit',
            },
            {
                shipment_id: shipmentIds[2], tenant_id: tenantId,
                event_type: 'warehouse_arrival', stage: 'warehouse',
                location: 'Cámara Frigorífica Lleida — Pol. Ind. El Segre',
                timestamp: t(-4).toISOString(),
                temperature_c: 2.1, operator: 'M. Ferrer (Recepción)',
                notes: 'Temperatura recepción: 2.1°C (dentro de rango ≤2°C). Pendiente control calidad mañana.',
                epcis_biz_step: 'urn:epcglobal:cbv:bizstep:receiving',
                epcis_disposition: 'urn:epcglobal:cbv:disp:in_progress',
            },
        ];

        for (const e of events3) await this.addEvent(e);
    },
};
