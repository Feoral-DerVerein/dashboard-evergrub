import React from 'react';
import { Document, Page, Text, View, StyleSheet, Line, Svg } from '@react-pdf/renderer';

// ─── Typography & Color System ────────────────────────────────────────────────
const GREEN = '#10a37f';
const DARK = '#1a202c';
const MID = '#4a5568';
const LIGHT_GRAY = '#718096';
const BG_LIGHT = '#f7fdf9';
const BG_GREEN = '#e6f6f2';
const WHITE = '#ffffff';

const styles = StyleSheet.create({
    page: {
        padding: 0,
        backgroundColor: WHITE,
        fontFamily: 'Helvetica',
    },

    // ─── Header Band ───────────────────────────────────────────────────────────
    headerBand: {
        backgroundColor: DARK,
        paddingHorizontal: 40,
        paddingVertical: 24,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    headerLeft: {},
    brandName: {
        fontSize: 22,
        fontWeight: 'bold',
        color: WHITE,
        letterSpacing: 0.5,
    },
    brandSub: {
        fontSize: 9,
        color: GREEN,
        marginTop: 3,
        letterSpacing: 1,
        textTransform: 'uppercase',
    },
    headerRight: { alignItems: 'flex-end' },
    certLabel: {
        fontSize: 14,
        fontWeight: 'bold',
        color: GREEN,
        textAlign: 'right',
    },
    certSubLabel: {
        fontSize: 8,
        color: '#a0aec0',
        marginTop: 3,
        textAlign: 'right',
    },
    refBox: {
        marginTop: 6,
        backgroundColor: '#2d3748',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 3,
    },
    refText: {
        fontSize: 8,
        color: GREEN,
        fontWeight: 'bold',
    },

    // ─── Body ─────────────────────────────────────────────────────────────────
    body: { paddingHorizontal: 40, paddingTop: 24, paddingBottom: 60 },

    // ─── Intro block ──────────────────────────────────────────────────────────
    introBox: {
        backgroundColor: BG_LIGHT,
        borderLeftWidth: 3,
        borderLeftColor: GREEN,
        padding: 12,
        marginBottom: 20,
        borderRadius: 3,
    },
    introTitle: {
        fontSize: 10,
        fontWeight: 'bold',
        color: DARK,
        marginBottom: 4,
    },
    introText: { fontSize: 8.5, color: MID, lineHeight: 1.6 },
    introHighlight: { fontSize: 8.5, color: GREEN, fontWeight: 'bold' },

    // ─── Section header ───────────────────────────────────────────────────────
    sectionHeader: {
        fontSize: 10,
        fontWeight: 'bold',
        color: DARK,
        borderLeftWidth: 3,
        borderLeftColor: GREEN,
        paddingLeft: 8,
        marginBottom: 10,
        marginTop: 20,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },

    // ─── Summary KPI row ──────────────────────────────────────────────────────
    kpiRow: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 20,
    },
    kpiBox: {
        flex: 1,
        backgroundColor: BG_GREEN,
        borderWidth: 1,
        borderColor: '#b2dfdb',
        borderRadius: 6,
        padding: 12,
        alignItems: 'center',
    },
    kpiValue: {
        fontSize: 20,
        fontWeight: 'bold',
        color: GREEN,
    },
    kpiUnit: {
        fontSize: 8,
        color: GREEN,
        marginLeft: 2,
    },
    kpiLabel: {
        fontSize: 7,
        color: MID,
        marginTop: 3,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        textAlign: 'center',
    },

    // ─── NGO Summary table ────────────────────────────────────────────────────
    ngoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 7,
        borderBottomWidth: 1,
        borderBottomColor: '#edf2f7',
    },
    ngoName: { flex: 2, fontSize: 8.5, color: DARK, fontWeight: 'bold' },
    ngoCount: { flex: 1, fontSize: 8, color: MID, textAlign: 'center' },
    ngoKg: { flex: 1, fontSize: 8.5, color: GREEN, fontWeight: 'bold', textAlign: 'right' },
    ngoVal: { flex: 1, fontSize: 8, color: MID, textAlign: 'right' },

    // ─── Detail table ─────────────────────────────────────────────────────────
    tableHeader: {
        flexDirection: 'row',
        backgroundColor: GREEN,
        paddingVertical: 6,
        paddingHorizontal: 8,
        borderRadius: 3,
        marginBottom: 2,
    },
    thId: { width: 52, fontSize: 7, color: WHITE, fontWeight: 'bold' },
    thFecha: { width: 55, fontSize: 7, color: WHITE, fontWeight: 'bold' },
    thOng: { flex: 2, fontSize: 7, color: WHITE, fontWeight: 'bold' },
    thProd: { flex: 2, fontSize: 7, color: WHITE, fontWeight: 'bold' },
    thCant: { width: 38, fontSize: 7, color: WHITE, fontWeight: 'bold', textAlign: 'right' },
    thVal: { width: 45, fontSize: 7, color: WHITE, fontWeight: 'bold', textAlign: 'right' },
    thCo2: { width: 38, fontSize: 7, color: WHITE, fontWeight: 'bold', textAlign: 'right' },
    thEstado: { width: 52, fontSize: 7, color: WHITE, fontWeight: 'bold', textAlign: 'center' },

    tableRow: {
        flexDirection: 'row',
        paddingVertical: 5,
        paddingHorizontal: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#edf2f7',
    },
    tableRowAlt: {
        flexDirection: 'row',
        paddingVertical: 5,
        paddingHorizontal: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#edf2f7',
        backgroundColor: '#f9fafb',
    },
    tdId: { width: 52, fontSize: 7, color: LIGHT_GRAY },
    tdFecha: { width: 55, fontSize: 7, color: MID },
    tdOng: { flex: 2, fontSize: 7.5, color: DARK, fontWeight: 'bold' },
    tdProd: { flex: 2, fontSize: 7, color: MID },
    tdCant: { width: 38, fontSize: 7.5, color: GREEN, fontWeight: 'bold', textAlign: 'right' },
    tdVal: { width: 45, fontSize: 7, color: MID, textAlign: 'right' },
    tdCo2: { width: 38, fontSize: 7, color: MID, textAlign: 'right' },
    tdEstado: { width: 52, fontSize: 7, textAlign: 'center', fontWeight: 'bold' },

    noData: {
        textAlign: 'center',
        padding: 20,
        color: LIGHT_GRAY,
        fontSize: 9,
        fontStyle: 'italic',
    },

    // ─── Totals bar ───────────────────────────────────────────────────────────
    totalsBar: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 16,
        marginTop: 10,
        paddingTop: 8,
        borderTopWidth: 2,
        borderTopColor: GREEN,
    },
    totalItem: { alignItems: 'flex-end' },
    totalLabel: { fontSize: 7, color: LIGHT_GRAY, textTransform: 'uppercase' },
    totalValue: { fontSize: 12, fontWeight: 'bold', color: GREEN },

    // ─── Legal cert box ───────────────────────────────────────────────────────
    legalBox: {
        marginTop: 24,
        borderWidth: 1,
        borderColor: '#b2dfdb',
        borderRadius: 4,
        padding: 14,
        backgroundColor: BG_LIGHT,
    },
    legalTitle: { fontSize: 8, fontWeight: 'bold', color: DARK, marginBottom: 5 },
    legalText: { fontSize: 7.5, color: MID, lineHeight: 1.7 },

    // ─── Signature row ────────────────────────────────────────────────────────
    sigRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 32,
    },
    sigBox: {
        width: '44%',
        borderTopWidth: 1,
        borderTopColor: DARK,
        paddingTop: 8,
        alignItems: 'center',
    },
    sigLabel: { fontSize: 8, color: DARK, fontWeight: 'bold' },
    sigSub: { fontSize: 7, color: MID, marginTop: 3 },

    // ─── Footer ───────────────────────────────────────────────────────────────
    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: DARK,
        paddingHorizontal: 40,
        paddingVertical: 12,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    footerText: { fontSize: 7, color: '#718096' },
    footerBrand: { fontSize: 7, color: GREEN, fontWeight: 'bold' },
});

