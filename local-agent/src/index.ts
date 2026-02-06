import fs from 'fs';
import path from 'path';
import sqlite3 from 'sqlite3';
import axios from 'axios';
import cron from 'node-cron';
import chalk from 'chalk';
import { fileURLToPath } from 'url';

// Utilities for ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuration
const CONFIG_PATH = path.join(process.cwd(), 'config.json');
const DEFAULT_CONFIG = {
    apiKey: "YOUR_API_KEY_HERE",
    apiUrl: "http://localhost:3001/message", // Pointing to local MCP for testing, or Cloud Function
    storeId: "STORE_001",
    syncInterval: "*/1 * * * *", // Every minute
    dbPath: "legacy_pos.db"
};

interface SaleRecord {
    id: number;
    timestamp: string;
    total: number;
    items_json: string;
    synced: number;
}

// Logger
const log = {
    info: (msg: string) => console.log(chalk.blue(`[INFO] ${new Date().toISOString()} - ${msg}`)),
    success: (msg: string) => console.log(chalk.green(`[SUCCESS] ${new Date().toISOString()} - ${msg}`)),
    error: (msg: string) => console.log(chalk.red(`[ERROR] ${new Date().toISOString()} - ${msg}`)),
    warn: (msg: string) => console.log(chalk.yellow(`[WARN] ${new Date().toISOString()} - ${msg}`))
};

async function loadConfig() {
    if (!fs.existsSync(CONFIG_PATH)) {
        log.warn("Config file not found. Creating default config.json");
        fs.writeFileSync(CONFIG_PATH, JSON.stringify(DEFAULT_CONFIG, null, 2));
        return DEFAULT_CONFIG;
    }
    return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'));
}

async function initMockDatabase(dbPath: string): Promise<sqlite3.Database> {
    return new Promise((resolve, reject) => {
        const db = new sqlite3.Database(dbPath, (err) => {
            if (err) reject(err);
            else {
                log.info(`Connected to Legacy Database: ${dbPath}`);

                // Create table if not exists (Simulating an existing legacy DB)
                db.run(`CREATE TABLE IF NOT EXISTS sales (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
                    total REAL,
                    items_json TEXT,
                    synced INTEGER DEFAULT 0
                )`, (err) => {
                    if (err) reject(err);
                    else resolve(db);
                });
            }
        });
    });
}

// Simulate sales happening in the legacy system
function simulateLegacySale(db: sqlite3.Database) {
    const items = [
        { name: "Vintage Wine", price: 45.00 },
        { name: "Steak Tartare", price: 22.50 },
        { name: "Tiramisu", price: 8.00 },
        { name: "Espresso", price: 2.50 }
    ];

    // Random selection
    const selectedItems = items.filter(() => Math.random() > 0.5);
    if (selectedItems.length === 0) selectedItems.push(items[0]);

    const total = selectedItems.reduce((acc, item) => acc + item.price, 0);
    const itemsJson = JSON.stringify(selectedItems);

    const stmt = db.prepare("INSERT INTO sales (total, items_json) VALUES (?, ?)");
    stmt.run(total, itemsJson, (err: Error | null) => {
        if (err) log.error(`Failed to simulate sale: ${err.message}`);
        else log.info(`[SIMULATION] New sale recorded in Legacy DB: $${total.toFixed(2)}`);
    });
    stmt.finalize();
}

async function syncSales(db: sqlite3.Database, config: any) {
    log.info("Checking for unsynced sales...");

    db.all("SELECT * FROM sales WHERE synced = 0 LIMIT 10", async (err, rows: SaleRecord[]) => {
        if (err) {
            log.error(`DB Error: ${err.message}`);
            return;
        }

        if (rows.length === 0) {
            log.info("No new sales to sync.");
            return;
        }

        log.info(`Found ${rows.length} unsynced sales. Uploading...`);

        // Transform for API
        const payload = {
            store_id: config.storeId,
            sales: rows.map(r => ({
                legacy_id: r.id,
                date: r.timestamp,
                total: r.total,
                items: JSON.parse(r.items_json)
            }))
        };

        try {
            // Real upload to Cloud Function
            const response = await axios.post(config.apiUrl, payload, { headers: { 'Authorization': config.apiKey } });

            if (response.status === 200) {
                log.success(`Successfully uploaded batch of ${rows.length} sales to Negentropy Cloud.`);
            } else {
                throw new Error(`Server responded with ${response.status}`);
            }

            // Mark as synced
            const ids = rows.map(r => r.id).join(',');
            db.run(`UPDATE sales SET synced = 1 WHERE id IN (${ids})`, (err) => {
                if (err) log.error("Failed to update sync status");
                else log.info("Marked records as synced in local DB.");
            });

        } catch (error: any) {
            log.error(`Upload failed: ${error.message}`);
        }
    });
}

async function main() {
    console.log(chalk.bold.cyan("\n=== NEGENTROPY LOCAL AGENT (LEGACY POS) ===\n"));

    const config = await loadConfig();
    const db = await initMockDatabase(config.dbPath);

    // Schedule Sync
    log.info(`Starting sync scheduler: ${config.syncInterval}`);
    cron.schedule(config.syncInterval, () => {
        syncSales(db, config);
    });

    // Simulate activity (random sales every 10 seconds)
    log.info("Starting legacy POS activity simulation...");
    setInterval(() => {
        simulateLegacySale(db);
    }, 10000);

    // Initial sync check
    syncSales(db, config);
}

main().catch(err => {
    log.error(`Fatal error: ${err}`);
});
