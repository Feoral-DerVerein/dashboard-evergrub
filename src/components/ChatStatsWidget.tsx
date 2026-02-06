// Componente temporal para mostrar estadísticas
import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function ChatStatsWidget() {
    const { user } = useAuth();
    const [stats, setStats] = useState({ userMessages: 0, sessions: 0, loading: true });

    useEffect(() => {
        if (!user) return;

        async function loadStats() {
            try {
                const sessionsQuery = query(
                    collection(db, 'chat_sessions'),
                    where('userId', '==', user.uid)
                );
                const sessionsSnap = await getDocs(sessionsQuery);

                let userMsgCount = 0;

                for (const sessionDoc of sessionsSnap.docs) {
                    const messagesSnap = await getDocs(
                        collection(db, 'chat_sessions', sessionDoc.id, 'messages')
                    );
                    messagesSnap.forEach(msgDoc => {
                        if (msgDoc.data().role === 'user') userMsgCount++;
                    });
                }

                setStats({
                    userMessages: userMsgCount,
                    sessions: sessionsSnap.size,
                    loading: false
                });
            } catch (error) {
                console.error('Error loading stats:', error);
                setStats(prev => ({ ...prev, loading: false }));
            }
        }

        loadStats();
    }, [user]);

    if (!user || stats.loading) return null;

    const estimatedCost = ((stats.userMessages * 0.75) / 1000).toFixed(2);
    const remaining = Math.max(0, 6600 - stats.userMessages);

    return (
        <Card className="w-full max-w-sm">
            <CardHeader>
                <CardTitle className="text-lg">📊 Uso del Chatbot</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                    <span className="text-muted-foreground">Preguntas realizadas:</span>
                    <span className="font-semibold">{stats.userMessages}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-muted-foreground">Sesiones de chat:</span>
                    <span className="font-semibold">{stats.sessions}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-muted-foreground">Costo estimado:</span>
                    <span className="font-semibold">${estimatedCost}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-muted-foreground">Preguntas restantes:</span>
                    <span className="font-semibold text-green-600">~{remaining}</span>
                </div>
                <div className="mt-3 p-2 bg-blue-50 rounded text-xs text-blue-800">
                    💡 Cambia a Gemini para preguntas ilimitadas gratis
                </div>
            </CardContent>
        </Card>
    );
}
