// Debug script to check if data was injected
// Open browser console (F12) and paste this

console.log('🔍 Checking Test Data Injection...\n');

// 1. Check if user is logged in
import { auth } from '@/lib/firebase';
const currentUser = auth.currentUser;

console.log('1. User Authentication:');
console.log('   Logged in:', !!currentUser);
console.log('   User ID:', currentUser?.uid || 'NOT LOGGED IN');
console.log('   Email:', currentUser?.email || 'N/A');

// 2. Check Firebase collections
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';

if (currentUser) {
    // Check sales
    const salesQuery = query(
        collection(db, 'sales'),
        where('tenant_id', '==', currentUser.uid),
        limit(5)
    );

    getDocs(salesQuery).then(snapshot => {
        console.log('\n2. Sales Data:');
        console.log('   Total sales found:', snapshot.size);
        if (snapshot.size > 0) {
            console.log('   Sample sale:', snapshot.docs[0].data());
        } else {
            console.log('   ❌ NO SALES FOUND');
            console.log('   Possible issues:');
            console.log('   - Data not injected');
            console.log('   - Wrong tenant_id');
            console.log('   - Wrong collection name');
        }
    });

    // Check products
    const productsQuery = query(
        collection(db, 'products'),
        where('tenant_id', '==', currentUser.uid),
        limit(5)
    );

    getDocs(productsQuery).then(snapshot => {
        console.log('\n3. Products Data:');
        console.log('   Total products found:', snapshot.size);
        if (snapshot.size > 0) {
            console.log('   Sample product:', snapshot.docs[0].data());
        } else {
            console.log('   ❌ NO PRODUCTS FOUND');
        }
    });
} else {
    console.log('\n❌ ERROR: User not logged in!');
    console.log('   Please login first at /login');
}

console.log('\n📋 Next Steps:');
console.log('1. If no data found, try injecting again');
console.log('2. Check Test Data Injector page for errors');
console.log('3. Verify you clicked "Inject Complete Dataset"');
