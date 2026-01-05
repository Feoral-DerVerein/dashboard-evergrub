import os
import logging
from supabase import create_client, Client
from typing import List, Dict, Any, Optional
import firebase_admin
from firebase_admin import credentials, firestore

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class FirestoreDB:
    def __init__(self):
        self.db = None
        try:
            # Check if firebase is already initialized
            try:
                firebase_admin.get_app()
            except ValueError:
                # Initialize with ADC or Service Account from Env
                cred_path = os.environ.get("FIREBASE_SERVICE_ACCOUNT")
                if cred_path and os.path.exists(cred_path):
                    cred = credentials.Certificate(cred_path)
                    firebase_admin.initialize_app(cred)
                else:
                    # Try default initialization (works if logged in via CLI or on cloud)
                    firebase_admin.initialize_app()
            
            self.db = firestore.client()
            logger.info("Firestore client initialized successfully")
        except Exception as e:
            logger.error(f"Failed to initialize Firestore client: {e}")

    def fetch_sales_history(self, tenant_id: str, days: int = 90) -> List[Dict[str, Any]]:
        """
        Fetch sales data from the 'sales' collection in Firestore.
        """
        if not self.db:
            return []

        try:
            # Calculate date threshold
            import datetime
            threshold = datetime.datetime.now() - datetime.timedelta(days=days)
            
            sales_ref = self.db.collection("sales")
            query = sales_ref.where("tenant_id", "==", tenant_id).where("created_at", ">=", threshold)
            
            docs = query.stream()
            result = []
            for doc in docs:
                data = doc.to_dict()
                # Ensure the same format expected by the forecaster
                result.append({
                    'date': data.get('created_at').strftime('%Y-%m-%d') if hasattr(data.get('created_at'), 'strftime') else str(data.get('created_at')),
                    'value': data.get('total_price', 0)
                })
            
            # Aggregate by date if needed (Forecaster expects a list of {date, value})
            # For simplicity, returning raw for now
            return result
        except Exception as e:
            logger.error(f"Error fetching Firestore sales: {e}")
            return []

class SupabaseDB:
    def __init__(self):
        self.url = os.environ.get("SUPABASE_URL")
        self.key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
        
        if not self.url or not self.key:
            logger.warning("SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not set.")
            self.client = None
        else:
            try:
                self.client: Client = create_client(self.url, self.key)
                logger.info("Supabase client initialized successfully")
            except Exception as e:
                logger.error(f"Failed to initialize Supabase client: {e}")
                self.client = None

    def fetch_sales_history(self, tenant_id: str, days: int = 90) -> List[Dict[str, Any]]:
        if not self.client:
            return []
        try:
            # Filtering by tenant_id if applicable in Supabase schema
            response = self.client.table('orders').select("*").eq('tenant_id', tenant_id).order('created_at', desc=True).limit(1000).execute()
            return response.data
        except Exception as e:
            logger.error(f"Error fetching Supabase sales: {e}")
            return []

    def save_predictions(self, predictions: List[Dict[str, Any]]) -> bool:
        if not self.client or not predictions:
            return False
        try:
            self.client.table('demand_forecasts').upsert(predictions).execute()
            return True
        except Exception as e:
            logger.error(f"Error saving predictions: {e}")
            return False

    def get_all_products(self, tenant_id: Optional[str] = None) -> List[Dict[str, Any]]:
        if not self.client:
            return []
        try:
            query = self.client.table('products').select("id, name, tenant_id").eq('status', 'active')
            if tenant_id:
                query = query.eq('tenant_id', tenant_id)
            response = query.execute()
            return response.data
        except Exception as e:
            logger.error(f"Error fetching products: {e}")
            return []

# Factory to get the right DB based on environment
def get_db_client(db_type: str = "firestore"):
    if db_type == "supabase":
        return SupabaseDB()
    return FirestoreDB()
