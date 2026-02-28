/**
 * GS1 Service — Implementación Estándar GS1 para Trazabilidad Alimentaria
 *
 * Especificaciones de referencia:
 *  - GS1 General Specifications v24.0
 *  - EPCIS 2.0 / CBV 2.0
 *  - GS1 Digital Link 1.3
 *  - AECOSAN / SENASA: Reglamento (CE) 178/2002 trazabilidad alimentaria
 *  - Ley 1/2025 Prevención Desperdicio Alimentario
 *
 * Formatos soportados:
 *  - GS1-128 (Application Identifiers en texto)
 *  - GS1 DataMatrix / QR (GS1 Digital Link)
 *  - EAN-13 / GTIN-14
 *  - SSCC-18
 *  - GLN-13
 */

// ─── Application Identifier Definitions ──────────────────────────────────────

export interface AIDefinition {
    name: string;
    description: string;
    format: 'N' | 'X';     // N = numeric only, X = alphanumeric
    length: number;          // fixed length OR max length if variable
    variable: boolean;       // variable-length field (needs FNC1 separator)
    unit?: string;
    decimalPosition?: number; // for AI 310x, 311x etc.
}

export const GS1_AI_DEFINITIONS: Record<string, AIDefinition> = {
    '00': { name: 'SSCC', description: 'Serial Shipping Container Code', format: 'N', length: 18, variable: false },
    '01': { name: 'GTIN', description: 'Global Trade Item Number', format: 'N', length: 14, variable: false },
    '02': { name: 'CONTENT', description: 'GTIN artículos contenidos', format: 'N', length: 14, variable: false },
    '10': { name: 'BATCH/LOT', description: 'Número de Lote / Batch', format: 'X', length: 20, variable: true },
    '11': { name: 'PROD DATE', description: 'Fecha de producción (AAMMDD)', format: 'N', length: 6, variable: false },
    '13': { name: 'PACK DATE', description: 'Fecha de envasado (AAMMDD)', format: 'N', length: 6, variable: false },
    '15': { name: 'BEST BEFORE', description: 'Fecha preferente consumo (AAMMDD)', format: 'N', length: 6, variable: false },
    '17': { name: 'USE BY/EXP', description: 'Fecha de caducidad (AAMMDD)', format: 'N', length: 6, variable: false },
    '20': { name: 'VARIANTE', description: 'Variante interna del producto', format: 'N', length: 2, variable: false },
    '21': { name: 'SERIAL', description: 'Número de serie', format: 'X', length: 20, variable: true },
    '30': { name: 'COUNT', description: 'Cantidad variable de artículos', format: 'N', length: 8, variable: true },
    '3100': { name: 'PESO NETO kg', description: 'Peso neto en kg (0 decimales)', format: 'N', length: 6, variable: false, unit: 'kg', decimalPosition: 0 },
    '3101': { name: 'PESO NETO kg', description: 'Peso neto en kg (1 decimal)', format: 'N', length: 6, variable: false, unit: 'kg', decimalPosition: 1 },
    '3102': { name: 'PESO NETO kg', description: 'Peso neto en kg (2 decimales)', format: 'N', length: 6, variable: false, unit: 'kg', decimalPosition: 2 },
    '3103': { name: 'PESO NETO kg', description: 'Peso neto en kg (3 decimales)', format: 'N', length: 6, variable: false, unit: 'kg', decimalPosition: 3 },
    '37': { name: 'COUNT', description: 'Cantidad de artículos en la unidad', format: 'N', length: 8, variable: true },
    '400': { name: 'ORDER No.', description: 'Número de pedido del cliente', format: 'X', length: 30, variable: true },
    '401': { name: 'GINC', description: 'Global Consignment Identification No.', format: 'X', length: 30, variable: true },
    '402': { name: 'GSIN', description: 'Global Shipment Identification No.', format: 'N', length: 17, variable: false },
    '403': { name: 'ROUTE', description: 'Código de ruta logística', format: 'X', length: 30, variable: true },
    '410': { name: 'SHIP TO', description: 'GLN destino de envío', format: 'N', length: 13, variable: false },
    '411': { name: 'BILL TO', description: 'GLN facturación', format: 'N', length: 13, variable: false },
    '412': { name: 'PURCHASE FROM', description: 'GLN del proveedor de compra', format: 'N', length: 13, variable: false },
    '413': { name: 'SHIP FOR', description: 'GLN intermediario / consolidador', format: 'N', length: 13, variable: false },
    '414': { name: 'LOC No.', description: 'GLN de ubicación física', format: 'N', length: 13, variable: false },
    '415': { name: 'PAY TO', description: 'GLN parte emisora de factura', format: 'N', length: 13, variable: false },
    '420': { name: 'SHIP TO POST', description: 'Código postal destino (sin país)', format: 'X', length: 20, variable: true },
    '421': { name: 'SHIP TO POST', description: 'Código postal destino (con ISO país)', format: 'X', length: 12, variable: true },
    '7003': { name: 'EXPIRY TIME', description: 'Fecha y hora de caducidad (AAMMDDHHMI)', format: 'N', length: 10, variable: false },
    '7007': { name: 'HARVEST DATE', description: 'Fecha de cosecha / captura (AAMMDD)', format: 'N', length: 12, variable: true },
    '8005': { name: 'PRICE/UNIT', description: 'Precio por unidad de medida', format: 'N', length: 6, variable: false },
    '8008': { name: 'PROD TIME', description: 'Fecha y hora de producción', format: 'N', length: 10, variable: true },
};

