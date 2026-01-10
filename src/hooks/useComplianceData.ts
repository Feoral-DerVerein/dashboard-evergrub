import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { wasteService, WasteRecord } from '@/services/wasteService';
import { trainingService, TrainingRecord } from '@/services/trainingService';
import { toast } from 'sonner';

export function useComplianceData() {
    const { user } = useAuth();
    const [wasteRecords, setWasteRecords] = useState<WasteRecord[]>([]);
    const [trainingRecords, setTrainingRecords] = useState<TrainingRecord[]>([]);
    const [loading, setLoading] = useState(true);

    // Load data on mount
    useEffect(() => {
        if (user?.uid) {
            loadData();
        }
    }, [user?.uid]);

    const loadData = async () => {
        if (!user?.uid) return;

        setLoading(true);
        try {
            const [waste, training] = await Promise.all([
                wasteService.getWasteRecords(user.uid),
                trainingService.getTrainingRecords(user.uid),
            ]);

            setWasteRecords(waste);
            setTrainingRecords(training);
        } catch (error) {
            console.error('Error loading compliance data:', error);
            toast.error('Error al cargar datos de cumplimiento');
        } finally {
            setLoading(false);
        }
    };

    // Waste methods
    const addWasteRecord = async (record: Omit<WasteRecord, 'id'>) => {
        if (!user?.uid) return;

        try {
            await wasteService.createWasteRecord(user.uid, record);
            await loadData(); // Refresh
            toast.success('Registro de residuos guardado');
        } catch (error) {
            console.error('Error adding waste record:', error);
            toast.error('Error al guardar registro');
            throw error;
        }
    };

    // Training methods
    const addTrainingRecord = async (record: Omit<TrainingRecord, 'id'>) => {
        if (!user?.uid) return;

        try {
            await trainingService.createTrainingRecord(user.uid, record);
            await loadData(); // Refresh
            toast.success('Sesión de formación registrada');
        } catch (error) {
            console.error('Error adding training record:', error);
            toast.error('Error al registrar formación');
            throw error;
        }
    };

    const updateTrainingEvidence = async (recordId: string, evidenceUrl: string) => {
        if (!user?.uid) return;

        try {
            await trainingService.updateTrainingRecord(user.uid, recordId, { evidence_url: evidenceUrl });
            await loadData(); // Refresh
            toast.success('Evidencia actualizada');
        } catch (error) {
            console.error('Error updating evidence:', error);
            toast.error('Error al actualizar evidencia');
        }
    };

    return {
        wasteRecords,
        trainingRecords,
        loading,
        addWasteRecord,
        addTrainingRecord,
        updateTrainingEvidence,
        refresh: loadData,
    };
}
