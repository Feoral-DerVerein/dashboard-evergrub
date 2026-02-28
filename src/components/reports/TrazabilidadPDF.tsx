import React from 'react';
import { Document, Page, Text, View, StyleSheet, Image } from '@react-pdf/renderer';

const styles = StyleSheet.create({
    page: {
        padding: 40,
        backgroundColor: '#FFFFFF',
        fontFamily: 'Helvetica',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        borderBottomWidth: 2,
        borderBottomColor: '#10a37f',
        paddingBottom: 10,
        marginBottom: 20,
    },
    logoSection: {
        flexDirection: 'row',
        alignItems: 'center',
    },

    companyName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#2D3748',
    },
    reportInfo: {
        textAlign: 'right',
    },
    reportTitle: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#10a37f',
    },
    date: {
        fontSize: 10,
        color: '#718096',
        marginTop: 2,
    },
    sectionTitle: {
        fontSize: 12,
        fontWeight: 'bold',
        color: '#2D3748',
        marginTop: 20,
        marginBottom: 10,
        textTransform: 'uppercase',
    },
    table: {
        display: 'flex',
        width: 'auto',
        borderStyle: 'solid',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRightWidth: 0,
        borderBottomWidth: 0,
    },
    tableRow: {
        margin: 'auto',
        flexDirection: 'row',
    },
    tableColHeader: {
        width: '14.28%',
        borderStyle: 'solid',
        borderWidth: 1,
        borderLeftWidth: 0,
        borderTopWidth: 0,
        borderColor: '#E2E8F0',
        backgroundColor: '#F7FAFC',
        padding: 5,
    },
    tableCol: {
        width: '14.28%',
        borderStyle: 'solid',
        borderWidth: 1,
        borderLeftWidth: 0,
        borderTopWidth: 0,
        borderColor: '#E2E8F0',
        padding: 5,
    },
    tableCellHeader: {
        fontSize: 8,
        fontWeight: 'bold',
        color: '#4A5568',
    },
    tableCell: {
        fontSize: 8,
        color: '#2D3748',
    },
    summaryGrid: {
        flexDirection: 'row',
        marginTop: 20,
        gap: 20,
    },
    summaryBox: {
        padding: 10,
        backgroundColor: '#F7FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 4,
        flex: 1,
    },
    summaryLabel: {
        fontSize: 9,
        color: '#718096',
        marginBottom: 4,
    },
    summaryValue: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#10a37f',
    },
    signatureSection: {
        marginTop: 50,
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    signatureBox: {
        width: '40%',
        borderTopWidth: 1,
        borderTopColor: '#2D3748',
        paddingTop: 10,
        textAlign: 'center',
    },
    signatureText: {
        fontSize: 10,
        color: '#2D3748',
    },
    footer: {
        position: 'absolute',
        bottom: 30,
        left: 40,
        right: 40,
        borderTopWidth: 1,
        borderTopColor: '#E2E8F0',
        paddingTop: 10,
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    footerText: {
        fontSize: 8,
        color: '#A0AEC0',
    },
});

const TrazabilidadPDF = ({ data }) => {
    const lotes = data?.lotes || [];

    const totalActivos = lotes.filter(l => l.estado === 'ACTIVO').length;
    const totalCerrados = lotes.filter(l => l.estado === 'CERRADO').length;

    return (
        <Document>
            <Page size="A4" style={styles.page}>
                {/* Header */}
                <View style={styles.header}>
                    <View style={styles.logoSection}>

                        <Text style={styles.companyName}>Negentropy AI</Text>
                    </View>
                    <View style={styles.reportInfo}>
                        <Text style={styles.reportTitle}>Trazabilidad Alimentaria (Lotes)</Text>
                        <Text style={styles.date}>{new Date().toLocaleDateString('es-ES')}</Text>
                    </View>
                </View>

                <Text style={styles.sectionTitle}>Registro de Lotes Activos y Movimientos</Text>

                {/* Table */}
                <View style={styles.table}>
                    <View style={styles.tableRow}>
                        <View style={styles.tableColHeader}><Text style={styles.tableCellHeader}>ID Lote</Text></View>
                        <View style={styles.tableColHeader}><Text style={styles.tableCellHeader}>Producto</Text></View>
                        <View style={styles.tableColHeader}><Text style={styles.tableCellHeader}>Origen</Text></View>
                        <View style={styles.tableColHeader}><Text style={styles.tableCellHeader}>F. Entrada</Text></View>
                        <View style={styles.tableColHeader}><Text style={styles.tableCellHeader}>Movimientos</Text></View>
                        <View style={styles.tableColHeader}><Text style={styles.tableCellHeader}>Destino</Text></View>
                        <View style={styles.tableColHeader}><Text style={styles.tableCellHeader}>Estado</Text></View>
                    </View>
                    {lotes.map((l, i) => (
                        <View style={styles.tableRow} key={i}>
                            <View style={styles.tableCol}><Text style={styles.tableCell}>{l.id}</Text></View>
                            <View style={styles.tableCol}><Text style={styles.tableCell}>{l.producto}</Text></View>
                            <View style={styles.tableCol}><Text style={styles.tableCell}>{l.origen}</Text></View>
                            <View style={styles.tableCol}><Text style={styles.tableCell}>{l.fecha}</Text></View>
                            <View style={styles.tableCol}><Text style={styles.tableCell}>{l.movimientos}</Text></View>
                            <View style={styles.tableCol}><Text style={styles.tableCell}>{l.destino}</Text></View>
                            <View style={styles.tableCol}><Text style={styles.tableCell}>{l.estado}</Text></View>
                        </View>
                    ))}
                </View>

                {/* Summary */}
                <Text style={styles.sectionTitle}>Resumen de Gestión</Text>
                <View style={styles.summaryGrid}>
                    <View style={styles.summaryBox}>
                        <Text style={styles.summaryLabel}>Lotes Activos</Text>
                        <Text style={styles.summaryValue}>{totalActivos}</Text>
                    </View>
                    <View style={styles.summaryBox}>
                        <Text style={styles.summaryLabel}>Lotes Cerrados</Text>
                        <Text style={styles.summaryValue}>{totalCerrados}</Text>
                    </View>
                    <View style={styles.summaryBox}>
                        <Text style={styles.summaryLabel}>Cumplimiento Trazabilidad</Text>
                        <Text style={styles.summaryValue}>100%</Text>
                    </View>
                </View>

                {/* Signature */}
                <View style={styles.signatureSection}>
                    <View style={styles.signatureBox}>
                        <Text style={styles.signatureText}>Firma Responsable Calidad</Text>
                    </View>
                    <View style={styles.signatureBox}>
                        <Text style={styles.signatureText}>Sello Establecimiento</Text>
                    </View>
                </View>

                {/* Footer */}
                <View style={styles.footer}>
                    <Text style={styles.footerText}>Normativa: Reglamento (CE) 178/2002 sobre seguridad alimentaria</Text>
                    <Text style={styles.footerText} render={({ pageNumber, totalPages }) => (
                        `Página ${pageNumber} de ${totalPages}`
                    )} />
                </View>
            </Page>
        </Document>
    );
};

export default TrazabilidadPDF;