// ─── Parsed Output Types ──────────────────────────────────────────────────────

export interface ParsedAI {
    ai: string;
    definition: AIDefinition;
    rawValue: string;
    displayValue: string;
}

export interface GS1ScanResult {
    // Core identification
    gtin?: string;          // AI 01 — GTIN-14
    sscc?: string;          // AI 00 — SSCC-18
    gtinFormatted?: string; // EAN-13 derived (last 13 digits, check digit included)

    // Lot / batch traceability
    batchLot?: string;      // AI 10
    serialNumber?: string;  // AI 21

    // Dates
    expirationDate?: Date;  // AI 17
    bestBeforeDate?: Date;  // AI 15
    productionDate?: Date;  // AI 11
    packagingDate?: Date;   // AI 13
    harvestDate?: Date;     // AI 7007

    // Quantities / weights
    netWeightKg?: number;   // AI 310x
    quantity?: number;      // AI 30 or 37

    // Locations (GLN)
    shipToGln?: string;     // AI 410
    physicalLocationGln?: string; // AI 414
    purchasedFromGln?: string;    // AI 412

    // Logistics
    purchaseOrderNumber?: string; // AI 400
    ginc?: string;                // AI 401 — Global Consignment ID
    gsin?: string;                // AI 402 — Global Shipment ID
    routeCode?: string;           // AI 403

    // Parsed AIs (all detected)
    parsedAIs: ParsedAI[];
    rawInput: string;
    format: 'GS1-128' | 'GS1_DIGITAL_LINK' | 'EAN-13' | 'SSCC-18' | 'UNKNOWN';

    // Validation
    isValid: boolean;
    checkDigitValid?: boolean;
    errors: string[];
    warnings: string[];
}

export interface EPCISEvent {
    type: 'ObjectEvent' | 'AggregationEvent' | 'TransactionEvent' | 'TransformationEvent';
    eventTime: string;           // ISO 8601
    eventTimeZoneOffset: string; // e.g. "+01:00"
    action: 'ADD' | 'OBSERVE' | 'DELETE';
    bizStep: string;             // GS1 CBV Business Step URN
    disposition: string;         // GS1 CBV Disposition URN
    epcList: string[];           // EPC URNs
    bizLocation?: { id: string };
    readPoint?: { id: string };
    bizTransactionList?: { type: string; bizTransaction: string }[];
    sourceList?: { type: string; source: string }[];
    destinationList?: { type: string; destination: string }[];
    ilmd?: Record<string, any>; // Instance/Lot Master Data
    // Negentropy extensions
    negentropy_shipment_id?: string;
    negentropy_tenant_id?: string;
    negentropy_operator?: string;
    negentropy_temperature_c?: number;
}

// ─── GS1 CBV Constants ────────────────────────────────────────────────────────

