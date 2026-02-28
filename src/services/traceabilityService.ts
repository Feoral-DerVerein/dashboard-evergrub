/**
 * Traceability Service — Trazabilidad CE 178/2002
 *
 * Implementa el Reglamento (CE) 178/2002, Art. 18:
 *  "Un paso atrás + un paso adelante" en toda la cadena alimentaria.
 *
 * También cubre:
 *  - Art. 19: procedimiento de retirada del mercado (recall)
 *  - Ley 1/2025: donación antes de retirada
 *  - EPCIS 2.0: trazabilidad digital basada en eventos
 */

import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Shipment, ChainEvent, supplyChainService } from './supplyChainService';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TraceabilityNode {
    label: string;      // Human readable location
    gln?: string;
    type: 'supplier' | 'transport' | 'warehouse' | 'store' | 'consumer' | 'donation';
    timestamp: string;
    event_type: string;
    temperature_c?: number;
    operator?: string;
    notes?: string;
    stage: string;
    shipment_id: string;
}

export interface TraceabilityResult {
    query: { gtin?: string; batchLot?: string; sscc?: string };
    found: boolean;
    product_name?: string;
    shipments: Shipment[];
    allEvents: ChainEvent[];

    // One step back: quién envió este lote
    upstream: { supplier_name: string; location: string; gln?: string }[];

    // One step forward: a dónde fue
    downstream: { location: string; event_type: string; timestamp: string }[];

    // Donation info
    hasDonation: boolean;
    donationEvent?: ChainEvent;

    // Full timeline for display
    timeline: TraceabilityNode[];

    // CE 178/2002 compliance
    compliance: {
        hasOneStepBack: boolean;
        hasOneStepForward: boolean;
        complete: boolean;
        missingData: string[];
        reportDate: string;
        regulation: string;
    };
}

export interface RecallAlert {
    gtin: string;
    batchLot: string;
    alertDate: string;
    affectedShipments: number;
    affectedKg: number;
    firstSeenAt: string;
    lastSeenAt: string;
    locations: string[];
    suppliers: string[];
    hasDonation: boolean;
    donationRecipient?: string;
    mandatoryActions: string[];
    notificationText: string;
}

export interface LotSplitResult {
    parentSSCC: string;
    childSSCCs: string[];
    kgPerChild: number;
    childShipmentIds: string[];
}

// ─── Service ──────────────────────────────────────────────────────────────────

