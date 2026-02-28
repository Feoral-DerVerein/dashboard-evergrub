import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, deleteDoc, doc } from 'firebase/firestore';
import dotenv from 'dotenv';
dotenv.config();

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

async function deleteAll() {
    console.log('Fetching waste entries...');
    const snapshot = await getDocs(collection(db, 'waste_entries'));
    console.log(`Found ${snapshot.docs.length} entries.`);
    for (const d of snapshot.docs) {
        await deleteDoc(doc(db, 'waste_entries', d.id));
    }
    console.log('All waste entries deleted.');
}

deleteAll().catch(console.error);