export const GS1_CBV = {
    BIZ_STEPS: {
        SHIPPING: 'urn:epcglobal:cbv:bizstep:shipping',
        RECEIVING: 'urn:epcglobal:cbv:bizstep:receiving',
        STORING: 'urn:epcglobal:cbv:bizstep:storing',
        LOADING: 'urn:epcglobal:cbv:bizstep:loading',
        UNLOADING: 'urn:epcglobal:cbv:bizstep:unloading',
        TRANSPORTING: 'urn:epcglobal:cbv:bizstep:transporting',
        DEPARTING: 'urn:epcglobal:cbv:bizstep:departing',
        ARRIVING: 'urn:epcglobal:cbv:bizstep:arriving',
        INSPECTING: 'urn:epcglobal:cbv:bizstep:inspecting',
        ACCEPTING: 'urn:epcglobal:cbv:bizstep:accepting',
        PICKING: 'urn:epcglobal:cbv:bizstep:picking',
        HOLDING: 'urn:epcglobal:cbv:bizstep:holding',
        RETAIL_SELLING: 'urn:epcglobal:cbv:bizstep:retail_selling',
        DESTROYING: 'urn:epcglobal:cbv:bizstep:destroying',
        COMMISSIONING: 'urn:epcglobal:cbv:bizstep:commissioning',
        DECOMMISSIONING: 'urn:epcglobal:cbv:bizstep:decommissioning',
    },
    DISPOSITIONS: {
        IN_TRANSIT: 'urn:epcglobal:cbv:disp:in_transit',
        IN_PROGRESS: 'urn:epcglobal:cbv:disp:in_progress',
        CONFORMANT: 'urn:epcglobal:cbv:disp:conformant',
        NON_CONFORMANT: 'urn:epcglobal:cbv:disp:non_conformant',
        AVAILABLE: 'urn:epcglobal:cbv:disp:available',
        UNAVAILABLE: 'urn:epcglobal:cbv:disp:unavailable',
        SOLD: 'urn:epcglobal:cbv:disp:sold',
        RECALLED: 'urn:epcglobal:cbv:disp:recalled',
        EXPIRED: 'urn:epcglobal:cbv:disp:expired',
        DESTROYED: 'urn:epcglobal:cbv:disp:destroyed',
        DONATED: 'urn:epcglobal:cbv:disp:donated', // relevant for Negentropy
    },
    BIZ_TRANSACTION_TYPES: {
        PURCHASE_ORDER: 'urn:epcglobal:cbv:btt:po',
        DESADV: 'urn:epcglobal:cbv:btt:desadv',
        RECADV: 'urn:epcglobal:cbv:btt:recadv',
        INVOIC: 'urn:epcglobal:cbv:btt:inv',
    },
    SOURCE_DESTINATION_TYPES: {
        OWNING_PARTY: 'urn:epcglobal:cbv:sdt:owning_party',
        LOCATION: 'urn:epcglobal:cbv:sdt:location',
        POSSESSING_PARTY: 'urn:epcglobal:cbv:sdt:possessing_party',
    },
};

// ─── Core GS1 Algorithms ──────────────────────────────────────────────────────

export const gs1Utils = {

    /**
     * Calcula el dígito de control GS1 (Módulo-10 / Luhn GS1)
     * Válido para: GTIN-8/12/13/14, SSCC-18, GLN-13, GSIN-17
     */
    calculateCheckDigit(digits: string): number {
        const d = digits.split('').map(Number);
        let sum = 0;
        const len = d.length;
        for (let i = 0; i < len; i++) {
            const multiplier = (len - i) % 2 === 0 ? 1 : 3;
            sum += d[i] * multiplier;
        }
        return (10 - (sum % 10)) % 10;
    },

    /**
     * Valida el dígito de control de un código GS1
     */
    validateCheckDigit(code: string): boolean {
        if (!code || code.length < 2) return false;
        const digits = code.slice(0, -1);
        const checkDigit = parseInt(code.slice(-1), 10);
        return gs1Utils.calculateCheckDigit(digits) === checkDigit;
    },

    /**
     * Normaliza un GTIN a GTIN-14 (padding con ceros a la izquierda)
     */
    normalizeGTIN(gtin: string): string {
        const clean = gtin.replace(/\D/g, '');
        if (clean.length > 14) throw new Error('GTIN demasiado largo');
        return clean.padStart(14, '0');
    },

    /**
     * Convierte GTIN-14 a EAN-13 (descarta el indicador si es 0)
     */
    gtinToEAN13(gtin14: string): string | null {
        if (gtin14.length !== 14) return null;
        if (gtin14[0] !== '0') return null; // No es una unidad de consumo EAN-13
        return gtin14.slice(1);
    },

    /**
     * Parsea una fecha GS1 en formato AAMMDD → Date
     * Regla GS1: si DD = 00, usar último día del mes
     */
    parseGS1Date(yymmdd: string): Date | undefined {
        if (!yymmdd || yymmdd.length !== 6) return undefined;
        const yy = parseInt(yymmdd.slice(0, 2), 10);
        const mm = parseInt(yymmdd.slice(2, 4), 10);
        const dd = parseInt(yymmdd.slice(4, 6), 10);
        if (mm < 1 || mm > 12) return undefined;
        const year = yy >= 0 && yy <= 49 ? 2000 + yy : 1900 + yy;
        const day = dd === 0 ? new Date(year, mm, 0).getDate() : dd;
        return new Date(year, mm - 1, day);
    },

    /**
     * Genera un SSCC-18 válido
     * @param companyGS1Prefix — Prefix GS1 de la empresa (asignado por GS1 España)
     * @param serialRef — Referencia serial del palé (máx. 9 dígitos)
     * @param extensionDigit — 0-9, indica nivel de empaque
     */
    generateSSCC(companyGS1Prefix: string, serialRef: string, extensionDigit = 0): string {
        const prefix = companyGS1Prefix.replace(/\D/g, '');
        const serial = serialRef.replace(/\D/g, '');
        const combined = (extensionDigit.toString() + prefix + serial).padEnd(17, '0').slice(0, 17);
        const checkDigit = gs1Utils.calculateCheckDigit(combined);
        return combined + checkDigit;
    },

    /**
     * Formatea un SSCC para visualización: agrupa en bloques
     */
    formatSSCC(sscc: string): string {
        const s = sscc.replace(/\D/g, '');
        if (s.length !== 18) return sscc;
        return `${s.slice(0, 1)} ${s.slice(1, 8)} ${s.slice(8, 17)} ${s.slice(17)}`;
    },

    /**
     * Convierte GTIN + Lote a EPC URN (para EPCIS)
     * Formato: urn:epc:class:lgtin:{companyPrefix}.{itemRef}.{lot}
     */
    toEPCClassURN(gtin: string, batchLot: string): string {
        const g = gs1Utils.normalizeGTIN(gtin);
        return `urn:epc:class:lgtin:${g}.${batchLot}`;
    },

    /**
     * Convierte SSCC a EPC Instance URN (para EPCIS)
     * Formato: urn:epc:id:sscc:{companyPrefix}.{serialRef}
     */
    ssccToEPCURN(sscc: string): string {
        return `urn:epc:id:sscc:${sscc.slice(1, 8)}.${sscc.slice(8, 17)}`;
    },

    /**
     * Convierte GLN a SGLN URN (para EPCIS)
     */
    glnToSGLN(gln: string, extension = '0'): string {
        const g = gln.replace(/\D/g, '');
        return `urn:epc:id:sgln:${g.slice(0, 7)}.${g.slice(7, 12)}.${extension}`;
    },
};

