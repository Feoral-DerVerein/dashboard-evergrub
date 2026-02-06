import firebase_admin
from firebase_admin import credentials, firestore
from datetime import datetime, timedelta
import os

# Initialize Firebase Admin
cred_path = os.getenv('GOOGLE_APPLICATION_CREDENTIALS', 'serviceAccountKey.json')
if not firebase_admin._apps:
    cred = credentials.Certificate(cred_path)
    firebase_admin.initialize_app(cred)

db = firestore.client()

class NixtlaCache:
    """
    Cache system for Nixtla forecasts to limit API calls to once per day per user.
    """
    
    @staticmethod
    def get_cache_key(user_id: str, product_id: str = None) -> str:
        """Generate cache key for forecast"""
        today = datetime.now().strftime('%Y-%m-%d')
        if product_id:
            return f"{user_id}_{product_id}_{today}"
        return f"{user_id}_{today}"
    
    @staticmethod
    def get_cached_forecast(user_id: str, product_id: str = None) -> dict | None:
        """
        Get cached forecast if it exists and is from today.
        Returns None if no cache or cache expired.
        """
        try:
            cache_key = NixtlaCache.get_cache_key(user_id, product_id)
            doc_ref = db.collection('nixtla_cache').document(cache_key)
            doc = doc_ref.get()
            
            if doc.exists:
                data = doc.to_dict()
                cache_date = data.get('cache_date')
                today = datetime.now().strftime('%Y-%m-%d')
                
                # Check if cache is from today
                if cache_date == today:
                    print(f"✅ Cache HIT for {user_id} - Nixtla NOT called")
                    return data.get('forecast')
                else:
                    print(f"⏰ Cache EXPIRED for {user_id}")
                    return None
            else:
                print(f"❌ Cache MISS for {user_id} - Will call Nixtla")
                return None
                
        except Exception as e:
            print(f"Error reading cache: {e}")
            return None
    
    @staticmethod
    def save_forecast_cache(user_id: str, forecast_data: dict, product_id: str = None):
        """
        Save forecast to cache with today's date.
        """
        try:
            cache_key = NixtlaCache.get_cache_key(user_id, product_id)
            today = datetime.now().strftime('%Y-%m-%d')
            
            cache_data = {
                'user_id': user_id,
                'product_id': product_id,
                'forecast': forecast_data,
                'cache_date': today,
                'created_at': firestore.SERVER_TIMESTAMP
            }
            
            db.collection('nixtla_cache').document(cache_key).set(cache_data)
            print(f"💾 Forecast cached for {user_id} on {today}")
            
        except Exception as e:
            print(f"Error saving cache: {e}")
    
    @staticmethod
    def clear_old_caches():
        """
        Clean up caches older than 7 days.
        Run this periodically (e.g., daily cron job).
        """
        try:
            cutoff_date = (datetime.now() - timedelta(days=7)).strftime('%Y-%m-%d')
            
            docs = db.collection('nixtla_cache').where('cache_date', '<', cutoff_date).stream()
            
            deleted_count = 0
            for doc in docs:
                doc.reference.delete()
                deleted_count += 1
            
            print(f"🗑️ Cleaned {deleted_count} old caches")
            return deleted_count
            
        except Exception as e:
            print(f"Error clearing caches: {e}")
            return 0
