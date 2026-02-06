/**
 * Script to create/sync user profile in Firestore
 * This ensures the user from Firebase Auth has a corresponding profile document
 */

import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';

// Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyBXBv2ZSiSJyFhz8Bl6UCZAD7FXGjk-oMM",
    authDomain: "negentropyai.firebaseapp.com",
    projectId: "negentropyai",
    storageBucket: "negentropyai.firebasestorage.app",
    messagingSenderId: "911931944062",
    appId: "1:911931944062:web:a8b2ca821c9efca0313c2f"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// Your credentials
const EMAIL = 'fe@gmail.com';
const PASSWORD = 'fe123456';

/**
 * Create or update user profile in Firestore
 */
async function syncUserProfile() {
    try {
        console.log('🔐 Signing in...');
        const userCredential = await signInWithEmailAndPassword(auth, EMAIL, PASSWORD);
        const user = userCredential.user;

        console.log('✅ Signed in successfully');
        console.log('👤 User ID (tenant_id):', user.uid);
        console.log('📧 Email:', user.email);

        // Check if profile exists
        const profileRef = doc(db, 'profiles', user.uid);
        const profileSnap = await getDoc(profileRef);

        if (profileSnap.exists()) {
            console.log('\n✅ Profile already exists in Firestore');
            console.log('📄 Current data:', profileSnap.data());
            console.log('\n💡 No action needed - profile is already synced');
        } else {
            console.log('\n⚠️  Profile NOT found in Firestore');
            console.log('🔨 Creating new profile document...\n');

            // Create profile document
            const profileData = {
                email: user.email,
                tenant_id: user.uid,
                created_at: serverTimestamp(),
                store_name: 'Tienda Demo',
                subscription_tier: 'free',
                onboarding_completed: true,
                settings: {
                    currency: 'EUR',
                    timezone: 'Europe/Madrid',
                    language: 'es'
                }
            };

            await setDoc(profileRef, profileData);

            console.log('✅ Profile created successfully!');
            console.log('📄 Profile data:', profileData);
        }

        console.log('\n🎉 User sync complete!');
        console.log('\n📋 Summary:');
        console.log('   - Tenant ID:', user.uid);
        console.log('   - Email:', user.email);
        console.log('   - Profile exists in Firestore: ✅');
        console.log('\n💡 You can now use this tenant_id in your data:');
        console.log(`   tenant_id: "${user.uid}"`);

    } catch (error) {
        console.error('❌ Error:', error.message || error);
    } finally {
        process.exit(0);
    }
}

// Run the script
syncUserProfile();