// ─── GS1-128 Parser ───────────────────────────────────────────────────────────

export const gs1Parser = {

    /**
     * Parsea una cadena GS1-128 en formato legible por humanos
     * Ejemplos de entrada aceptados:
     *   "(01)06141411234567(10)LOT2026A(17)260229"
     *   "010614141123456710LOT2026A1726022937045"  — raw scanner
     *   https://id.gs1.org/01/06141411234567/10/LOT2026A?17=260229  — GS1 Digital Link
     */
    parse(input: string): GS1ScanResult {
        const result: GS1ScanResult = {
            parsedAIs: [],
            rawInput: input,
            format: 'UNKNOWN',
            isValid: false,
            errors: [],
            warnings: [],
        };

        if (!input || input.trim() === '') {
            result.errors.push('Entrada vacía');
            return result;
        }

        const trimmed = input.trim();

        // Detect format
        if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
            return gs1Parser._parseDigitalLink(trimmed, result);
        }

        if (/^\d{13}$/.test(trimmed)) {
            return gs1Parser._parseEAN13(trimmed, result);
        }

        if (/^\d{18}$/.test(trimmed) && !trimmed.startsWith('(')) {
            return gs1Parser._parseSSCC18(trimmed, result);
        }

        if (trimmed.includes('(') || trimmed.includes(')')) {
            return gs1Parser._parseHumanReadable(trimmed, result);
        }

        // Raw scanner output — numeric only, no parentheses
        return gs1Parser._parseRaw(trimmed, result);
    },

    _parseEAN13(input: string, result: GS1ScanResult): GS1ScanResult {
        result.format = 'EAN-13';
        const gtin14 = gs1Utils.normalizeGTIN(input);
        result.checkDigitValid = gs1Utils.validateCheckDigit(gtin14);
        if (!result.checkDigitValid) result.errors.push('Dígito de control EAN-13 incorrecto');
        result.gtin = gtin14;
        result.gtinFormatted = input;
        result.parsedAIs.push({
            ai: '01', definition: GS1_AI_DEFINITIONS['01'],
            rawValue: gtin14, displayValue: `GTIN-14: ${gtin14} (EAN-13: ${input})`,
        });
        result.isValid = result.errors.length === 0;
        return result;
    },

    _parseSSCC18(input: string, result: GS1ScanResult): GS1ScanResult {
        result.format = 'SSCC-18';
        result.checkDigitValid = gs1Utils.validateCheckDigit(input);
        if (!result.checkDigitValid) result.errors.push('Dígito de control SSCC incorrecto');
        result.sscc = input;
        result.parsedAIs.push({
            ai: '00', definition: GS1_AI_DEFINITIONS['00'],
            rawValue: input, displayValue: gs1Utils.formatSSCC(input),
        });
        result.isValid = result.errors.length === 0;
        return result;
    },

    _parseHumanReadable(input: string, result: GS1ScanResult): GS1ScanResult {
        result.format = 'GS1-128';
        // Match all (AI)VALUE patterns
        const regex = /\((\d{2,4})\)([^(]*)/g;
        let match;
        while ((match = regex.exec(input)) !== null) {
            const ai = match[1];
            const value = match[2].trim();
            gs1Parser._processAI(ai, value, result);
        }
        result.isValid = result.errors.length === 0;
        return result;
    },

    _parseRaw(input: string, result: GS1ScanResult): GS1ScanResult {
        result.format = 'GS1-128';
        let pos = 0;
        const str = input;

        // Sort AI definitions by length desc to match longer AIs first (e.g. '3102' before '31')
        const aiKeys = Object.keys(GS1_AI_DEFINITIONS).sort((a, b) => b.length - a.length);

        while (pos < str.length) {
            let found = false;
            for (const ai of aiKeys) {
                if (str.startsWith(ai, pos)) {
                    const def = GS1_AI_DEFINITIONS[ai];
                    pos += ai.length;
                    let value: string;
                    if (def.variable) {
                        // Variable: read until FNC1 or end (FNC1 represented as group separator 0x1D or none in keyboard output)
                        const fnc1Pos = str.indexOf('\x1D', pos);
                        const endPos = fnc1Pos !== -1 ? fnc1Pos : str.length;
                        value = str.slice(pos, Math.min(endPos, pos + def.length));
                        pos = Math.min(endPos + 1, str.length);
                    } else {
                        value = str.slice(pos, pos + def.length);
                        pos += def.length;
                    }
                    if (value) {
                        gs1Parser._processAI(ai, value, result);
                        found = true;
                        break;
                    }
                }
            }
            if (!found) {
                result.warnings.push(`Carácter no reconocido en posición ${pos}: "${str[pos]}"`);
                pos++;
            }
        }

        result.isValid = result.errors.length === 0;
        return result;
    },

    _parseDigitalLink(url: string, result: GS1ScanResult): GS1ScanResult {
        result.format = 'GS1_DIGITAL_LINK';
        try {
            const u = new URL(url);
            const pathParts = u.pathname.split('/').filter(Boolean);
            // Path: /01/{gtin}/10/{lot}/17/{exp}
            for (let i = 0; i < pathParts.length - 1; i += 2) {
                const ai = pathParts[i];
                const value = pathParts[i + 1];
                if (GS1_AI_DEFINITIONS[ai]) {
                    gs1Parser._processAI(ai, value, result);
                }
            }
            // Query params: ?17=260229&10=LOT001
            u.searchParams.forEach((value, ai) => {
                if (GS1_AI_DEFINITIONS[ai]) gs1Parser._processAI(ai, value, result);
            });
        } catch (e) {
            result.errors.push('URL GS1 Digital Link inválida');
        }
        result.isValid = result.errors.length === 0;
        return result;
    },

    _processAI(ai: string, value: string, result: GS1ScanResult): void {
        const def = GS1_AI_DEFINITIONS[ai];
        if (!def) {
            result.warnings.push(`AI desconocido: (${ai})`);
            return;
        }

        let displayValue = value;

        // Specific AI processing
        switch (true) {
            case ai === '00': {
                result.sscc = value;
                const valid = gs1Utils.validateCheckDigit(value);
                if (!valid) result.errors.push(`SSCC dígito control incorrecto: ${value}`);
                displayValue = gs1Utils.formatSSCC(value);
                break;
            }
            case ai === '01': {
                const gtin = gs1Utils.normalizeGTIN(value);
                result.gtin = gtin;
                const valid = gs1Utils.validateCheckDigit(gtin);
                result.checkDigitValid = valid;
                if (!valid) result.errors.push(`GTIN dígito control incorrecto: ${gtin}`);
                const ean13 = gs1Utils.gtinToEAN13(gtin);
                result.gtinFormatted = ean13 || gtin;
                displayValue = ean13 ? `${gtin} (EAN-13: ${ean13})` : gtin;
                break;
            }
            case ai === '10':
                result.batchLot = value;
                break;
            case ai === '17': {
                const d = gs1Utils.parseGS1Date(value);
                if (d) { result.expirationDate = d; displayValue = d.toLocaleDateString('es-ES'); }
                break;
            }
            case ai === '15': {
                const d = gs1Utils.parseGS1Date(value);
                if (d) { result.bestBeforeDate = d; displayValue = d.toLocaleDateString('es-ES'); }
                break;
            }
            case ai === '11': {
                const d = gs1Utils.parseGS1Date(value);
                if (d) { result.productionDate = d; displayValue = d.toLocaleDateString('es-ES'); }
                break;
            }
            case ai === '13': {
                const d = gs1Utils.parseGS1Date(value);
                if (d) { result.packagingDate = d; displayValue = d.toLocaleDateString('es-ES'); }
                break;
            }
            case ai === '7007': {
                const d = gs1Utils.parseGS1Date(value.slice(0, 6));
                if (d) { result.harvestDate = d; displayValue = d.toLocaleDateString('es-ES'); }
                break;
            }
            case ai === '21':
                result.serialNumber = value;
                break;
            case ai === '30' || ai === '37':
                result.quantity = parseInt(value, 10);
                break;
            case ai.startsWith('310') && ai.length === 4: {
                const decimals = parseInt(ai[3], 10);
                result.netWeightKg = parseInt(value, 10) / Math.pow(10, decimals);
                displayValue = `${result.netWeightKg.toFixed(decimals)} kg`;
                break;
            }
            case ai === '410':
                result.shipToGln = value;
                break;
            case ai === '412':
                result.purchasedFromGln = value;
                break;
            case ai === '414':
                result.physicalLocationGln = value;
                break;
            case ai === '400':
                result.purchaseOrderNumber = value;
                break;
            case ai === '401':
                result.ginc = value;
                break;
            case ai === '402':
                result.gsin = value;
                break;
            case ai === '403':
                result.routeCode = value;
                break;
        }

        result.parsedAIs.push({ ai, definition: def, rawValue: value, displayValue });
    },
};

