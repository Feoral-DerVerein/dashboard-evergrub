/**
 * Migration Script: Remove "Sección" prefix from operational task locations
 * Run this once to clean up existing data in Firestore
 */

import { db } from '@/lib/firebase';
import { collection, getDocs, updateDoc, doc } from 'firebase/firestore';

async function migrateTaskLocations() {
    console.log('🔄 Starting migration: Removing "Sección" from task locations...');

    try {
        const tasksRef = collection(db, 'operational_tasks');
        const snapshot = await getDocs(tasksRef);

        let updatedCount = 0;
        let skippedCount = 0;

        for (const taskDoc of snapshot.docs) {
            const task = taskDoc.data();

            if (task.location && task.location.includes('Sección')) {
                // Remove "Sección " (with space) from location
                const cleanLocation = task.location.replace(/Sección\s*/gi, '');

                await updateDoc(doc(db, 'operational_tasks', taskDoc.id), {
                    location: cleanLocation
                });

                console.log(`✅ Updated: "${task.location}" → "${cleanLocation}"`);
                updatedCount++;
            } else {
                skippedCount++;
            }
        }

        console.log(`\n✨ Migration complete!`);
        console.log(`   Updated: ${updatedCount} tasks`);
        console.log(`   Skipped: ${skippedCount} tasks`);

    } catch (error) {
        console.error('❌ Migration failed:', error);
        throw error;
    }
}

// Export for use in console or separate script
export { migrateTaskLocations };

// Auto-run if executed directly
if (typeof window !== 'undefined') {
    console.log('📝 Migration script loaded. Call migrateTaskLocations() to run.');
}