export const traceabilityService = {

    /**
     * Trazabilidad un paso atrás + un paso adelante por GTIN + Lote
     * Reglamento (CE) 178/2002 — Art. 18
     */
    async traceByLot(gtin: string, batchLot: string, tenantId: string): Promise<TraceabilityResult> {
        const result: TraceabilityResult = {
            query: { gtin, batchLot },
            found: false,
            shipments: [],
            allEvents: [],
            upstream: [],
            downstream: [],
            hasDonation: false,
            timeline: [],
            compliance: {
                hasOneStepBack: false,
                hasOneStepForward: false,
                complete: false,
                missingData: [],
                reportDate: new Date().toISOString(),
                regulation: 'Reglamento (CE) 178/2002 — Art. 18',
            },
        };

        // ── Query all shipments matching this lot ──
        const q = query(
            collection(db, 'shipments'),
            where('tenant_id', '==', tenantId),
            where('batch_number', '==', batchLot)
        );
        const snap = await getDocs(q);
        if (snap.empty) {
            result.compliance.missingData.push('Lote no encontrado en el sistema');
            return result;
        }

        result.found = true;
        result.shipments = snap.docs.map(d => ({ id: d.id, ...d.data() } as Shipment));
        result.product_name = result.shipments[0]?.product_name;

        // ── Get all events for all matching shipments ──
        const eventArrays = await Promise.all(
            result.shipments.map(s => supplyChainService.getEvents(s.id!))
        );
        result.allEvents = eventArrays.flat().sort(
            (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
        );

        // ── One step BACK: suppliers who sent this lot ──
        result.upstream = [...new Map(
            result.shipments.map(s => [s.supplier_id, {
                supplier_name: s.supplier_name,
                location: s.route_description?.split(' → ')[0] || s.supplier_name,
                gln: undefined,
            }])
        ).values()];
        result.compliance.hasOneStepBack = result.upstream.length > 0;

        // ── One step FORWARD: where this lot was delivered ──
        result.downstream = result.allEvents
            .filter(e => ['delivered', 'warehouse_arrival', 'donated'].includes(e.event_type))
            .map(e => ({ location: e.location, event_type: e.event_type, timestamp: e.timestamp }));
        result.compliance.hasOneStepForward = result.downstream.length > 0;

        // ── Donation detection ──
        result.donationEvent = result.allEvents.find(e => e.event_type === 'donated');
        result.hasDonation = !!result.donationEvent;

        // ── Compliance ──
        const missing: string[] = [];
        if (!result.compliance.hasOneStepBack) missing.push('Proveedor origen no identificado (obligatorio Art. 18)');
        if (!result.compliance.hasOneStepForward) missing.push('Destino final no registrado (obligatorio Art. 18)');
        if (!result.shipments.some(s => s.sscc)) missing.push('SSCC del palé no registrado (recomendado GS1)');
        result.compliance.missingData = missing;
        result.compliance.complete = missing.length === 0;

        // ── Build timeline ──
        for (const event of result.allEvents) {
            const shipment = result.shipments.find(s => s.id === event.shipment_id);
            const nodeType = (): TraceabilityNode['type'] => {
                switch (event.stage) {
                    case 'supplier': return 'supplier';
                    case 'warehouse': return 'warehouse';
                    case 'transport': return 'transport';
                    case 'store': return event.event_type === 'donated' ? 'donation' : 'store';
                    default: return 'store';
                }
            };
            result.timeline.push({
                label: event.location,
                type: nodeType(),
                timestamp: event.timestamp,
                event_type: event.event_type,
                temperature_c: event.temperature_c,
                operator: event.operator,
                notes: event.notes,
                stage: event.stage,
                shipment_id: event.shipment_id,
            });
        }

        return result;
    },

    /**
     * Trazabilidad por SSCC (código de palé GS1-18)
     */
    async traceBySSCC(sscc: string, tenantId: string): Promise<TraceabilityResult> {
        const clean = sscc.replace(/\D/g, '');
        const shipment = await supplyChainService.lookupBySSCC(clean, tenantId);
        if (!shipment) {
            return {
                query: { sscc },
                found: false,
                shipments: [], allEvents: [], upstream: [], downstream: [],
                hasDonation: false, timeline: [],
                compliance: {
                    hasOneStepBack: false, hasOneStepForward: false, complete: false,
                    missingData: [`SSCC ${clean} no encontrado en el sistema`],
                    reportDate: new Date().toISOString(),
                    regulation: 'Reglamento (CE) 178/2002 — Art. 18',
                },
            };
        }
        return this.traceByLot(shipment.gtin || '', shipment.batch_number, tenantId);
    },

    /**
     * Genera alerta de retirada del mercado (RECALL)
     * Reglamento (CE) 178/2002 — Art. 19
     * Genera el texto de notificación obligatorio
     */
    async generateRecallAlert(gtin: string, batchLot: string, tenantId: string): Promise<RecallAlert> {
        const trace = await this.traceByLot(gtin, batchLot, tenantId);
        const totalKg = trace.shipments.reduce((sum, s) => sum + s.quantity_kg, 0);
        const timestamps = trace.allEvents.map(e => e.timestamp).sort();
        const locations = [...new Set(trace.downstream.map(d => d.location))];
        const suppliers = trace.upstream.map(u => u.supplier_name);

        const actions = [
            `✅ Identificar y localizar stock en: ${locations.join(', ') || 'N/A'}`,
            `✅ Bloquear inmediatamente el lote ${batchLot} en todos los puntos de venta`,
            `✅ Notificar a proveedores: ${suppliers.join(', ') || 'N/A'}`,
        ];
        if (trace.hasDonation) {
            actions.push(`✅ Notificar a receptor de donación: ${trace.donationEvent?.donation_recipient || 'N/A'}`);
        }
        actions.push('✅ Comunicar a la AESAN/AECOSAN en ≤24h (Art. 19.3)');
        actions.push('✅ Notificar al RASFF si afecta a más de un Estado Miembro');
        actions.push('✅ Emitir comunicado a consumidores si producto ya en venta');
        actions.push('✅ Conservar registro de todas las acciones (Art. 18.3)');

        const notificationText = `
ALERTA DE RETIRADA DEL MERCADO — Ref: RECALL-${batchLot}-${new Date().getFullYear()}

Producto: ${trace.product_name || gtin}
GTIN: ${gtin} · Lote: ${batchLot}
Kg afectados: ${totalKg} kg · Envíos: ${trace.shipments.length}
Proveedor(es): ${suppliers.join(', ')}
Primera entrada al sistema: ${timestamps[0] ? new Date(timestamps[0]).toLocaleString('es-ES') : 'N/A'}
Última actividad: ${timestamps.at(-1) ? new Date(timestamps.at(-1)!).toLocaleString('es-ES') : 'N/A'}

Puntos afectados: ${locations.join(' · ') || 'N/A'}

Acciones requeridas:
${actions.join('\n')}

Generado por: Negentropy AI Trazabilidad
Fecha/Hora: ${new Date().toLocaleString('es-ES')}
Base legal: Reglamento (CE) 178/2002 — Art. 18-19
        `.trim();

        return {
            gtin, batchLot,
            alertDate: new Date().toISOString(),
            affectedShipments: trace.shipments.length,
            affectedKg: totalKg,
            firstSeenAt: timestamps[0] || '',
            lastSeenAt: timestamps.at(-1) || '',
            locations,
            suppliers,
            hasDonation: trace.hasDonation,
            donationRecipient: trace.donationEvent?.donation_recipient,
            mandatoryActions: actions,
            notificationText,
        };
    },

    /**
     * Verifica si un SSCC ya existe (prevención de duplicados)
     */
    async checkSSCCDuplicate(sscc: string, tenantId: string): Promise<Shipment | null> {
        return supplyChainService.lookupBySSCC(sscc.replace(/\D/g, ''), tenantId);
    },

    /**
     * División de lote (Split): un palé → N unidades menores
     * Genera N nuevos SSCCs hijos vinculados al SSCC padre
     * EPCIS: AggregationEvent (ADD) — padre agrega hijos
     */
    async splitLot(params: {
        parentShipmentId: string;
        parentSSCC: string;
        childCount: number;
        kgPerChild: number;
        companyGS1Prefix: string;
        tenantId: string;
        operator?: string;
    }): Promise<LotSplitResult> {
        const { gs1Utils } = await import('./gs1Service');
        const parent = await supplyChainService.getShipments(params.tenantId)
            .then(s => s.find(x => x.id === params.parentShipmentId));

        if (!parent) throw new Error('Envío padre no encontrado');

        const childSSCCs: string[] = [];
        const childShipmentIds: string[] = [];

        for (let i = 0; i < params.childCount; i++) {
            const serial = (Date.now() + i).toString().slice(-9);
            const sscc = gs1Utils.generateSSCC(params.companyGS1Prefix, serial, 1); // 1 = case
            childSSCCs.push(sscc);

            // Create child shipment
            const childId = await supplyChainService.addShipment({
                ...parent,
                id: undefined,
                sscc,
                quantity_kg: params.kgPerChild,
                batch_number: parent.batch_number,
                lot_number: parent.lot_number,
                notes: `Split de palé padre SSCC: ${params.parentSSCC} — Caja ${i + 1}/${params.childCount}`,
                status: 'at_warehouse',
                current_stage: 'warehouse',
            });
            childShipmentIds.push(childId);

            // Add split event
            await supplyChainService.addEvent({
                shipment_id: childId,
                tenant_id: params.tenantId,
                event_type: 'warehouse_arrival',
                stage: 'warehouse',
                location: parent.warehouse_name || 'Almacén',
                timestamp: new Date().toISOString(),
                operator: params.operator,
                notes: `Creado por división de palé padre. SSCC padre: ${params.parentSSCC}`,
                epcis_biz_step: 'urn:epcglobal:cbv:bizstep:unpacking',
                epcis_disposition: 'urn:epcglobal:cbv:disp:in_progress',
            });
        }

        return {
            parentSSCC: params.parentSSCC,
            childSSCCs,
            kgPerChild: params.kgPerChild,
            childShipmentIds,
        };
    },
};