// ─── EPCIS Event Builder ──────────────────────────────────────────────────────

export const epcisBuilder = {

    /**
     * Genera un evento EPCIS de Expedición (Proveedor → Transporte)
     */
    buildShippingEvent(params: {
        sscc?: string; gtin?: string; batchLot?: string;
        fromGln: string; toGln: string;
        purchaseOrder?: string; tenantId: string; operator?: string;
        temperatureCelsius?: number;
    }): EPCISEvent {
        const epcList: string[] = [];
        if (params.sscc) epcList.push(gs1Utils.ssccToEPCURN(params.sscc));
        if (params.gtin && params.batchLot) epcList.push(gs1Utils.toEPCClassURN(params.gtin, params.batchLot));

        const event: EPCISEvent = {
            type: 'ObjectEvent',
            eventTime: new Date().toISOString(),
            eventTimeZoneOffset: '+01:00',
            action: 'OBSERVE',
            bizStep: GS1_CBV.BIZ_STEPS.SHIPPING,
            disposition: GS1_CBV.DISPOSITIONS.IN_TRANSIT,
            epcList,
            bizLocation: { id: gs1Utils.glnToSGLN(params.fromGln) },
            readPoint: { id: gs1Utils.glnToSGLN(params.fromGln) },
            destinationList: [{ type: GS1_CBV.SOURCE_DESTINATION_TYPES.LOCATION, destination: gs1Utils.glnToSGLN(params.toGln) }],
            negentropy_tenant_id: params.tenantId,
            negentropy_operator: params.operator,
            negentropy_temperature_c: params.temperatureCelsius,
        };

        if (params.purchaseOrder) {
            event.bizTransactionList = [{
                type: GS1_CBV.BIZ_TRANSACTION_TYPES.PURCHASE_ORDER,
                bizTransaction: params.purchaseOrder,
            }];
        }

        return event;
    },

    /**
     * Genera un evento EPCIS de Recepción (Transporte → Almacén o Tienda)
     */
    buildReceivingEvent(params: {
        sscc?: string; gtin?: string; batchLot?: string;
        atGln: string; fromGln?: string;
        purchaseOrder?: string; tenantId: string; operator?: string;
        temperatureCelsius?: number; disposition?: string;
    }): EPCISEvent {
        const epcList: string[] = [];
        if (params.sscc) epcList.push(gs1Utils.ssccToEPCURN(params.sscc));
        if (params.gtin && params.batchLot) epcList.push(gs1Utils.toEPCClassURN(params.gtin, params.batchLot));

        return {
            type: 'ObjectEvent',
            eventTime: new Date().toISOString(),
            eventTimeZoneOffset: '+01:00',
            action: 'OBSERVE',
            bizStep: GS1_CBV.BIZ_STEPS.RECEIVING,
            disposition: params.disposition || GS1_CBV.DISPOSITIONS.IN_PROGRESS,
            epcList,
            bizLocation: { id: gs1Utils.glnToSGLN(params.atGln) },
            readPoint: { id: gs1Utils.glnToSGLN(params.atGln) },
            sourceList: params.fromGln ? [{
                type: GS1_CBV.SOURCE_DESTINATION_TYPES.LOCATION,
                source: gs1Utils.glnToSGLN(params.fromGln),
            }] : undefined,
            negentropy_tenant_id: params.tenantId,
            negentropy_operator: params.operator,
            negentropy_temperature_c: params.temperatureCelsius,
        };
    },

    /**
     * Genera un evento EPCIS de Donación a Banco de Alimentos / ONG
     *
     * bizStep: urn:negentropy:cbv:bizstep:donating  (extensión custom Negentropy)
     * disposition: urn:epcglobal:cbv:disp:donated    (GS1 CBV 2.0 estándar)
     *
     * Referencia legal: Ley 1/2025 de prevención de desperdicio alimentario (España)
     *  — Art. 5: Donación preferente a entidades sin ánimo de lucro
     */
    buildDonationEvent(params: {
        sscc?: string; gtin?: string; batchLot?: string;
        fromGln: string;                    // GLN de la tienda donante
        recipientGln: string;               // GLN del banco de alimentos / ONG
        recipientName: string;              // Nombre legible del receptor
        quantityKg?: number;
        tenantId: string;
        operator?: string;
        donationDocumentId?: string;        // Número de albarán de donación
        notes?: string;
    }): EPCISEvent {
        const epcList: string[] = [];
        if (params.sscc) epcList.push(gs1Utils.ssccToEPCURN(params.sscc));
        if (params.gtin && params.batchLot) epcList.push(gs1Utils.toEPCClassURN(params.gtin, params.batchLot));

        const event: EPCISEvent = {
            type: 'ObjectEvent',
            eventTime: new Date().toISOString(),
            eventTimeZoneOffset: '+01:00',
            action: 'OBSERVE',
            bizStep: 'urn:negentropy:cbv:bizstep:donating',
            disposition: GS1_CBV.DISPOSITIONS.DONATED,
            epcList,
            bizLocation: { id: gs1Utils.glnToSGLN(params.fromGln) },
            readPoint: { id: gs1Utils.glnToSGLN(params.fromGln) },
            destinationList: [{
                type: GS1_CBV.SOURCE_DESTINATION_TYPES.LOCATION,
                destination: gs1Utils.glnToSGLN(params.recipientGln),
            }],
            ilmd: {
                'negentropy:donationRecipient': params.recipientName,
                'negentropy:donationRecipientGLN': params.recipientGln,
                'negentropy:quantityKg': params.quantityKg,
                'negentropy:donationDocumentId': params.donationDocumentId,
                'negentropy:notes': params.notes,
                'negentropy:legalRef': 'Ley 1/2025 · Art. 5 — Donación preferente a entidades sin ánimo de lucro',
            },
            negentropy_tenant_id: params.tenantId,
            negentropy_operator: params.operator,
        };

        if (params.donationDocumentId) {
            event.bizTransactionList = [{
                type: 'urn:negentropy:cbv:btt:donation_doc',
                bizTransaction: params.donationDocumentId,
            }];
        }

        return event;
    },

    /**
     * Serializa un evento EPCIS a JSON-LD (formato estándar GS1 EPCIS 2.0)
     * Incluye contexto Negentropy para extensiones custom
     */
    toJSONLD(event: EPCISEvent): string {
        const doc = {
            '@context': [
                'https://ref.gs1.org/standards/epcis/epcis-context.jsonld',
                { 'negentropy': 'https://negentropy.ai/ns/epcis#' },
            ],
            type: 'EPCISDocument',
            schemaVersion: '2.0',
            creationDate: new Date().toISOString(),
            epcisBody: {
                eventList: [{ ...event, '@type': event.type }],
            },
        };
        return JSON.stringify(doc, null, 2);
    },
};

