
import firebase_admin
from firebase_admin import credentials, firestore
import pandas as pd
import os
from datetime import datetime
import uuid

# --- Configuration ---
SERVICE_ACCOUNT_PATH = "service-account.json"
DATA_DIR = "generated_timefm_data"
BATCH_SIZE = 400  # Firestore limit is 500

# --- Initialize Firebase ---
if not firebase_admin._apps:
    cred = credentials.Certificate(SERVICE_ACCOUNT_PATH)
    firebase_admin.initialize_app(cred)

db = firestore.client()

def batch_upload(collection_name, data_list):
    """Uploads a list of dicts to a Firestore collection in batches."""
    total = len(data_list)
    print(f"Uploading {total} documents to '{collection_name}'...")
    
    for i in range(0, total, BATCH_SIZE):
        batch = db.batch()
        chunk = data_list[i : i + BATCH_SIZE]
        
        for item in chunk:
            # Use 'id' if present as doc ID, otherwise auto-id
            doc_id = item.pop("id", None)
            if doc_id:
                doc_ref = db.collection(collection_name).document(str(doc_id))
            else:
                doc_ref = db.collection(collection_name).document()
            
            batch.set(doc_ref, item)
        
        batch.commit()
        print(f"  Uploaded {min(i + BATCH_SIZE, total)} / {total}")
    
    print(f"✅ Finished uploading to '{collection_name}'")

# --- 1. Upload Products ---
def upload_products():
    print("\n--- Processing Products ---")
    # We derive product metadata from sales_daily (unique SKUs) + some generation logic reconstruction
    # Or better, we should have exported a 'products.csv' from the generation script. 
    # Since we didn't, we'll infer from sales_daily and hardcoded categories.
    
    df_sales = pd.read_csv(f"{DATA_DIR}/sales_daily.csv")
    unique_skus = df_sales[['sku_id', 'price']].drop_duplicates(subset=['sku_id'])
    
    products = []
    for _, row in unique_skus.iterrows():
        sku = row['sku_id']
        category = "Unknown"
        if "FRESH" in sku: category = "Frescos"
        elif "CHILLED" in sku: category = "Refrigerados"
        elif "DRY" in sku: category = "Secos"
        
        products.append({
            "id": sku, # Use SKU as ID for easy lookup
            "sku": sku,
            "name": f"Producto {sku}", # Generic name
            "product_name": f"Producto {sku}",
            "category": category,
            "price": float(row['price']),
            "tenant_id": "STORE_001_USER", # Placeholder, ideally matching the logged in user
            "status": "active",
            "created_at": datetime.now().isoformat()
        })
    
    # Check if we should delete existing? No, just overwrite/merge
    batch_upload("products", products)

# --- 2. Upload Inventory Batches ---
def upload_inventory():
    print("\n--- Processing Inventory Batches ---")
    df_expiry = pd.read_csv(f"{DATA_DIR}/expiry_lots.csv")
    
    batches = []
    for _, row in df_expiry.iterrows():
        # Only upload active batches? Or all for history?
        # Let's upload all for completeness, status depends on remaining units
        remaining = int(row['remaining_units'])
        status = 'active' if remaining > 0 else 'consumed'
        
        batches.append({
            "id": row['lot_id'],
            "sku": row['sku_id'],
            "product_id": row['sku_id'], # Linking by SKU ID
            "initial_quantity": int(row['initial_units']),
            "current_quantity": remaining,
            "reception_date": row['received_date'],
            "expiration_date": row['expiry_date'],
            "tenant_id": "STORE_001_USER",
            "status": status,
            "created_at": datetime.now().isoformat()
        })
        
    batch_upload("inventory_batches", batches)

# --- 3. Upload Sales ---
def upload_sales():
    print("\n--- Processing Sales ---")
    df_sales = pd.read_csv(f"{DATA_DIR}/sales_daily.csv")
    
    # Filter for valid sales only
    df_sales = df_sales[df_sales['units_sold'] > 0]
    
    sales_docs = []
    for _, row in df_sales.iterrows():
        # transform daily aggregate -> single transaction doc for simplicity
        # Ideally we would split this into multiple transactions if units > X
        
        total_price = float(row['revenue'])
        units = int(row['units_sold'])
        price_unit = float(row['price'])
        
        sale_doc = {
            "tenant_id": "STORE_001_USER",
            "sale_date": pd.to_datetime(row['date']).isoformat(),
            "created_at": pd.to_datetime(row['date']).isoformat(),
            "total_price": total_price,
            "amount": total_price,
            "status": "completed",
            "payment_method": "cash", # Default
            "items_count": units,
            "items": [
                {
                    "sku": row['sku_id'],
                    "product_id": row['sku_id'],
                    "name": f"Producto {row['sku_id']}",
                    "quantity": units,
                    "price": price_unit,
                    "total": total_price
                }
            ]
        }
        sales_docs.append(sale_doc)
        
    batch_upload("sales", sales_docs)

# --- Main Execution ---
if __name__ == "__main__":
    # Note: We need a valid tenant_id. 
    # For now putting 'STORE_001_USER'. The user might need to update rules or use their actual UID.
    # We will try to read the UID from a local file if possible, or just proceed.
    
    print("Starting upload...")
    try:
        upload_products()
        upload_inventory()
        upload_sales()
        print("\n🎉 All data uploaded successfully!")
    except Exception as e:
        print(f"\n❌ Error during upload: {e}")
