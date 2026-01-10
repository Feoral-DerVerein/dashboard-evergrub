/**
 * Manual Data Injection Script
 * Run this directly in browser console to inject test sales data
 */

import { db, auth } from '@/lib/firebase';
import { collection, addDoc } from 'firebase/firestore';

async function injectManualSalesData() {
    const user = auth.currentUser;

    if (!user) {
        console.error('❌ No user logged in! Please login first.');
        return;
    }

    console.log('🚀 Starting manual data injection...');
    console.log('User ID:', user.uid);

    const salesData = [];
    const now = new Date();

    // Generate 30 days of sales data
    for (let i = 0; i < 30; i++) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);

        // 2-5 sales per day
        const salesPerDay = Math.floor(Math.random() * 4) + 2;

        for (let j = 0; j < salesPerDay; j++) {
            const sale = {
                tenant_id: user.uid,
                sale_date: date.toISOString(),
                created_at: date.toISOString(),
                total_price: Math.floor(Math.random() * 100) + 20, // $20-$120
                amount: Math.floor(Math.random() * 100) + 20,
                products: [
                    {
                        name: 'Product ' + Math.floor(Math.random() * 10),
                        quantity: Math.floor(Math.random() * 5) + 1,
                        price: Math.floor(Math.random() * 30) + 10
                    }
                ],
                payment_method: 'credit_card',
                status: 'completed'
            };

            salesData.push(sale);
        }
    }

    console.log(`📊 Generated ${salesData.length} sales records`);

    // Insert into Firestore
    let successCount = 0;
    const salesCollection = collection(db, 'sales');

    for (const sale of salesData) {
        try {
            await addDoc(salesCollection, sale);
            successCount++;
            if (successCount % 10 === 0) {
                console.log(`   Inserted ${successCount}/${salesData.length}...`);
            }
        } catch (error) {
            console.error('Error inserting sale:', error);
        }
    }

    console.log(`✅ Successfully inserted ${successCount} sales!`);
    console.log('🔄 Now reload the dashboard to see the data.');

    return { success: true, count: successCount };
}

// Run the injection
injectManualSalesData();