// ─── Negentropy Known Locations (GLN Registry) ────────────────────────────────

export const NEGENTROPY_LOCATIONS = {
    EL_PALET_LLEIDA: {
        name: "El Palet — Banc d'Aliments Terres de Lleida",
        gln: '0841502899001',
        get sgln() { return gs1Utils.glnToSGLN(this.gln); },
        address: 'Lleida, Catalunya',
        type: 'food_bank' as const,
    },
    STORE_NEGENTROPY_LLEIDA: {
        name: 'Supermercado Negentropy — Lleida Capital',
        gln: '0841414100001',
        get sgln() { return gs1Utils.glnToSGLN(this.gln); },
        pos_system: 'Comerzzia',
        type: 'retail_store' as const,
    },
    WAREHOUSE_LLEIDA_NORD: {
        name: 'Almacén Logístico Lleida Nord',
        gln: '0841414100002',
        get sgln() { return gs1Utils.glnToSGLN(this.gln); },
        address: 'Pol. Ind. El Segre, Lleida',
        type: 'warehouse' as const,
    },
    ALMETLLET_COOP: {
        name: 'Cooperativa Almetllet',
        gln: '0841502800001',
        get sgln() { return gs1Utils.glnToSGLN(this.gln); },
        address: 'Lleida, Catalunya',
        type: 'supplier' as const,
    },
};


