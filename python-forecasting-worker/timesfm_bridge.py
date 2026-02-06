import os
import json
import firebase_admin
from firebase_admin import credentials, firestore
from google.cloud import aiplatform
from google.protobuf import json_format
from google.protobuf.struct_pb2 import Value
import pandas as pd
import datetime

# --- CONFIGURATION ---
# Replace with your actual Project ID and Endpoint ID after deploying TimesFM on Vertex AI
PROJECT_ID = os.getenv("GCP_PROJECT_ID", "negentropy-ai-production")
REGION = "us-central1"
TIMESFM_ENDPOINT_ID = os.getenv("TIMESFM_ENDPOINT_ID", "1234567890") # ID from Vertex AI Console

# Initialize Firebase
if not firebase_admin._apps:
    firebase_admin.initialize_app()
db = firestore.client()

def get_prediction_timesfm(instances):
    """
    Sends a prediction request to the TimesFM model deployed on Vertex AI.
    """
    print(f"📡 Calling Vertex AI Endpoint: {TIMESFM_ENDPOINT_ID}...")
    
    # Initialize Vertex AI Client
    aiplatform.init(project=PROJECT_ID, location=REGION)
    endpoint = aiplatform.Endpoint(TIMESFM_ENDPOINT_ID)
    
    # TimesFM expects specific input format (time series context)
    # This is a simplified example payload structure
    prediction = endpoint.predict(instances=instances)
    return prediction.predictions

def fetch_sales_data(tenant_id):
    """
    Fetches raw sales from Firestore and formats for TimesFM.
    """
    print(f"📥 Fetching sales for {tenant_id}...")
    sales_ref = db.collection('sales').where('tenant_id', '==', tenant_id).stream()
    
    data = []
    for doc in sales_ref:
        d = doc.to_dict()
        data.append({
            'date': d.get('sale_date'), 
            'value': d.get('amount', 0),
            'product': 'total_sales' # For demo aggregation
        })
    
    if not data:
        return pd.DataFrame()

    df = pd.DataFrame(data)
    df['date'] = pd.to_datetime(df['date'])
    # Aggregate daily
    df = df.groupby('date')['value'].sum().reset_index().sort_values('date')
    return df

def run_forecasting_job(request):
    """
    Cloud Function Entry Point
    """
    try:
        # Get all tenants
        users = db.collection('users').stream()
        
        results = []
        
        for user in users:
            uid = user.id
            df = fetch_sales_data(uid)
            
            if df.empty or len(df) < 10:
                print(f"⚠️ Not enough data for user {uid}")
                continue

            # Format for TimesFM (Context + Horizon)
            # We send the last 30 days as context
            context_values = df['value'].tail(30).tolist()
            
            instance = {
                "context": context_values,
                "horizon": 14 # Predict next 14 days
            }
            
            # CALL VERTEX AI
            try:
                predictions = get_prediction_timesfm([instance])
                forecast_values = predictions[0] # List of predicted values
                
                # Write back to Firestore 'forecasts'
                batch = db.batch()
                today = datetime.date.today()
                
                # Format: "predictions" array inside a single document per run
                forecast_doc = {
                    "tenant_id": uid,
                    "generated_at": firestore.SERVER_TIMESTAMP,
                    "model": "TimesFM-VertexAI",
                    "predictions": []
                }
                
                for i, val in enumerate(forecast_values):
                    future_date = today + datetime.timedelta(days=i+1)
                    forecast_doc["predictions"].append({
                        "date": future_date.strftime("%Y-%m-%d"),
                        "predicted_units": round(val, 2),
                        "upper_bound": round(val * 1.1, 2), # Simplified intervals
                        "lower_bound": round(val * 0.9, 2)
                    })
                
                # Overwrite the 'latest' forecast for this user
                ref = db.collection('forecasts').document(f"{uid}_total_sales")
                batch.set(ref, forecast_doc)
                batch.commit()
                
                results.append(f"✅ Predicted for {uid}")
                
            except Exception as e:
                print(f"❌ Vertex AI Error for {uid}: {e}")
                results.append(f"❌ Error {uid}")

        return json.dumps({"status": "success", "details": results}), 200

    except Exception as e:
        return json.dumps({"error": str(e)}), 500

if __name__ == "__main__":
    # Local test run
    run_forecasting_job(None)
