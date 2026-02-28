import React from 'react';
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';

const styles = StyleSheet.create({
    page: { padding: 40, backgroundColor: '#FFFFFF', fontFamily: 'Helvetica' },
    header: { flexDirection: 'row', justifyContent: 'space-between', borderBottomWidth: 2, borderBottomColor: '#10a37f', paddingBottom: 10, marginBottom: 20 },
    logoSection: { flexDirection: 'row', alignItems: 'center' },

    companyName: { fontSize: 18, fontWeight: 'bold', color: '#2D3748' },
    reportInfo: { textAlign: 'right' },
    reportTitle: { fontSize: 14, fontWeight: 'bold', color: '#10a37f' },
    date: { fontSize: 10, color: '#718096', marginTop: 2 },
    sectionTitle: { fontSize: 12, fontWeight: 'bold', color: '#2D3748', marginTop: 20, marginBottom: 10, textTransform: 'uppercase' },
    table: { display: 'flex', width: 'auto', borderStyle: 'solid', borderWidth: 1, borderColor: '#E2E8F0', borderRightWidth: 0, borderBottomWidth: 0 },
    tableRow: { flexDirection: 'row' },
    tableColHeader: { width: '20%', borderWidth: 1, borderLeftWidth: 0, borderTopWidth: 0, borderColor: '#E2E8F0', backgroundColor: '#F7FAFC', padding: 5 },
    tableCol: { width: '20%', borderWidth: 1, borderLeftWidth: 0, borderTopWidth: 0, borderColor: '#E2E8F0', padding: 5 },
    tableCellHeader: { fontSize: 8, fontWeight: 'bold', color: '#4A5568' },
    tableCell: { fontSize: 8, color: '#2D3748' },
    hierarchy: { marginTop: 20, padding: 10, backgroundColor: '#F8FAFC', borderRadius: 4 },
    hierarchyStep: { flexDirection: 'row', marginBottom: 5 },
    stepNumber: { width: 15, fontSize: 8, fontWeight: 'bold', color: '#10a37f' },
    stepText: { flex: 1, fontSize: 8, color: '#2D3748' },
    summary: { marginTop: 20, flexDirection: 'row', gap: 20 },
    summaryBox: { flex: 1, padding: 10, backgroundColor: '#10a37f', borderRadius: 4 },
    summaryLabel: { fontSize: 9, color: '#FFFFFF', opacity: 0.8, marginBottom: 4 },
    summaryValue: { fontSize: 16, fontWeight: 'bold', color: '#FFFFFF' },
    footer: { position: 'absolute', bottom: 30, left: 40, right: 40, borderTopWidth: 1, borderTopColor: '#E2E8F0', paddingTop: 10, flexDirection: 'row', justifyContent: 'space-between' },
    footerText: { fontSize: 8, color: '#A0AEC0' },
});

const MermaPDF = ({ data }: { data?: any }) => {
    const mermas = data?.mermas || [];
    const periodo = data?.periodo || new Date().toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });

    const totalKg = mermas.reduce((acc: number, m: any) => acc + parseFloat(m.vol || '0'), 0);
    const totalVal = mermas.reduce((acc: number, m: any) => acc + parseFloat(m.val || '0'), 0);

    return (
        <Document>
            <Page size="A4" style={styles.page}>
                <View style={styles.header}>
                    <View style={styles.logoSection}>
                        <Text style={styles.companyName}>Negentropy AI</Text>
                    </View>
                    <View style={styles.reportInfo}>
                        <Text style={styles.reportTitle}>Informe de Merma y Residuos</Text>
                        <Text style={styles.date}>{periodo}</Text>
                    </View>
                </View>

                <Text style={styles.sectionTitle}>Registro de Mermas del Período</Text>
                <View style={styles.table}>
                    <View style={styles.tableRow}>
                        <View style={styles.tableColHeader}><Text style={styles.tableCellHeader}>Categoría</Text></View>
                        <View style={styles.tableColHeader}><Text style={styles.tableCellHeader}>Volumen (kg)</Text></View>
                        <View style={styles.tableColHeader}><Text style={styles.tableCellHeader}>Valor (€)</Text></View>
                        <View style={styles.tableColHeader}><Text style={styles.tableCellHeader}>Causa</Text></View>
                        <View style={styles.tableColHeader}><Text style={styles.tableCellHeader}>Gestión</Text></View>
                    </View>
                    {mermas.map((m, i) => (
                        <View style={styles.tableRow} key={i}>
                            <View style={styles.tableCol}><Text style={styles.tableCell}>{m.cat}</Text></View>
                            <View style={styles.tableCol}><Text style={styles.tableCell}>{m.vol}</Text></View>
                            <View style={styles.tableCol}><Text style={styles.tableCell}>{m.val}</Text></View>
                            <View style={styles.tableCol}><Text style={styles.tableCell}>{m.causa}</Text></View>
                            <View style={styles.tableCol}><Text style={styles.tableCell}>{m.gestion}</Text></View>
                        </View>
                    ))}
                </View>

                <Text style={styles.sectionTitle}>Jerarquía de Gestión Aplicada</Text>
                <View style={styles.hierarchy}>
                    <View style={styles.hierarchyStep}><Text style={styles.stepNumber}>1.</Text><Text style={styles.stepText}>PREVENCIÓN: Optimización de pedidos mediante IA Negentropy.</Text></View>
                    <View style={styles.hierarchyStep}><Text style={styles.stepNumber}>2.</Text><Text style={styles.stepText}>REUTILIZACIÓN: Donación a bancos de alimentos y entidades locales.</Text></View>
                    <View style={styles.hierarchyStep}><Text style={styles.stepNumber}>3.</Text><Text style={styles.stepText}>RECICLAJE: Transformación en piensos o subproductos.</Text></View>
                    <View style={styles.hierarchyStep}><Text style={styles.stepNumber}>4.</Text><Text style={styles.stepText}>VALORIZACIÓN: Compostaje y obtención de energía biomasa.</Text></View>
                    <View style={styles.hierarchyStep}><Text style={styles.stepNumber}>5.</Text><Text style={styles.stepText}>ELIMINACIÓN: Vertido controlado (Mínimo impacto).</Text></View>
                </View>

                <View style={styles.summary}>
                    <View style={styles.summaryBox}>
                        <Text style={styles.summaryLabel}>Merma Total (kg)</Text>
                        <Text style={styles.summaryValue}>{totalKg.toFixed(1)} kg</Text>
                    </View>
                    <View style={styles.summaryBox}>
                        <Text style={styles.summaryLabel}>Valor Económico</Text>
                        <Text style={styles.summaryValue}>{totalVal.toFixed(2)} €</Text>
                    </View>
                </View>

                <View style={styles.footer}>
                    <Text style={styles.footerText}>Normativa: Ley 7/2022 de Residuos y Suelos Contaminados para una Economía Circular</Text>
                    <Text style={styles.footerText} render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
                </View>
            </Page>
        </Document>
    );
};

export default MermaPDF;
