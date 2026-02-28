import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, deleteDoc, doc } from "firebase/firestore";
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env' });

const firebaseConfig = {
    apiKey: process.env.VITE_FIREBASE_API_KEY,
    authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.VITE_FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function cleanupOldWasteLogs() {
    console.log('Fetching waste_logs...');
    const logsRef = collection(db, 'waste_logs');
    const snap = await getDocs(logsRef);
    let deleted = 0;

    const today = new Date().toISOString().split('T')[0];

    for (const docSnap of snap.docs) {
        const data = docSnap.data();
        if (data.date !== today) {
            console.log(`Deleting waste record from ${data.date} (ID: ${docSnap.id})`);
            await deleteDoc(doc(db, 'waste_logs', docSnap.id));
            deleted++;
        }
    }
    console.log(`Deleted ${deleted} old waste records.`);
    process.exit(0);
}

cleanupOldWasteLogs().catch(console.error);
