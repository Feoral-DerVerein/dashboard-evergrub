import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

// Inicializar con variables de entorno
if (!getApps().length) {
    initializeApp();
}

const db = getFirestore();

async function countUserMessages(userId) {
    try {
        const sessionsQuery = db.collection('chat_sessions').where('userId', '==', userId);
        const sessionsSnapshot = await sessionsQuery.get();

        console.log(`\n📊 Sesiones encontradas: ${sessionsSnapshot.size}\n`);

        let totalMessages = 0;
        let userMessages = 0;
        let modelMessages = 0;

        for (const sessionDoc of sessionsSnapshot.docs) {
            const messagesRef = sessionDoc.ref.collection('messages');
            const messagesSnapshot = await messagesRef.get();

            messagesSnapshot.forEach(msgDoc => {
                const msg = msgDoc.data();
                totalMessages++;
                if (msg.role === 'user') userMessages++;
                else if (msg.role === 'model') modelMessages++;
            });
        }

        const estimatedCost = ((userMessages * 0.75) / 1000).toFixed(4);
        const remaining = Math.max(0, 6600 - userMessages);
        const percentUsed = ((userMessages / 6600) * 100).toFixed(1);

        console.log('📈 ESTADÍSTICAS DEL CHATBOT - NEGENTROPY AI');
        console.log('═'.repeat(55));
        console.log(`💬 Total de mensajes: ${totalMessages}`);
        console.log(`👤 Preguntas realizadas: ${userMessages}`);
        console.log(`🤖 Respuestas del bot: ${modelMessages}`);
        console.log(`📊 Sesiones de chat: ${sessionsSnapshot.size}`);
        console.log('');
        console.log(`💰 Costo estimado (OpenAI): $${estimatedCost} USD`);
        console.log(`💵 Crédito usado del free tier: ${percentUsed}%`);
        console.log(`✅ Preguntas restantes (~): ${remaining.toLocaleString()}`);
        console.log('═'.repeat(55));
        console.log('💡 Tip: Cambia a Gemini para preguntas ilimitadas gratis\n');

        return { userMessages, modelMessages, totalMessages, sessions: sessionsSnapshot.size };
    } catch (error) {
        console.error('❌ Error:', error.message);
        throw error;
    }
}

const userId = process.argv[2] || 'iiAjjdlcOg7aZLLJYxhg4rI';
countUserMessages(userId)
    .then(() => process.exit(0))
    .catch(err => console.error(err) || process.exit(1));
