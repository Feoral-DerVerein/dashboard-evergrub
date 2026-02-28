import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, deleteDoc, query, where, doc } from "firebase/firestore";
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

const TARGETS = ['Sal de Mesa', 'Manzanas Rojas', 'Leche Entera', 'Frijoles Negros', 'Pollo Entero'];

async function cleanup() {
  console.log('Buscando mocks...');
  const productsRef = collection(db, 'products');
  const snap = await getDocs(productsRef);
  let deleted = 0;
  for (const docSnap of snap.docs) {
      const data = docSnap.data();
      const name = data.name || data.product_name;
      if (TARGETS.includes(name)) {
          console.log(`Borrando ${name} (ID: ${docSnap.id})`);
          await deleteDoc(doc(db, 'products', docSnap.id));
          deleted++;
      }
  }
  console.log(`Borrados ${deleted} productos de prueba obsoletos.`);
  process.exit(0);
}

cleanup().catch(console.error);
