/**
 * EPCIS Service — Electronic Product Code Information Services
 *
 * Architecture:
 *  1. EPCIS Repository propio (Firebase) — eventos escaneados en recepción
 *  2. GS1 Digital Link Resolver — datos públicos del fabricante por GTIN
 *  3. Simulación determinista de ruta — cuando no hay EPCIS externo disponible
 *     (la realidad de 95% de PYMES proveedoras en España 2025)
 *
 * Estándares:
 *  - EPCIS 2.0 (GS1) — ISO/IEC 19987
 *  - CBV 2.0 (Core Business Vocabulary)
 *  - GS1 Digital Link 1.3
 */

import { db } from "@/lib/firebase";
import { collection, query, where, getDocs, addDoc, serverTimestamp } from "firebase/firestore";

// ── EPCIS Event Types (CBV 2.0) ───────────────────────────────────────────────

export type EPCISEventType =
    | "ObjectEvent"         // Single-object action (commissioning, decommissioning)
    | "AggregationEvent"   // Packing/unpacking (pallet → case)
    | "TransactionEvent"   // Business transaction (PO, dispatch, receipt)
    | "TransformationEvent"; // Manufacturing (inputs → outputs)

export type CBVAction = "ADD" | "OBSERVE" | "DELETE";

export type CBVBizStep =
    | "commissioning"        // First scan — product born in system
    | "packing"              // Prepared for shipment
    | "shipping"             // Departed from origin
    | "receiving"            // Arrived at destination
    | "retail_selling"       // On shelf / point of sale
    | "storing"              // In warehouse / cold room
    | "inspecting"           // Quality check
    | "decommissioning"      // Expired / donated / wasted
    | "transferring_ownership"; // Ownership change

export type CBVDisposition =
    | "in_progress"
    | "in_transit"
    | "in_possession"
    | "available"
    | "sellable_accessible"
    | "recalled"
    | "needs_replacement"
    | "expired"
    | "destroyed"
    | "donated";

// ── Core EPCIS Event Interface ────────────────────────────────────────────────

export interface EPCISEvent {
    id: string;
    eventType: EPCISEventType;
    eventTime: string;          // ISO 8601
    eventTimeZoneOffset: string; // e.g. "+01:00"
    action: CBVAction;

    // GS1 identifiers
    epcList: string[];          // EPCs involved (sgtin, sscc, lgtin...)
    gtin?: string;
    batchLot?: string;
    serial?: string;

    // Business context (CBV)
    bizStep: CBVBizStep;
    disposition: CBVDisposition;

    // Location (GLN or free text)
    bizLocation: {
        id: string;             // GLN or internal ID
        name: string;
        type: "farm" | "factory" | "warehouse" | "dc" | "store" | "transport";
        city?: string;
        country?: string;
        lat?: number;
        lng?: number;
    };

    // Source → Destination (for shipping/receiving)
    sourceList?: { type: string; id: string; name: string }[];
    destinationList?: { type: string; id: string; name: string }[];

    // Extended data
    ilmd?: Record<string, any>;  // Instance/Lot Master Data
    userExtension?: Record<string, any>;
}

// ── GS1 Digital Link Resolver Response ───────────────────────────────────────

interface GS1ResolverProduct {
    gtin: string;
    brand?: string;
    productName?: string;
    countryOfOrigin?: string;
    manufacturer?: string;
    netContent?: string;
    imageUrl?: string;
}

// ── Traceability Route (what the UI consumes) ─────────────────────────────────

export interface TraceabilityStep {
    id: string;
    label: string;              // "Origen", "Almacén", "Distribución", "Tienda"
    sublabel?: string;          // Location name
    date: string;               // ISO date
    time?: string;
    status: "completed" | "active" | "pending";
    bizStep: CBVBizStep;
    disposition: CBVDisposition;
    location: EPCISEvent["bizLocation"];
    source: "epcis_real" | "gs1_resolver" | "simulated";
}

export interface ProductTraceabilityRoute {
    gtin: string;
    productName: string;
    batchLot?: string;
    steps: TraceabilityStep[];
    dataQuality: "real" | "partial" | "simulated";
    lastUpdated: string;
}

// ── 1. Try GS1 Digital Link Resolver (public, no auth needed) ────────────────

async function fetchGS1ResolverData(gtin: string): Promise<GS1ResolverProduct | null> {
    try {
        // GS1 Global Digital Link Resolver — public endpoint
        const url = `https://id.gs1.org/01/${gtin}?linkType=gs1:productDataSheet`;
        const resp = await fetch(url, {
            headers: { Accept: "application/json" },
            signal: AbortSignal.timeout(3000),
        });
        if (!resp.ok) return null;
        const data = await resp.json();
        return data?.productDataSheet || null;
    } catch {
        return null; // Network error or CORS — graceful fallback
    }
}

