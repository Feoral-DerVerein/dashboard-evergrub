/**
 * Diagnostic Script: TimesFM Forecast Data Verification
 * 
 * This script checks if the Firestore 'forecasts' collection has real data.
 * 
 * HOW TO RUN:
 * 1. Make sure the dev server is running (npm run dev)
 * 2. Open http://localhost:8082
 * 3. Open browser console (F12)
 * 4. Copy-paste this entire script into the console
 * 5. Check the output
 */

(async () => {
    console.log('🔍 ====== TimesFM Forecast Data Diagnostic ======');

    try {
        // Import Firebase
        const { db } = await import('/src/lib/firebase.ts');
        const { collection, query, where, getDocs, limit } = await import('firebase/firestore');
        const { auth } = await import('/src/lib/firebase.ts');

        const user = auth.currentUser;

        if (!user) {
            console.error('❌ No user logged in. Please log in first.');
            return;
        }

        console.log(`✅ Logged in as: ${user.email || user.uid}`);
        console.log(`📍 Checking forecasts collection...`);

        // Check 1: Any forecasts at all?
        const allForecastsQuery = query(collection(db, 'forecasts'), limit(10));
        const allSnapshot = await getDocs(allForecastsQuery);

        console.log(`\n📊 GLOBAL CHECK:`);
        console.log(`   Total forecast documents in DB: ${allSnapshot.size}`);

        if (allSnapshot.empty) {
            console.error('❌ CRITICAL: No forecast data exists in Firestore at all!');
            console.log('\n💡 SOLUTION:');
            console.log('   1. Run the Cloud Function "nightly-forecast" manually');
            console.log('   2. Or run the Python forecasting worker');
            console.log('   3. Or populate sample data for testing');
            return;
        }

        console.log('\n📋 Sample forecast documents:');
        allSnapshot.docs.forEach((doc, index) => {
            const data = doc.data();
            console.log(`   [${index + 1}] ID: ${doc.id}`);
            console.log(`       tenant_id: ${data.tenant_id || 'MISSING'}`);
            console.log(`       product_name: ${data.product_name || data.name || 'MISSING'}`);
            console.log(`       predictions: ${data.predictions?.length || 0} points`);
            console.log(`       generated_at: ${data.generated_at?.toDate?.() || 'N/A'}`);
        });

        // Check 2: Forecasts for THIS user?
        const userForecastsQuery = query(
            collection(db, 'forecasts'),
            where('tenant_id', '==', user.uid)
        );
        const userSnapshot = await getDocs(userForecastsQuery);

        console.log(`\n👤 USER-SPECIFIC CHECK:`);
        console.log(`   Forecasts for ${user.email}: ${userSnapshot.size}`);

        if (userSnapshot.empty) {
            console.warn('⚠️ WARNING: No forecasts found for THIS user!');
            console.log('\n💡 POSSIBLE CAUSES:');
            console.log('   1. Cloud Function ran for a different tenant_id');
            console.log('   2. User is new and no forecast has been generated yet');
            console.log('   3. tenant_id field is missing or incorrect in forecast docs');

            console.log('\n🔧 WORKAROUND for TESTING:');
            console.log('   You can manually update a forecast document to use your tenant_id:');
            console.log(`   tenant_id: "${user.uid}"`);
        } else {
            console.log('✅ User has forecast data!');
            userSnapshot.docs.forEach((doc, index) => {
                const data = doc.data();
                console.log(`\n   [${index + 1}] ${data.product_name || data.name}`);
                console.log(`       Forecast points: ${data.predictions?.length || 0}`);
                if (data.predictions && data.predictions.length > 0) {
                    const firstPoint = data.predictions[0];
                    console.log(`       First prediction:`);
                    console.log(`         Date: ${firstPoint.date}`);
                    console.log(`         Predicted Units: ${firstPoint.predicted_units}`);
                    console.log(`         Confidence: ${firstPoint.confidence_level || 'N/A'}`);
                }
            });
        }

        // Check 3: Test the timesFmService
        console.log(`\n🔧 TESTING timesFmService...`);
        const { timesFmService } = await import('/src/services/timesFmService.ts');

        const allForecasts = await timesFmService.getAllProductForecasts(7);
        console.log(`   Service returned forecasts for ${allForecasts.length} products`);

        if (allForecasts.length === 0) {
            console.error('❌ timesFmService.getAllProductForecasts() returned EMPTY!');
        } else {
            console.log('✅ Service is working!');
            allForecasts.slice(0, 3).forEach(item => {
                console.log(`   - ${item.productName}: ${item.forecast.length} forecast points`);
            });
        }

        // Final verdict
        console.log(`\n\n🎯 ====== DIAGNOSTIC SUMMARY ======`);

        if (allSnapshot.empty) {
            console.log('❌ STATUS: NO FORECAST DATA AT ALL');
            console.log('   Action: Generate forecasts first');
        } else if (userSnapshot.empty) {
            console.log('⚠️ STATUS: DATA EXISTS BUT NOT FOR THIS USER');
            console.log('   Action: Check tenant_id configuration');
        } else {
            console.log('✅ STATUS: FORECAST DATA IS AVAILABLE');
            console.log(`   ${userSnapshot.size} products have forecasts`);
            console.log('   Dashboard should display real predictions');
        }

    } catch (error) {
        console.error('❌ Diagnostic script error:', error);
        console.log('\n💡 Make sure you are running this from the browser console');
        console.log('   while on http://localhost:8082');
    }
})();
