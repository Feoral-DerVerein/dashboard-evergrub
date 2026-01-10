// Test script to verify Nixtla configuration
// Run this in browser console after opening http://localhost:8082

console.log('🔍 Testing Nixtla Configuration...\n');

// Check if environment variable is loaded
const apiKey = import.meta.env.VITE_NIXTLA_API_KEY;
console.log('1. API Key present:', !!apiKey);
console.log('   Key preview:', apiKey ? `${apiKey.substring(0, 10)}...` : 'NOT FOUND');

// Import and test service
import { nixtlaService } from '@/services/nixtlaService';

console.log('\n2. Nixtla Service configured:', nixtlaService.isConfigured());

// Test with sample data
const testData = [
    { date: '2026-01-01', value: 100 },
    { date: '2026-01-02', value: 120 },
    { date: '2026-01-03', value: 110 },
    { date: '2026-01-04', value: 130 },
    { date: '2026-01-05', value: 125 },
];

console.log('\n3. Testing forecast with sample data...');
nixtlaService.forecast(testData, 3, 'D')
    .then(forecast => {
        console.log('✅ Forecast successful!');
        console.log('   Predictions:', forecast);
    })
    .catch(error => {
        console.error('❌ Forecast failed:', error.message);
    });

console.log('\n📊 Check results above. If configured correctly, you should see:');
console.log('   - API Key present: true');
console.log('   - Nixtla Service configured: true');
console.log('   - Forecast successful with 3 predictions');