// ── 2. Try retailer/supplier EPCIS endpoint (when configured) ────────────────

async function fetchExternalEPCIS(
    gtin: string,
    endpoint: string,
    token: string
): Promise<EPCISEvent[]> {
    try {
        const url = `${endpoint}/epcis/events?gtin=${gtin}&limit=50`;
        const resp = await fetch(url, {
            headers: {
                Authorization: `Bearer ${token}`,
                Accept: "application/json",
                "GS1-EPCIS-Version": "2.0",
                "GS1-CBV-Version": "2.0",
            },
            signal: AbortSignal.timeout(5000),
        });
        if (!resp.ok) return [];
        const data = await resp.json();
        // EPCIS 2.0 response shape: { epcisBody: { eventList: [...] } }
        return data?.epcisBody?.eventList || data?.events || [];
    } catch {
        return [];
    }
}

// ── 3. Fetch own EPCIS events from Firebase ───────────────────────────────────

async function fetchOwnEPCISEvents(
    gtin: string,
    tenantId: string
): Promise<EPCISEvent[]> {
    try {
        const q = query(
            collection(db, "epcis_events"),
            where("gtin", "==", gtin),
            where("tenant_id", "==", tenantId)
        );
        const snap = await getDocs(q);
        return snap.docs.map(d => ({ id: d.id, ...d.data() } as EPCISEvent));
    } catch {
        return [];
    }
}

// ── 4. Deterministic simulation (fallback — the realistic case for SMEs) ───────

const ORIGIN_CITIES: Record<string, { city: string; country: string; lat: number; lng: number }> = {
    "verdura": { city: "Almería", country: "ES", lat: 36.84, lng: -2.47 },
    "fruta": { city: "Murcia", country: "ES", lat: 37.98, lng: -1.13 },
    "carne": { city: "Salamanca", country: "ES", lat: 40.97, lng: -5.66 },
    "lácteo": { city: "Asturias", country: "ES", lat: 43.36, lng: -5.84 },
    "pescado": { city: "Vigo", country: "ES", lat: 42.24, lng: -8.72 },
    "pan": { city: "Lleida", country: "ES", lat: 41.61, lng: 0.62 },
    "default": { city: "Barcelona", country: "ES", lat: 41.39, lng: 2.17 },
};

function getOriginCity(categoria: string, nombre: string) {
    const text = (categoria + " " + nombre).toLowerCase();
    if (text.includes("tomate") || text.includes("lechuga") || text.includes("espinaca") || text.includes("verd")) return ORIGIN_CITIES["verdura"];
    if (text.includes("manz") || text.includes("pera") || text.includes("naranj") || text.includes("frut")) return ORIGIN_CITIES["fruta"];
    if (text.includes("carne") || text.includes("pollo") || text.includes("ternera")) return ORIGIN_CITIES["carne"];
    if (text.includes("leche") || text.includes("yog") || text.includes("queso") || text.includes("láct") || text.includes("lact")) return ORIGIN_CITIES["lácteo"];
    if (text.includes("pescado") || text.includes("atun") || text.includes("merluza") || text.includes("salmon")) return ORIGIN_CITIES["pescado"];
    if (text.includes("pan") || text.includes("obrad") || text.includes("bollit")) return ORIGIN_CITIES["pan"];
    return ORIGIN_CITIES["default"];
}