// ─── GS1 España Helpers ───────────────────────────────────────────────────────

/**
 * Base de datos de prefijos GS1 por país
 * Fuente: GS1 General Specifications Section 1.4
 */
export const GS1_COUNTRY_PREFIXES: Record<string, string> = {
    '84': 'España', '30-37': 'Francia', '40-44': 'Alemania',
    '80-83': 'Italia', '50': 'Reino Unido', '84-849': 'España',
    '978-979': 'ISBN/ISSN', '020-029': 'Uso restringido (tienda)',
    '200-299': 'Uso restringido (empresa)', '02': 'Uso restringido (contenido)',
};

/**
 * Devuelve el país del GTIN basado en el prefijo GS1
 */
export function getGTINCountry(gtin14: string): string {
    const prefix2 = gtin14.slice(1, 3); // skip indicator digit
    const prefix3 = gtin14.slice(1, 4);
    if (prefix2 === '84') return '🇪🇸 España (GS1 Spain)';
    if (prefix2 >= '30' && prefix2 <= '37') return '🇫🇷 Francia';
    if (prefix2 >= '40' && prefix2 <= '44') return '🇩🇪 Alemania';
    if (prefix2 >= '80' && prefix2 <= '83') return '🇮🇹 Italia';
    if (prefix2 === '50') return '🇬🇧 Reino Unido';
    if (prefix3 >= '200' && prefix3 <= '299') return '⚠ Numeración interna empresa';
    return `Prefijo: ${prefix2}`;
}

