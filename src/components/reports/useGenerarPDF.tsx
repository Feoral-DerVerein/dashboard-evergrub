import React, { useState } from 'react';
import { pdf } from '@react-pdf/renderer';
import { toast } from 'sonner';

/**
 * Hook para generar y descargar PDFs de forma profesional
 */
export const useGenerarPDF = () => {
    const [isGenerating, setIsGenerating] = useState(false);

    const generarYDescargar = async (ComponentePDF: React.ComponentType<any>, nombreArchivo: string, data: any = {}) => {
        setIsGenerating(true);
        const toastId = toast.loading(`Generando ${nombreArchivo}...`);

        try {
            // Generar el blob del PDF usando @react-pdf/renderer
            const blob = await pdf(<ComponentePDF data={data} />).toBlob();

            // Crear URL para la descarga
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `${nombreArchivo}.pdf`;

            // Trigger download
            document.body.appendChild(link);
            link.click();

            // Cleanup
            document.body.removeChild(link);
            URL.revokeObjectURL(url);

            toast.success(`${nombreArchivo} descargado correctamente`, { id: toastId });
        } catch (error) {
            console.error("Error al generar PDF:", error);
            toast.error("Error al generar el documento", { id: toastId });
        } finally {
            setIsGenerating(false);
        }
    };

    return {
        generarYDescargar,
        isGenerating
    };
};
