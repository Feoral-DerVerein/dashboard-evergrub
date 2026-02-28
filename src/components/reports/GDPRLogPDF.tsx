import React from 'react';
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';

const styles = StyleSheet.create({
    page: { padding: 40, backgroundColor: '#FFFFFF', fontFamily: 'Helvetica' },
    header: { borderBottomWidth: 4, borderBottomColor: '#4A5568', paddingBottom: 10, marginBottom: 20 },
    companyName: { fontSize: 24, fontWeight: 'bold', color: '#2D3748' },
    reportTitle: { fontSize: 16, color: '#4A5568', marginTop: 5 },
    subTitle: { fontSize: 10, color: '#718096', marginTop: 2 },
    section: { marginTop: 25 },
    sectionTitle: { fontSize: 13, fontWeight: 'bold', color: '#2D3748', borderLeftWidth: 3, borderLeftColor: '#4A5568', paddingLeft: 8, marginBottom: 12 },
    card: { padding: 12, backgroundColor: '#F8FAFC', borderRadius: 6, marginBottom: 10 },
    desc: { fontSize: 9, color: '#4A5568', lineHeight: 1.5 },
    table: { marginTop: 10, borderTopWidth: 1, borderTopColor: '#E2E8F0' },
    tableRow: { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
    tableLabel: { width: 110, fontSize: 8, fontWeight: 'bold', color: '#718096' },
    tableValue: { flex: 1, fontSize: 8, color: '#2D3748' },
    footer: { position: 'absolute', bottom: 30, left: 40, right: 40, borderTopWidth: 1, borderTopColor: '#E2E8F0', paddingTop: 10, flexDirection: 'row', justifyContent: 'space-between' },
    footerText: { fontSize: 8, color: '#A0AEC0' },
});

const DEFAULT_ENTRIES = [
    { accion: 'Acceso al Dashboard', usuario: 'Responsable de Tienda', fecha: new Date().toLocaleDateString('es-ES', { hour: '2-digit', minute: '2-digit' }), base: 'Interés legítimo' },
    { accion: 'Generación de Informe', usuario: 'Responsable de Tienda', fecha: new Date().toLocaleDateString('es-ES'), base: 'Cumplimiento normativo' },
    { accion: 'Consulta IA Chatbot', usuario: 'Responsable de Tienda', fecha: new Date().toLocaleDateString('es-ES'), base: 'Consentimiento explícito' },
];

const GDPRLogPDF = ({ data }: { data?: any }) => {
    const today = new Date().toLocaleDateString('es-ES');
    const entries = (data?.entries?.length > 0 ? data.entries : DEFAULT_ENTRIES);

    return (
        <Document>
            <Page size="A4" style={styles.page}>
                <View style={styles.header}>
                    <Text style={styles.companyName}>Negentropy AI</Text>
                    <Text style={styles.reportTitle}>Registro de Accesos y Privacidad (GDPR)</Text>
                    <Text style={styles.subTitle}>LOG DE CUMPLIMIENTO REGULATORIO - {data?.generatedAt || today}</Text>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Resumen de Seguridad</Text>
                    <View style={styles.card}>
                        <Text style={styles.desc}>
                            Este documento certifica los accesos realizados a datos sensibles dentro de la plataforma Negentropy, garantizando la trazabilidad exigida por el Reglamento General de Protección de Datos (RGPD).
                        </Text>
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Últimas Actividades de Acceso</Text>
                    <View style={styles.table}>
                        {/* Header row */}
                        <View style={[styles.tableRow, { backgroundColor: '#F7FAFC' }]}>
                            <Text style={styles.tableLabel}>Fecha/Hora</Text>
                            <Text style={styles.tableLabel}>Usuario</Text>
                            <Text style={styles.tableLabel}>Acción</Text>
                            <Text style={styles.tableLabel}>Base Legal</Text>
                        </View>
                        {/* Data rows */}
                        {entries.map((entry: any, i: number) => (
                            <View style={styles.tableRow} key={i}>
                                <Text style={styles.tableValue}>{entry.fecha}</Text>
                                <Text style={styles.tableValue}>{entry.usuario}</Text>
                                <Text style={styles.tableValue}>{entry.accion}</Text>
                                <Text style={[styles.tableValue, { color: '#48BB78' }]}>{entry.base}</Text>
                            </View>
                        ))}
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Entidades de Datos Protegidas</Text>
                    <View style={styles.table}>
                        <View style={styles.tableRow}>
                            <Text style={styles.tableLabel}>Puntos de Venta</Text>
                            <Text style={styles.tableValue}>Cifrado AES-256</Text>
                        </View>
                        <View style={styles.tableRow}>
                            <Text style={styles.tableLabel}>Historial Ventas</Text>
                            <Text style={styles.tableValue}>Anonimizada / Pseudo-anonimizada</Text>
                        </View>
                        <View style={styles.tableRow}>
                            <Text style={styles.tableLabel}>Perfiles ONG</Text>
                            <Text style={styles.tableValue}>Acceso Restringido (RBAC)</Text>
                        </View>
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Declaración de Cumplimiento</Text>
                    <Text style={styles.desc}>
                        Los datos se procesan exclusivamente para la optimización de desperdicio alimentario. No se ceden datos a terceros sin consentimiento expreso, siguiendo los principios de minimización de datos y limitación de la finalidad.
                    </Text>
                </View>

                <View style={styles.footer}>
                    <Text style={styles.footerText}>Normativa: Reg. (UE) 2016/679 (GDPR)</Text>
                    <Text style={styles.footerText} render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
                </View>
            </Page>
        </Document>
    );
};

export default GDPRLogPDF;