// ─── Status badge color helper ────────────────────────────────────────────────
const estadoColor = (estado: string) => {
    if (estado === 'Entregada') return '#22c55e';
    if (estado === 'Programada') return '#3b82f6';
    return '#f59e0b';
};

// ─── Component ────────────────────────────────────────────────────────────────
const CertificadoDonacionPDF = ({ data }: { data?: any }) => {
    const donaciones = data?.donaciones || [];
    const resumen = data?.resumenPorOng || [];
    const storeName = data?.storeName || 'Establecimiento';
    const storeLocation = data?.storeLocation || '';
    const totalKg = data?.totalKg || '0.0';
    const totalVal = data?.totalVal || '0.00';
    const totalCo2 = data?.totalCo2 || '0.0';
    const generatedAt = data?.generatedAt || new Date().toLocaleDateString('es-ES');
    const anio = data?.anio || new Date().getFullYear().toString();
    const numDonaciones = data?.numDonaciones || 0;

    // Ref number for the certificate
    const refNum = `NEG-${anio}-DON-${String(numDonaciones).padStart(4, '0')}`;

    return (
        <Document>
            <Page size="A4" style={styles.page}>

                {/* ── HEADER BAND ── */}
                <View style={styles.headerBand}>
                    <View style={styles.headerLeft}>
                        <Text style={styles.brandName}>Negentropy AI</Text>
                        <Text style={styles.brandSub}>Gestión Inteligente del Desperdicio</Text>
                    </View>
                    <View style={styles.headerRight}>
                        <Text style={styles.certLabel}>Certificado de Donación</Text>
                        <Text style={styles.certSubLabel}>DOCUMENTO FISCAL · EJERCICIO {anio}</Text>
                        <View style={styles.refBox}>
                            <Text style={styles.refText}>Ref: {refNum}</Text>
                        </View>
                    </View>
                </View>

                {/* ── BODY ── */}
                <View style={styles.body}>

                    {/* Intro certification paragraph */}
                    <View style={styles.introBox}>
                        <Text style={styles.introTitle}>Declaración de Donaciones Alimentarias</Text>
                        <Text style={styles.introText}>
                            El establecimiento <Text style={styles.introHighlight}>{storeName}</Text>
                            {storeLocation ? ` (${storeLocation})` : ''}, en cumplimiento de la{' '}
                            <Text style={styles.introHighlight}>Ley de Prevención de las Pérdidas y el Desperdicio Alimentario</Text>,
                            certifica haber realizado las entregas de excedentes alimentarios detalladas a continuación,
                            dirigidas a entidades receptoras autorizadas. Este documento es válido para deducciones
                            fiscales según la normativa vigente de mecenazgo alimentario.
                        </Text>
                    </View>

                    {/* KPI Summary */}
                    <View style={styles.kpiRow}>
                        <View style={styles.kpiBox}>
                            <Text style={styles.kpiValue}>{totalKg} <Text style={styles.kpiUnit}>kg</Text></Text>
                            <Text style={styles.kpiLabel}>Total Donado</Text>
                        </View>
                        <View style={styles.kpiBox}>
                            <Text style={styles.kpiValue}>{numDonaciones}</Text>
                            <Text style={styles.kpiLabel}>Donaciones Registradas</Text>
                        </View>
                        <View style={styles.kpiBox}>
                            <Text style={styles.kpiValue}>{totalVal} <Text style={styles.kpiUnit}>€</Text></Text>
                            <Text style={styles.kpiLabel}>Valor Estimado</Text>
                        </View>
                        <View style={styles.kpiBox}>
                            <Text style={styles.kpiValue}>{totalCo2} <Text style={styles.kpiUnit}>kg</Text></Text>
                            <Text style={styles.kpiLabel}>CO₂ Evitado</Text>
                        </View>
                    </View>

                    {/* Summary by NGO */}
                    {resumen.length > 0 && (
                        <>
                            <Text style={styles.sectionHeader}>Resumen por Entidad Receptora</Text>
                            <View>
                                {/* Table header */}
                                <View style={[styles.ngoRow, { borderBottomWidth: 2, borderBottomColor: GREEN }]}>
                                    <Text style={[styles.ngoName, { color: LIGHT_GRAY, fontSize: 7 }]}>ENTIDAD</Text>
                                    <Text style={[styles.ngoCount, { color: LIGHT_GRAY, fontSize: 7 }]}>ENTREGAS</Text>
                                    <Text style={[styles.ngoKg, { color: LIGHT_GRAY, fontSize: 7 }]}>KG</Text>
                                    <Text style={[styles.ngoVal, { color: LIGHT_GRAY, fontSize: 7 }]}>VALOR €</Text>
                                </View>
                                {resumen.map((r: any, i: number) => (
                                    <View style={styles.ngoRow} key={i}>
                                        <Text style={styles.ngoName}>{r.ong}</Text>
                                        <Text style={styles.ngoCount}>{r.count}</Text>
                                        <Text style={styles.ngoKg}>{r.kg} kg</Text>
                                        <Text style={styles.ngoVal}>{r.val} €</Text>
                                    </View>
                                ))}
                            </View>
                        </>
                    )}

                    {/* Full donation register */}
                    <Text style={styles.sectionHeader}>Registro Completo de Donaciones</Text>

                    {donaciones.length === 0 ? (
                        <Text style={styles.noData}>No se han registrado donaciones en el sistema.</Text>
                    ) : (
                        <>
                            {/* Table header */}
                            <View style={styles.tableHeader}>
                                <Text style={styles.thId}>REF.</Text>
                                <Text style={styles.thFecha}>FECHA</Text>
                                <Text style={styles.thOng}>ENTIDAD RECEPTORA</Text>
                                <Text style={styles.thProd}>PRODUCTO</Text>
                                <Text style={styles.thCant}>KG</Text>
                                <Text style={styles.thVal}>VALOR €</Text>
                                <Text style={styles.thCo2}>CO₂</Text>
                                <Text style={styles.thEstado}>ESTADO</Text>
                            </View>

                            {/* Table rows */}
                            {donaciones.map((d: any, i: number) => (
                                <View style={i % 2 === 0 ? styles.tableRow : styles.tableRowAlt} key={i}>
                                    <Text style={styles.tdId}>{d.id}</Text>
                                    <Text style={styles.tdFecha}>{d.fecha}</Text>
                                    <Text style={styles.tdOng}>{d.ong}</Text>
                                    <Text style={styles.tdProd}>{d.producto}</Text>
                                    <Text style={styles.tdCant}>{d.cant}</Text>
                                    <Text style={styles.tdVal}>{d.val}</Text>
                                    <Text style={styles.tdCo2}>{d.co2}</Text>
                                    <Text style={[styles.tdEstado, { color: estadoColor(d.estado) }]}>{d.estado}</Text>
                                </View>
                            ))}

                            {/* Totals */}
                            <View style={styles.totalsBar}>
                                <View style={styles.totalItem}>
                                    <Text style={styles.totalLabel}>CO₂ Evitado</Text>
                                    <Text style={styles.totalValue}>{totalCo2} kg</Text>
                                </View>
                                <View style={styles.totalItem}>
                                    <Text style={styles.totalLabel}>Valor Estimado</Text>
                                    <Text style={styles.totalValue}>{totalVal} €</Text>
                                </View>
                                <View style={styles.totalItem}>
                                    <Text style={styles.totalLabel}>Total Donado</Text>
                                    <Text style={styles.totalValue}>{totalKg} kg</Text>
                                </View>
                            </View>
                        </>
                    )}

                    {/* Legal certification */}
                    <View style={styles.legalBox}>
                        <Text style={styles.legalTitle}>Declaración Legal y Validez Fiscal</Text>
                        <Text style={styles.legalText}>
                            El presente certificado acredita las donaciones de excedentes alimentarios realizadas
                            por {storeName} a las entidades beneficiarias indicadas. Las donaciones están
                            sujetas a las exenciones fiscales previstas en la Ley 49/2002 de Mecenazgo y la
                            normativa de reducción del desperdicio alimentario. El valor estimado de los bienes
                            donados ha sido calculado conforme a criterios de mercado de conformidad con el art. 18
                            de la Ley del Impuesto sobre Sociedades. Documento generado automáticamente el{' '}
                            {generatedAt} por la plataforma Negentropy AI. Referencia: {refNum}.
                        </Text>
                    </View>

                    {/* Signature area */}
                    <View style={styles.sigRow}>
                        <View style={styles.sigBox}>
                            <Text style={styles.sigLabel}>Responsable del Establecimiento</Text>
                            <Text style={styles.sigSub}>{storeName}</Text>
                        </View>
                        <View style={styles.sigBox}>
                            <Text style={styles.sigLabel}>Sello y Firma Oficial</Text>
                            <Text style={styles.sigSub}>Negentropy AI Platform</Text>
                        </View>
                    </View>
                </View>

                {/* ── FOOTER BAND ── */}
                <View style={styles.footer}>
                    <Text style={styles.footerText}>
                        Ref: {refNum} · Generado el {generatedAt}
                    </Text>
                    <Text style={styles.footerBrand}>Negentropy AI · negentropy.ai</Text>
                    <Text style={styles.footerText} render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
                </View>

            </Page>
        </Document>
    );
};

export default CertificadoDonacionPDF;
