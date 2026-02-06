
import pandas as pd
import numpy as np
import random
import os
from datetime import datetime, timedelta

# --- Configuration ---
NUM_SKUS = 300
HORIZON_DAYS = 270
START_DATE = datetime.now() - timedelta(days=HORIZON_DAYS)
STORE_ID = "STORE_001"
OUTPUT_DIR = "generated_timefm_data"

# Categories & Settings
CATEGORIES = {
    "fresh": {"count": 100, "expiry_days_min": 2, "expiry_days_max": 5, "volatility": 1.2},
    "chilled": {"count": 100, "expiry_days_min": 12, "expiry_days_max": 25, "volatility": 0.5},
    "dry": {"count": 100, "expiry_days_min": 180, "expiry_days_max": 365, "volatility": 0.2}
}

ROTATION_PROFILES = {
    "high": {"prob": 0.2, "sales_min": 40, "sales_max": 120, "cv": 0.2},
    "mid": {"prob": 0.5, "sales_min": 10, "sales_max": 40, "cv": 0.5},
    "low": {"prob": 0.3, "sales_min": 0, "sales_max": 8, "cv": 1.5}
}

# --- 1. Generate SKUs ---
print("Generating SKUs...")
skus = []
sku_counter = 1

for cat, settings in CATEGORIES.items():
    for _ in range(settings["count"]):
        # Assign Rotation Profile
        rand_val = random.random()
        if rand_val < ROTATION_PROFILES["high"]["prob"]:
            profile = "high"
        elif rand_val < ROTATION_PROFILES["high"]["prob"] + ROTATION_PROFILES["mid"]["prob"]:
            profile = "mid"
        else:
            profile = "low"
        
        sku = {
            "sku_id": f"SKU_{cat.upper()}_{sku_counter:03d}",
            "category": cat,
            "profile": profile,
            "base_price": round(random.uniform(1.0, 20.0), 2),
            "expiry_min": settings["expiry_days_min"],
            "expiry_max": settings["expiry_days_max"],
            "volatility": settings["volatility"]
        }
        skus.append(sku)
        sku_counter += 1

df_skus = pd.DataFrame(skus)

# --- 2. Generate Calendar ---
print("Generating Calendar...")
dates = [START_DATE + timedelta(days=i) for i in range(HORIZON_DAYS)]
calendar_data = []

for d in dates:
    is_weekend = d.weekday() >= 5
    # Simple holiday logic (approximate for demo)
    is_holiday = (d.month == 12 and d.day == 25) or (d.month == 1 and d.day == 1)
    
    calendar_data.append({
        "date": d.strftime("%Y-%m-%d"),
        "datetime": d,
        "day_of_week": d.weekday(),
        "is_weekend": is_weekend,
        "is_holiday": is_holiday,
        "month": d.month,
        "weekly_cycle_factor": 1.5 if is_weekend else 0.9  # Simple weekly seasonality
    })

df_calendar = pd.DataFrame(calendar_data)

# --- 3. Simulation Loop (Sales, Inventory, Expiry) ---
print("Running Simulation Loop (This may take a moment)...")

sales_rows = []
inventory_rows = []
expiry_rows = []
promotion_rows = []

# Stockout targets
STOCKOUT_TARGETS = {"high": 0.02, "low": 0.08, "mid": 0.04}