function simulateEPCISRoute(
    gtin: string,
    productName: string,
    categoria: string,
    batchLot: string,
    fechaProduccion: string, // ISO
    fechaRecepcion: string,  // ISO — when it arrived at the store
): EPCISEvent[] {
    const origin = getOriginCity(categoria, productName);
    const prodDate = new Date(fechaProduccion);
    const recDate = new Date(fechaRecepcion);

    // Production → t=0
    const packDate = new Date(prodDate.getTime() + 8 * 3600 * 1000);      // +8h
    const shipDate = new Date(prodDate.getTime() + 1 * 86400 * 1000);     // +1d
    const dcDate = new Date(prodDate.getTime() + 1.5 * 86400 * 1000);   // +1.5d
    const storeDate = recDate;

    const baseEPC = `urn:epc:class:lgtin:${gtin.slice(0, 9)}:${gtin.slice(9)}:${batchLot}`;

    return [
        // Step 1 — Commissioning at origin
        {
            id: `sim-1-${gtin}`,
            eventType: "ObjectEvent",
            eventTime: prodDate.toISOString(),
            eventTimeZoneOffset: "+01:00",
            action: "ADD",
            epcList: [baseEPC],
            gtin,
            batchLot,
            bizStep: "commissioning",
            disposition: "in_progress",
            bizLocation: {
                id: `urn:epc:id:sgln:${gtin.slice(0, 9)}.0.${origin.city}`,
                name: `Origen — ${origin.city}`,
                type: categoria.toLowerCase().includes("pan") ? "factory" : "farm",
                city: origin.city,
                country: origin.country,
                lat: origin.lat,
                lng: origin.lng,
            },
            ilmd: { produccionFecha: prodDate.toISOString().slice(0, 10) },
            userExtension: { source: "simulated" },
        },
        // Step 2 — Packing
        {
            id: `sim-2-${gtin}`,
            eventType: "ObjectEvent",
            eventTime: packDate.toISOString(),
            eventTimeZoneOffset: "+01:00",
            action: "OBSERVE",
            epcList: [baseEPC],
            gtin,
            batchLot,
            bizStep: "packing",
            disposition: "in_progress",
            bizLocation: {
                id: `urn:epc:id:sgln:${gtin.slice(0, 9)}.1.pack`,
                name: `Envasado — ${origin.city}`,
                type: "factory",
                city: origin.city,
                country: origin.country,
                lat: origin.lat,
                lng: origin.lng,
            },
            userExtension: { source: "simulated" },
        },
        // Step 3 — Shipping
        {
            id: `sim-3-${gtin}`,
            eventType: "TransactionEvent",
            eventTime: shipDate.toISOString(),
            eventTimeZoneOffset: "+01:00",
            action: "ADD",
            epcList: [baseEPC],
            gtin,
            batchLot,
            bizStep: "shipping",
            disposition: "in_transit",
            bizLocation: {
                id: `urn:epc:id:sgln:${gtin.slice(0, 9)}.2.ship`,
                name: `Salida — ${origin.city}`,
                type: "transport",
                city: origin.city,
                country: origin.country,
            },
            userExtension: { source: "simulated" },
        },
        // Step 4 — DC receiving
        {
            id: `sim-4-${gtin}`,
            eventType: "TransactionEvent",
            eventTime: dcDate.toISOString(),
            eventTimeZoneOffset: "+01:00",
            action: "ADD",
            epcList: [baseEPC],
            gtin,
            batchLot,
            bizStep: "receiving",
            disposition: "in_possession",
            bizLocation: {
                id: "urn:epc:id:sgln:8412345.dc.lleida",
                name: "Centro Dist. — Lleida",
                type: "dc",
                city: "Lleida",
                country: "ES",
                lat: 41.61,
                lng: 0.62,
            },
            userExtension: { source: "simulated" },
        },
        // Step 5 — Store receiving
        {
            id: `sim-5-${gtin}`,
            eventType: "TransactionEvent",
            eventTime: storeDate.toISOString(),
            eventTimeZoneOffset: "+01:00",
            action: "ADD",
            epcList: [baseEPC],
            gtin,
            batchLot,
            bizStep: "receiving",
            disposition: "sellable_accessible",
            bizLocation: {
                id: "urn:epc:id:sgln:8412345.store.principal",
                name: "Tu Tienda",
                type: "store",
                city: "Lleida",
                country: "ES",
                lat: 41.62,
                lng: 0.63,
            },
            userExtension: { source: "simulated" },
        },
    ];
}

// ── Event → UI Step transformer ───────────────────────────────────────────────

const BIZ_STEP_LABELS: Partial<Record<CBVBizStep, string>> = {
    commissioning: "Origen",
    packing: "Envasado",
    shipping: "Envío",
    receiving: "Recepción",
    storing: "Almacén",
    retail_selling: "Venta",
    inspecting: "Control",
    decommissioning: "Baja",
    transferring_ownership: "Transferencia",
};

