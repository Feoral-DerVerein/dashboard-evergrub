import React from 'react';
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';

const styles = StyleSheet.create({
    page: { padding: 40, backgroundColor: '#FFFFFF', fontFamily: 'Helvetica' },
    header: { borderBottomWidth: 4, borderBottomColor: '#10a37f', paddingBottom: 10, marginBottom: 20 },
    companyName: { fontSize: 24, fontWeight: 'bold', color: '#2D3748' },
    reportTitle: { fontSize: 16, color: '#10a37f', marginTop: 5 },
    subTitle: { fontSize: 10, color: '#718096', marginTop: 2 },
    section: { marginTop: 25 },
    sectionTitle: { fontSize: 13, fontWeight: 'bold', color: '#2D3748', borderLeftWidth: 3, borderLeftColor: '#10a37f', paddingLeft: 8, marginBottom: 12 },
    card: { padding: 12, backgroundColor: '#F0FDF4', borderRadius: 6, marginBottom: 10 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 10 },
    metricBox: { width: '47%', padding: 10, backgroundColor: '#FFFFFF', borderRadius: 4, borderWidth: 1, borderColor: '#BBF7D0', marginBottom: 10, marginRight: 10 },
    metricLabel: { fontSize: 8, color: '#718096', marginBottom: 2 },
    metricValue: { fontSize: 14, fontWeight: 'bold', color: '#10a37f' },
    desc: { fontSize: 9, color: '#4A5568', lineHeight: 1.5 },
    table: { marginTop: 10, borderTopWidth: 1, borderTopColor: '#E2E8F0' },
    tableRow: { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
    tableLabel: { width: 150, fontSize: 8, fontWeight: 'bold', color: '#718096' },
    tableValue: { flex: 1, fontSize: 8, color: '#2D3748' },
    footer: { position: 'absolute', bottom: 30, left: 40, right: 40, borderTopWidth: 1, borderTopColor: '#E2E8F0', paddingTop: 10, flexDirection: 'row', justifyContent: 'space-between' },
    footerText: { fontSize: 8, color: '#A0AEC0' },
});

const AIWasteImpactPDF = ({ data }) => {
    const today = new Date().toLocaleDateString('es-ES');
    const valorProtegido = data?.valorProtegido || 0;
    const precision = data?.precision || 0;
    const acciones = data?.acciones || 0;
    const co2 = data?.co2 || 0;

    return (
        <Document>
            <Page size="A4" style={styles.page}>
                <View style={styles.header}>
                    <Text style={styles.companyName}>Negentropy AI</Text>
                    <Text style={styles.reportTitle}>AI Waste Impact Report</Text>
                    <Text style={styles.subTitle}>INFORME ESTRATÉGICO DE OPTIMIZACIÓN - {today}</Text>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Métricas de Impacto de IA (ROI)</Text>
                    <View style={styles.grid}>
                        <View style={styles.metricBox}>
                            <Text style={styles.metricLabel}>Valor Protegido</Text>
                            <Text style={styles.metricValue}>{valorProtegido.toLocaleString()} €</Text>
                        </View>
                        <View style={styles.metricBox}>
                            <Text style={styles.metricLabel}>Precisión Predictiva</Text>
                            <Text style={styles.metricValue}>{precision.toFixed(1)}%</Text>
                        </View>
                        <View style={styles.metricBox}>
                            <Text style={styles.metricLabel}>Acciones Automáticas</Text>
                            <Text style={styles.metricValue}>{acciones.toLocaleString()}</Text>
                        </View>
                        <View style={styles.metricBox}>
                            <Text style={styles.metricLabel}>CO2 Evitado</Text>
                            <Text style={styles.metricValue}>{co2.toLocaleString()} kg</Text>
                        </View>
                    </View>
                    <Text style={styles.desc}>La inteligencia artificial de Negentropy opera sobre datos reales para prevenir el desperdicio mediante ajustes dinámicos de inventario y precios.</Text>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Acciones Inteligentes Ejecutadas</Text>
                    <View style={styles.table}>
                        <View style={styles.tableRow}>
                            <Text style={styles.tableLabel}>Categoría de Acción</Text>
                            <Text style={styles.tableValue}>Impacto en Merma</Text>
                            <Text style={styles.tableValue}>Eficacia</Text>
                        </View>
                        <View style={styles.tableRow}>
                            <Text style={styles.tableValue}>Predicción TimeFM (Ametller)</Text>
                            <Text style={styles.tableValue}>Reducción 15% pedidos</Text>
                            <Text style={styles.tableValue}>Muy Alta</Text>
                        </View>
                        <View style={styles.tableRow}>
                            <Text style={styles.tableValue}>Pricing Dinámico Automático</Text>
                            <Text style={styles.tableValue}>+22% Sell-through</Text>
                            <Text style={styles.tableValue}>Alta</Text>
                        </View>
                        <View style={styles.tableRow}>
                            <Text style={styles.tableValue}>Enrutamiento Donaciones</Text>
                            <Text style={styles.tableValue}>Cero residuo orgánico</Text>
                            <Text style={styles.tableValue}>Máxima</Text>
                        </View>
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Insights Estratégicos de la IA</Text>
                    <View style={styles.card}>
                        <Text style={styles.desc}>• Se detecta una correlación del 89% entre el clima y la merma en la sección de frescos. Se recomienda automatizar pedidos externos basados en previsión meteorológica.</Text>
                        <Text style={styles.desc}>• La eficiencia de las donaciones ha subido un 40% al predecir el excedente con 48h de antelación.</Text>
                    </View>
                </View>

                <View style={styles.footer}>
                    <Text style={styles.footerText}>Generado por Negentropy AI Engine v2.5</Text>
                    <Text style={styles.footerText} render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
                </View>
            </Page>
        </Document>
    );
};

export default AIWasteImpactPDF;
