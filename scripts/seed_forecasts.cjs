// seed_forecasts.js — runs with: node scripts/seed_forecasts.js
const admin = require('firebase-admin');

// Initialize with application-default credentials
// Using env vars from .env directly
const app = admin.initializeApp({
    credential: admin.credential.applicationDefault(),
    projectId: 'negentropyai',
});

const db = admin.firestore();

const FORECAST_DATA = {
    'Tomates rama': {
        rmse: 3.20,
        historical: [
            { date_str: '2025-11-17', value: 22 }, { date_str: '2025-11-24', value: 25 },
            { date_str: '2025-12-01', value: 20 }, { date_str: '2025-12-08', value: 23 },
            { date_str: '2025-12-15', value: 27 }, { date_str: '2025-12-22', value: 30 },
            { date_str: '2025-12-29', value: 18 }, { date_str: '2026-01-05', value: 21 },
            { date_str: '2026-01-12', value: 24 }, { date_str: '2026-01-19', value: 26 },
            { date_str: '2026-01-26', value: 28 }, { date_str: '2026-02-02', value: 23 },
            { date_str: '2026-02-09', value: 25 }, { date_str: '2026-02-14', value: 29 }
        ],
        forecast: [
            { date_str: '2026-02-15', Ventas_Pred: 27.1 }, { date_str: '2026-02-16', Ventas_Pred: 24.8 },
            { date_str: '2026-02-17', Ventas_Pred: 26.3 }, { date_str: '2026-02-18', Ventas_Pred: 28.0 },
            { date_str: '2026-02-19', Ventas_Pred: 25.5 }, { date_str: '2026-02-20', Ventas_Pred: 22.1 },
            { date_str: '2026-02-21', Ventas_Pred: 27.4 }, { date_str: '2026-02-22', Ventas_Pred: 29.2 },
            { date_str: '2026-02-23', Ventas_Pred: 26.8 }, { date_str: '2026-02-24', Ventas_Pred: 25.0 },
            { date_str: '2026-02-25', Ventas_Pred: 28.1 }, { date_str: '2026-02-26', Ventas_Pred: 27.6 },
            { date_str: '2026-02-27', Ventas_Pred: 24.3 }, { date_str: '2026-02-28', Ventas_Pred: 29.8 }
        ]
    },
    'Fresas bandeja': {
        rmse: 4.10,
        historical: [
            { date_str: '2025-11-17', value: 18 }, { date_str: '2025-11-24', value: 15 },
            { date_str: '2025-12-01', value: 20 }, { date_str: '2025-12-08', value: 22 },
            { date_str: '2025-12-15', value: 19 }, { date_str: '2025-12-22', value: 25 },
            { date_str: '2025-12-29', value: 17 }, { date_str: '2026-01-05', value: 21 },
            { date_str: '2026-01-12', value: 23 }, { date_str: '2026-01-19', value: 20 },
            { date_str: '2026-01-26', value: 22 }, { date_str: '2026-02-02', value: 24 },
            { date_str: '2026-02-09', value: 26 }, { date_str: '2026-02-14', value: 30 }
        ],
        forecast: [
            { date_str: '2026-02-15', Ventas_Pred: 28.4 }, { date_str: '2026-02-16', Ventas_Pred: 25.1 },
            { date_str: '2026-02-17', Ventas_Pred: 27.8 }, { date_str: '2026-02-18', Ventas_Pred: 29.3 },
            { date_str: '2026-02-19', Ventas_Pred: 26.2 }, { date_str: '2026-02-20', Ventas_Pred: 23.5 },
            { date_str: '2026-02-21', Ventas_Pred: 28.9 }, { date_str: '2026-02-22', Ventas_Pred: 30.1 },
            { date_str: '2026-02-23', Ventas_Pred: 27.4 }, { date_str: '2026-02-24', Ventas_Pred: 25.8 },
            { date_str: '2026-02-25', Ventas_Pred: 29.5 }, { date_str: '2026-02-26', Ventas_Pred: 28.3 },
            { date_str: '2026-02-27', Ventas_Pred: 26.0 }, { date_str: '2026-02-28', Ventas_Pred: 31.2 }
        ]
    },
    'Yogur natural 500g': {
        rmse: 4.50,
        historical: [
            { date_str: '2025-11-17', value: 37 }, { date_str: '2025-11-24', value: 40 },
            { date_str: '2025-12-01', value: 28 }, { date_str: '2025-12-08', value: 36 },
            { date_str: '2025-12-15', value: 35 }, { date_str: '2025-12-22', value: 32 },
            { date_str: '2025-12-29', value: 39 }, { date_str: '2026-01-05', value: 31 },
            { date_str: '2026-01-12', value: 36 }, { date_str: '2026-01-19', value: 35 },
            { date_str: '2026-01-26', value: 44 }, { date_str: '2026-02-02', value: 41 },
            { date_str: '2026-02-09', value: 39 }, { date_str: '2026-02-14', value: 54 }
        ],
        forecast: [
            { date_str: '2026-02-15', Ventas_Pred: 49.3 }, { date_str: '2026-02-16', Ventas_Pred: 43.7 },
            { date_str: '2026-02-17', Ventas_Pred: 47.9 }, { date_str: '2026-02-18', Ventas_Pred: 47.6 },
            { date_str: '2026-02-19', Ventas_Pred: 47.7 }, { date_str: '2026-02-20', Ventas_Pred: 43.8 },
            { date_str: '2026-02-21', Ventas_Pred: 49.2 }, { date_str: '2026-02-22', Ventas_Pred: 48.0 },
            { date_str: '2026-02-23', Ventas_Pred: 44.1 }, { date_str: '2026-02-24', Ventas_Pred: 48.5 },
            { date_str: '2026-02-25', Ventas_Pred: 48.2 }, { date_str: '2026-02-26', Ventas_Pred: 48.3 },
            { date_str: '2026-02-27', Ventas_Pred: 44.1 }, { date_str: '2026-02-28', Ventas_Pred: 49.2 }
        ]
    },
    'Leche entera 1L': {
        rmse: 10.29,
        historical: [
            { date_str: '2025-11-17', value: 51 }, { date_str: '2025-11-24', value: 52 },
            { date_str: '2025-12-01', value: 49 }, { date_str: '2025-12-08', value: 51 },
            { date_str: '2025-12-15', value: 61 }, { date_str: '2025-12-22', value: 69 },
            { date_str: '2025-12-29', value: 44 }, { date_str: '2026-01-05', value: 43 },
            { date_str: '2026-01-12', value: 43 }, { date_str: '2026-01-19', value: 55 },
            { date_str: '2026-01-26', value: 46 }, { date_str: '2026-02-02', value: 69 },
            { date_str: '2026-02-09', value: 56 }, { date_str: '2026-02-14', value: 88 }
        ],
        forecast: [
            { date_str: '2026-02-15', Ventas_Pred: 66.9 }, { date_str: '2026-02-16', Ventas_Pred: 62.8 },
            { date_str: '2026-02-17', Ventas_Pred: 62.7 }, { date_str: '2026-02-18', Ventas_Pred: 63.5 },
            { date_str: '2026-02-19', Ventas_Pred: 63.6 }, { date_str: '2026-02-20', Ventas_Pred: 63.6 },
            { date_str: '2026-02-21', Ventas_Pred: 66.4 }, { date_str: '2026-02-22', Ventas_Pred: 66.9 },
            { date_str: '2026-02-23', Ventas_Pred: 63.4 }, { date_str: '2026-02-24', Ventas_Pred: 63.3 },
            { date_str: '2026-02-25', Ventas_Pred: 64.1 }, { date_str: '2026-02-26', Ventas_Pred: 64.2 },
            { date_str: '2026-02-27', Ventas_Pred: 64.2 }, { date_str: '2026-02-28', Ventas_Pred: 65.9 }
        ]
    },
    'Queso fresco 250g': {
        rmse: 4.01,
        historical: [
            { date_str: '2025-11-17', value: 17 }, { date_str: '2025-11-24', value: 15 },
            { date_str: '2025-12-01', value: 16 }, { date_str: '2025-12-08', value: 17 },
            { date_str: '2025-12-15', value: 17 }, { date_str: '2025-12-22', value: 18 },
            { date_str: '2025-12-29', value: 18 }, { date_str: '2026-01-05', value: 18 },
            { date_str: '2026-01-12', value: 10 }, { date_str: '2026-01-19', value: 19 },
            { date_str: '2026-01-26', value: 13 }, { date_str: '2026-02-02', value: 14 },
            { date_str: '2026-02-09', value: 16 }, { date_str: '2026-02-14', value: 19 }
        ],
        forecast: [
            { date_str: '2026-02-15', Ventas_Pred: 17.5 }, { date_str: '2026-02-16', Ventas_Pred: 16.6 },
            { date_str: '2026-02-17', Ventas_Pred: 16.1 }, { date_str: '2026-02-18', Ventas_Pred: 16.5 },
            { date_str: '2026-02-19', Ventas_Pred: 16.7 }, { date_str: '2026-02-20', Ventas_Pred: 15.8 },
            { date_str: '2026-02-21', Ventas_Pred: 17.4 }, { date_str: '2026-02-22', Ventas_Pred: 16.8 },
            { date_str: '2026-02-23', Ventas_Pred: 16.0 }, { date_str: '2026-02-24', Ventas_Pred: 15.5 },
            { date_str: '2026-02-25', Ventas_Pred: 16.2 }, { date_str: '2026-02-26', Ventas_Pred: 16.2 },
            { date_str: '2026-02-27', Ventas_Pred: 15.7 }, { date_str: '2026-02-28', Ventas_Pred: 17.3 }
        ]
    },
    'Kefir de vaca 500ml': {
        rmse: 3.77,
        historical: [
            { date_str: '2025-11-17', value: 16 }, { date_str: '2025-11-24', value: 9 },
            { date_str: '2025-12-01', value: 21 }, { date_str: '2025-12-08', value: 11 },
            { date_str: '2025-12-15', value: 17 }, { date_str: '2025-12-22', value: 16 },
            { date_str: '2025-12-29', value: 20 }, { date_str: '2026-01-05', value: 17 },
            { date_str: '2026-01-12', value: 23 }, { date_str: '2026-01-19', value: 17 },
            { date_str: '2026-01-26', value: 17 }, { date_str: '2026-02-02', value: 16 },
            { date_str: '2026-02-09', value: 23 }, { date_str: '2026-02-14', value: 25 }
        ],
        forecast: [
            { date_str: '2026-02-15', Ventas_Pred: 24.8 }, { date_str: '2026-02-16', Ventas_Pred: 20.3 },
            { date_str: '2026-02-17', Ventas_Pred: 25.5 }, { date_str: '2026-02-18', Ventas_Pred: 25.8 },
            { date_str: '2026-02-19', Ventas_Pred: 21.9 }, { date_str: '2026-02-20', Ventas_Pred: 20.2 },
            { date_str: '2026-02-21', Ventas_Pred: 26.5 }, { date_str: '2026-02-22', Ventas_Pred: 25.8 },
            { date_str: '2026-02-23', Ventas_Pred: 20.0 }, { date_str: '2026-02-24', Ventas_Pred: 26.3 },
            { date_str: '2026-02-25', Ventas_Pred: 25.6 }, { date_str: '2026-02-26', Ventas_Pred: 20.0 },
            { date_str: '2026-02-27', Ventas_Pred: 18.4 }, { date_str: '2026-02-28', Ventas_Pred: 27.0 }
        ]
    }
};

async function main() {
    const payload = {
        updated_at: new Date().toISOString(),
        products: FORECAST_DATA,
        summary: `Daily forecast for ${Object.keys(FORECAST_DATA).length} products.`
    };

    await db.collection('lightgbm_forecasts').doc('demo-user').set(payload);
    console.log('✅ LightGBM forecasts seeded! Products:', Object.keys(FORECAST_DATA).join(', '));
    process.exit(0);
}

main().catch(e => { console.error('❌ Error:', e.message); process.exit(1); });
