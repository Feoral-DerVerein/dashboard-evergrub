import * as dotenv from 'dotenv';
dotenv.config({ path: '.env' });

import { seedLightGBMForecasts } from './src/services/lightgbmSeeder';

seedLightGBMForecasts().then(() => {
    console.log("Seeding complete");
    process.exit(0);
}).catch(console.error);
