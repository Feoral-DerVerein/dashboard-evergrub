// Script para contar mensajes del chatbot
const admin = require('firebase-admin');

// Inicializar Firebase Admin (ya configurado en el proyecto)
const serviceAccount = require('../serviceAccountKey.json');

if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
}

const db = admin.firestore();

async function countUserMessages(userId) {
    try {
        // Obtener todas las sesiones del usuario
        const sessionsRef = db.collection('chat_sessions');
        const sessionsQuery = sessionsRef.where('userId', '==', userId);
        const sessionsSnapshot = await sessionsQuery.get();

        console.log(`📊 Sesiones encontradas: ${sessionsSnapshot.size}`);

        let totalMessages = 0;
        let userMessages = 0;
        let modelMessages = 0;

        for (const sessionDoc of sessionsSnapshot.docs) {
            const messagesRef = sessionDoc.ref.collection('messages');
            const messagesSnapshot = await messagesRef.get();

            messagesSnapshot.forEach(msgDoc => {
                const msg = msgDoc.data();
                totalMessages++;
                if (msg.role === 'user') {
                    userMessages++;
                } else if (msg.role === 'model') {
                    modelMessages++;
                }
            });
        }

        console.log('\n📈 ESTADÍSTICAS DEL CHATBOT:');
        console.log('═'.repeat(50));
        console.log(`💬 Total de mensajes: ${totalMessages}`);
        console.log(`👤 Preguntas del usuario: ${userMessages}`);
        console.log(`🤖 Respuestas del bot: ${modelMessages}`);
        console.log(`💰 Costo estimado ($0.75/1000 msgs): $${((userMessages * 0.75) / 1000).toFixed(2)}`);
        console.log(`📊 Sesiones de chat: ${sessionsSnapshot.size}`);
        console.log('═'.repeat(50));

        return { userMessages, modelMessages, totalMessages, sessions: sessionsSnapshot.size };
    } catch (error) {
        console.error('Error:', error);
        throw error;
    }
}

// Ejecutar con el user ID
const userId = process.argv[2];
if (!userId) {
    console.error('❌ Uso: node count-messages.js <USER_ID>');
    process.exit(1);
}

countUserMessages(userId)
    .then(() => process.exit(0))
    .catch(err => {
        console.error(err);
        process.exit(1);
    });
