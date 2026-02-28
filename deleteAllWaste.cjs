const admin = require('firebase-admin');
const fs = require('fs');

const serviceAccount = JSON.parse(fs.readFileSync('./python-forecasting-worker/service-account.json', 'utf8'));

if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
}

const db = admin.firestore();

async function deleteOld() {
    console.log('Fetching waste logs...');
    const snapshot = await db.collection('waste_logs').get();
    console.log(`Found ${snapshot.docs.length} entries.`);
    const batch = db.batch();

    // Get today's date in YYYY-MM-DD format
    const today = new Date().toISOString().split('T')[0];
    let deletedCount = 0;

    snapshot.docs.forEach(doc => {
        const data = doc.data();
        // If the date is not today, delete it
        if (data.date !== today) {
            batch.delete(doc.ref);
            deletedCount++;
        }
    });

    if (deletedCount > 0) {
        await batch.commit();
        console.log(`Deleted ${deletedCount} old waste logs.`);
    } else {
        console.log('No old entries to delete.');
    }
}

deleteOld().catch(console.error);