for _, sku in df_skus.iterrows():
    sku_id = sku["sku_id"]
    profile = ROTATION_PROFILES[sku["profile"]]
    
    # State tracking
    stock_on_hand = 0
    active_lots = [] # List of dicts: {lot_id, quantity, expiry_date}
    lot_counter = 0
    
    # Calculate baseline daily demand for this SKU
    avg_sales = (profile["sales_min"] + profile["sales_max"]) / 2
    
    for _, day in df_calendar.iterrows():
        current_date = day["datetime"]
        date_str = day["date"]
        
        # --- A. Check Expiry (Start of Day) ---
        expired_today = 0
        new_active_lots = []
        lots_expiring_soon = []
        
        for lot in active_lots:
            if lot["expiry_date"] < current_date:
                # Expired!
                expired_today += lot["quantity"]
                # Log waste event? (User asked for inventory_daily stock_out, could split waste/sales)
                # For `inventory_daily`, we'll lump sales+waste into stock_out or just track balance
            else:
                new_active_lots.append(lot)
                days_to_expiry = (lot["expiry_date"] - current_date).days
                if days_to_expiry <= 2:
                    lots_expiring_soon.append(lot)
        
        active_lots = new_active_lots
        stock_on_hand = sum(lot["quantity"] for lot in active_lots)
        
        # --- B. Promo / Markdown Logic ---
        is_promo = False
        discount = 0.0
        demand_multiplier = 1.0
        
        if lots_expiring_soon and sku["category"] in ["fresh", "chilled"]:
             # Trigger Markdown
             is_promo = True
             discount = 0.30
             demand_multiplier = 1.4 # Lift
             
             promotion_rows.append({
                 "sku_id": sku_id,
                 "start_date": date_str,
                 "end_date": date_str,
                 "promo_type": "markdown",
                 "discount_percentage": discount
             })
        
        # --- C. Replenishment (Received at start of day) ---
        # Very simple policy: If stock is low, order enough for X days
        target_days = 7 if sku["category"] == "fresh" else 14
        reorder_point = avg_sales * 2 # Reduced safety stock to force stockouts occasionally
        
        stock_in = 0
        if stock_on_hand < reorder_point:
             # Chance to NOT order to simulate operational failure/stockouts
             if random.random() > STOCKOUT_TARGETS[sku["profile"]]: 
                 qty_needed = (avg_sales * target_days) - stock_on_hand
                 qty_ordered = int(qty_needed * random.uniform(0.9, 1.1)) # Variance in delivery
                 
                 if qty_ordered > 0:
                     # Create new lot
                     expiry_days = random.randint(sku["expiry_min"], sku["expiry_max"])
                     expiry_date = current_date + timedelta(days=expiry_days)
                     lot_id = f"LOT_{sku_id}_{lot_counter}"
                     lot_counter += 1
                     
                     new_lot = {
                         "lot_id": lot_id,
                         "quantity": qty_ordered,
                         "initial_units": qty_ordered,
                         "expiry_date": expiry_date,
                         "received_date": current_date
                     }
                     active_lots.append(new_lot)
                     # Also log to expiry_rows table for tracking
                     expiry_rows.append({
                         "lot_id": lot_id,
                         "sku_id": sku_id,
                         "received_date": date_str,
                         "expiry_date": expiry_date.strftime("%Y-%m-%d"),
                         "initial_units": qty_ordered,
                         "remaining_units": qty_ordered # Snapshot at creation
                     })
                     
                     stock_in = qty_ordered
                     stock_on_hand += stock_in
        
        # --- D. Generate Demand & Sales ---
        # Base demand + Seasonality + Noise
        daily_demand = avg_sales * day["weekly_cycle_factor"]
        # Add random noise
        noise = np.random.normal(0, profile["cv"] * daily_demand)
        daily_demand += noise
        
        # Apply Lift
        daily_demand *= demand_multiplier
        
        # Ensure non-negative
        daily_demand = max(0, int(daily_demand))
        
        # Fulfill Demand (FIFO)
        units_sold = 0
        
        # Sort lots by expiry (FIFO/FEFO)
        active_lots.sort(key=lambda x: x["expiry_date"])
        
        for lot in active_lots:
            if daily_demand <= 0:
                break
            
            take = min(lot["quantity"], daily_demand)
            lot["quantity"] -= take
            units_sold += take
            daily_demand -= take
            
            # Update remaining units for expiry tracking (could be expensive to log daily, 
            # maybe just log final state or specific checkpoints. For now, we update the lot object)
            
        # Clean up empty lots
        active_lots = [lot for lot in active_lots if lot["quantity"] > 0]
        
        final_stock = sum(lot["quantity"] for lot in active_lots)
        
        # --- E. Record Data ---
        price = sku["base_price"] * (1 - discount)
        revenue = units_sold * price
        
        sales_rows.append({
            "date": date_str,
            "store_id": STORE_ID,
            "sku_id": sku_id,
            "units_sold": units_sold,
            "revenue": round(revenue, 2),
            "price": round(price, 2),
            "is_promo": is_promo
        })
        
        inventory_rows.append({
            "date": date_str,
            "store_id": STORE_ID,
            "sku_id": sku_id,
            "stock_on_hand": stock_on_hand, # At start (after replenishment)
            "stock_in": stock_in,
            "stock_out": units_sold + expired_today, # Total outflow
            "waste": expired_today
        })

# --- 4. Export Data ---
if not os.path.exists(OUTPUT_DIR):
    os.makedirs(OUTPUT_DIR)

print("Exporting CSVs...")
pd.DataFrame(sales_rows).to_csv(f"{OUTPUT_DIR}/sales_daily.csv", index=False)
pd.DataFrame(inventory_rows).to_csv(f"{OUTPUT_DIR}/inventory_daily.csv", index=False)
pd.DataFrame(expiry_rows).to_csv(f"{OUTPUT_DIR}/expiry_lots.csv", index=False)
pd.DataFrame(promotion_rows).to_csv(f"{OUTPUT_DIR}/promotions.csv", index=False)
df_calendar.drop(columns=["datetime"]).to_csv(f"{OUTPUT_DIR}/calendar_features.csv", index=False)

print(f"Done! Data generated in '{OUTPUT_DIR}'")