function eventsToRoute(events: EPCISEvent[], productName: string, gtin: string): ProductTraceabilityRoute {
    // Sort by eventTime ascending
    const sorted = [...events].sort((a, b) =>
        new Date(a.eventTime).getTime() - new Date(b.eventTime).getTime()
    );

    const now = new Date();
    const steps: TraceabilityStep[] = sorted.map((ev, idx) => {
        const evDate = new Date(ev.eventTime);
        const isLast = idx === sorted.length - 1;
        const status: TraceabilityStep["status"] =
            evDate > now ? "pending" : isLast ? "active" : "completed";

        const source = (ev.userExtension?.source as TraceabilityStep["source"]) || "epcis_real";

        return {
            id: ev.id,
            label: BIZ_STEP_LABELS[ev.bizStep] || ev.bizStep,
            sublabel: ev.bizLocation.name,
            date: evDate.toISOString().slice(0, 10),
            time: evDate.toTimeString().slice(0, 5),
            status,
            bizStep: ev.bizStep,
            disposition: ev.disposition,
            location: ev.bizLocation,
            source,
        };
    });

    // Determine data quality
    const hasReal = events.some(e => !e.userExtension?.source || e.userExtension.source === "epcis_real");
    const hasResolver = events.some(e => e.userExtension?.source === "gs1_resolver");
    const dataQuality: ProductTraceabilityRoute["dataQuality"] =
        hasReal ? "real" : hasResolver ? "partial" : "simulated";

    const batchLot = events.find(e => e.batchLot)?.batchLot;

    return {
        gtin,
        productName,
        batchLot,
        steps,
        dataQuality,
        lastUpdated: new Date().toISOString(),
    };
}

// ── Public API ────────────────────────────────────────────────────────────────

export interface EPCISConfig {
    /** External EPCIS endpoint URL (optional — configured per integration) */
    externalEndpoint?: string;
    externalToken?: string;
}

export interface ProductInput {
    gtin?: string;
    nombre: string;
    categoria: string;
    batchLot?: string;
    fechaProduccion?: string;
    fechaRecepcion?: string;  // created_at from Firestore
    expirationdate?: string;
}

/**
 * Main entry point — resolves a product's full traceability route.
 * Tries (in order): own Firebase EPCIS → external EPCIS → simulation.
 */
export async function resolveProductTraceability(
    product: ProductInput,
    tenantId: string,
    config?: EPCISConfig,
): Promise<ProductTraceabilityRoute> {
    const gtin = product.gtin || `0000000000000`;
    const batchLot = product.batchLot || `L-${new Date().getFullYear()}`;
    const fechaRecepcion = product.fechaRecepcion || new Date(Date.now() - 3 * 86400000).toISOString();
    const fechaProduccion = product.fechaProduccion || new Date(Date.now() - 5 * 86400000).toISOString();

    let events: EPCISEvent[] = [];
    let source: "own" | "external" | "simulated" = "simulated";

    // 1. Try own Firebase EPCIS events
    if (gtin !== "0000000000000") {
        events = await fetchOwnEPCISEvents(gtin, tenantId);
        if (events.length > 0) source = "own";
    }

    // 2. Try external EPCIS if configured and no own events
    if (events.length === 0 && config?.externalEndpoint && config?.externalToken) {
        events = await fetchExternalEPCIS(gtin, config.externalEndpoint, config.externalToken);
        if (events.length > 0) source = "external";
    }

    // 3. Simulate if no real events
    if (events.length === 0) {
        events = simulateEPCISRoute(
            gtin,
            product.nombre,
            product.categoria,
            batchLot,
            fechaProduccion,
            fechaRecepcion,
        );
        source = "simulated";
    }

    return eventsToRoute(events, product.nombre, gtin);
}

/**
 * Register a scan event into the own EPCIS repository (Firebase).
 * Called when the user scans a product via GS1Scanner.
 */
export async function registerScanEvent(
    product: ProductInput,
    tenantId: string,
    bizStep: CBVBizStep = "receiving",
    disposition: CBVDisposition = "in_possession",
    locationName: string = "Tu Tienda",
): Promise<void> {
    const gtin = product.gtin || "";
    const batchLot = product.batchLot || `L-${new Date().getFullYear()}`;
    const epc = `urn:epc:class:lgtin:${gtin.slice(0, 9) || "000000000"}.${gtin.slice(9) || "0000"}.${batchLot}`;

    const event: Omit<EPCISEvent, "id"> & { tenant_id: string; created_at: any } = {
        eventType: "ObjectEvent",
        eventTime: new Date().toISOString(),
        eventTimeZoneOffset: "+01:00",
        action: "ADD",
        epcList: [epc],
        gtin,
        batchLot,
        bizStep,
        disposition,
        bizLocation: {
            id: "urn:epc:id:sgln:8412345.store.principal",
            name: locationName,
            type: "store",
        },
        userExtension: { source: "epcis_real", scannedBy: tenantId },
        tenant_id: tenantId,
        created_at: serverTimestamp(),
    };

    await addDoc(collection(db, "epcis_events"), event);
}