// ─── Negentropy GS1 Integration Helpers ──────────────────────────────────────

/**
 * Convierte un resultado de scan GS1 a un objeto de evento para Firestore
 */
export function scanResultToChainEvent(
    scan: GS1ScanResult,
    shipmentId: string,
    tenantId: string,
    stage: 'supplier' | 'warehouse' | 'transport' | 'store',
    eventType: string,
    location: string,
    operator?: string,
    temperature?: number,
): object {
    return {
        shipment_id: shipmentId,
        tenant_id: tenantId,
        event_type: eventType,
        stage,
        location,
        timestamp: new Date().toISOString(),
        temperature_c: temperature,
        operator,
        notes: `GS1 Scan — SSCC: ${scan.sscc || 'N/A'} · Lote: ${scan.batchLot || 'N/A'} · GTIN: ${scan.gtin || 'N/A'}`,
        gs1_data: {
            sscc: scan.sscc,
            gtin: scan.gtin,
            gtin_ean13: scan.gtinFormatted,
            batch_lot: scan.batchLot,
            expiration_date: scan.expirationDate?.toISOString(),
            best_before_date: scan.bestBeforeDate?.toISOString(),
            production_date: scan.productionDate?.toISOString(),
            harvest_date: scan.harvestDate?.toISOString(),
            net_weight_kg: scan.netWeightKg,
            quantity: scan.quantity,
            ship_to_gln: scan.shipToGln,
            purchased_from_gln: scan.purchasedFromGln,
            serial_number: scan.serialNumber,
            purchase_order: scan.purchaseOrderNumber,
            raw_input: scan.rawInput,
            format: scan.format,
            is_valid: scan.isValid,
        },
    };
}

/**
 * Genera un string GS1-128 de ejemplo para demostración
 */
export function generateDemoGS1String(options?: {
    gtin?: string; lot?: string; expiry?: string; weightKg?: number; sscc?: string;
}): string {
    const gtin = options?.gtin || '08414141000012';
    const lot = options?.lot || `LOT${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}A`;
    const expiry = options?.expiry || `27${String(new Date().getMonth() + 4).padStart(2, '0')}00`;
    const weight = options?.weightKg || 45.5;
    const weightStr = String(Math.round(weight * 100)).padStart(6, '0');
    const sscc = options?.sscc || gs1Utils.generateSSCC('8414141', String(Date.now()).slice(-7));

    return `(00)${sscc}(01)${gtin}(10)${lot}(17)${expiry}(3102)${weightStr}(410)0841414100001`;
}
