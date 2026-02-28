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
    card: { padding: 12, backgroundColor: '#F8FAFC', borderRadius: 6, marginBottom: 10 },
    comparativeHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
    metricValue: { fontSize: 18, fontWeight: 'bold', color: '#10a37f' },
    metricChange: { fontSize: 10, fontWeight: 'bold', padding: 3, borderRadius: 3 },
    desc: { fontSize: 9, color: '#4A5568', lineHeight: 1.5 },
    table: { marginTop: 10, borderTopWidth: 1, borderTopColor: '#E2E8F0' },
    tableRow: { flexDirection: 'row', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
    tableLabel: { flex: 1, fontSize: 9, color: '#718096' },
    tableValue: { width: 100, fontSize: 9, fontWeight: 'bold', color: '#2D3748', textAlign: 'right' },
    chartArea: { marginTop: 15, padding: 15, backgroundColor: '#F1F5F9', alignItems: 'center' },
    bar: { height: 10, backgroundColor: '#10a37f', marginBottom: 5, borderRadius: 2 },
    footer: { position: 'absolute', bottom: 30, left: 40, right: 40, borderTopWidth: 1, borderTopColor: '#E2E8F0', paddingTop: 10, flexDirection: 'row', justifyContent: 'space-between' },
    footerText: { fontSize: 8, color: '#A0AEC0' },
});

const PlanPrevencionPDF = ({ data }) => {
    const currentQ = data?.currentQ || 0;
    const prevQ = data?.prevQ || 0;
    const reduction = prevQ > 0 ? (((prevQ - currentQ) / prevQ) * 100).toFixed(1) : "0.0";

    return (
        <Document>
            <Page size="A4" style={styles.page}>
                <View style={styles.header}>
                    <Text style={styles.companyName}>Negentropy AI</Text>
                    <Text style={styles.reportTitle}>Plan de Prevención del Desperdicio</Text>
                    <Text style={styles.subTitle}>INFORME ESTRATÉGICO TRIMESTRAL - Q1 2026</Text>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Análisis de Desempeño y Reducción</Text>
                    <View style={styles.card}>
                        <View style={styles.comparativeHeader}>
                            <View>
                                <Text style={{ fontSize: 9, color: '#718096' }}>Volumen de Merma Actual</Text>
                                <Text style={styles.metricValue}>{currentQ} kg</Text>
                            </View>
                            <View style={{ alignItems: 'flex-end' }}>
                                <Text style={{ fontSize: 9, color: '#718096' }}>Mejora vs. Trim. Anterior</Text>
                                <Text style={[styles.metricChange, { backgroundColor: '#C6F6D5', color: '#22543D' }]}>-{reduction}%</Text>
                            </View>
                        </View>
                        <Text style={styles.desc}>Se ha logrado una reducción significativa gracias a la implementación de alertas tempranas de caducidad y el ajuste automático de precios dinámicos.</Text>
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Acciones de Prevención Implementadas</Text>
                    <View style={styles.table}>
                        <View style={styles.tableRow}><Text style={styles.tableLabel}>Gestión FEFO Automatizada (Lotes)</Text><Text style={styles.tableValue}>Completado</Text></View>
                        <View style={styles.tableRow}><Text style={styles.tableLabel}>Pricing Dinámico por Caducidad</Text><Text style={styles.tableValue}>Completado</Text></View>
                        <View style={styles.tableRow}><Text style={styles.tableLabel}>Mecanismo de Donación Express</Text><Text style={styles.tableValue}>Completado</Text></View>
                        <View style={styles.tableRow}><Text style={styles.tableLabel}>Capacitación de Personal en Gestión Merma</Text><Text style={styles.tableValue}>En curso</Text></View>
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Visualización del Impacto</Text>
                    <View style={styles.chartArea}>
                        <Text style={{ fontSize: 8, marginBottom: 10, color: '#718096' }}>Comparativa de Merma (Trimestres)</Text>
                        <View style={{ width: '100%' }}>
                            <Text style={{ fontSize: 7, marginBottom: 2 }}>Q4 2025: {prevQ} kg</Text>
                            <View style={[styles.bar, { width: '90%' }]} />
                            <Text style={{ fontSize: 7, marginBottom: 2 }}>Q1 2026: {currentQ} kg</Text>
                            <View style={[styles.bar, { width: `${(currentQ / prevQ * 90).toFixed(0)}%`, backgroundColor: '#48BB78' }]} />
                        </View>
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Objetivos Próximo Trimestre</Text>
                    <Text style={styles.desc}>• Reducción adicional del 10% en mermas de perecederos.</Text>
                    <Text style={styles.desc}>• Integración total con la logística de Banco de Alimentos.</Text>
                    <Text style={styles.desc}>• Implementación de predicción de demanda mediante TimeFM AI.</Text>
                </View>

                <View style={styles.footer}>
                    <Text style={styles.footerText}>Normativa: Plan de Seguimiento y Prevención del Desperdicio Alimentario</Text>
                    <Text style={styles.footerText} render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
                </View>
            </Page>
        </Document>
    );
};

export default PlanPrevencionPDF;
