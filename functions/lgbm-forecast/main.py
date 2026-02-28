import functions_framework
from google.cloud import bigquery, firestore
import lightgbm as lgb
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def create_features(df):
    """Create temporal features for LightGBM time series"""
    df = df.copy()
    
    # Temporal features
    df['dayofweek'] = df.index.dayofweek
    df['dayofmonth'] = df.index.day
    df['month'] = df.index.month
    df['is_weekend'] = df['dayofweek'].isin([5, 6]).astype(int)
    
    # Lag features
    for lag in [1, 7, 14]:
        df[f'lag_{lag}'] = df['sales'].shift(lag)
    
    # Rolling statistics
    df['rolling_mean_7'] = df['sales'].rolling(window=7, min_periods=1).mean()
    df['rolling_std_7'] = df['sales'].rolling(window=7, min_periods=1).std()
    df['rolling_mean_14'] = df['sales'].rolling(window=14, min_periods=1).mean()
    
    # Trend
    df['day_index'] = range(len(df))
    
    return df.dropna()

def train_and_forecast(product_id, product_name, tenant_id, horizon=7):
    """Train LightGBM model and generate forecast"""
    
    try:
        # 1. Get historical data from BigQuery
        bq_client = bigquery.Client()
        
        query = """
        SELECT 
            DATE(timestamp) as date,
            SUM(CAST(JSON_VALUE(data, '$.quantity') AS INT64)) as sales
        FROM `negentropyai.firestore_export.sales_raw_changelog_raw_changelog`
        WHERE 
            JSON_VALUE(data, '$.product_id') = @product_id
            AND JSON_VALUE(data, '$.tenant_id') = @tenant_id
            AND timestamp >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 90 DAY)
            AND operation = 'CREATE'
        GROUP BY date
        ORDER BY date ASC
        """
        
        job_config = bigquery.QueryJobConfig(
            query_parameters=[
                bigquery.ScalarQueryParameter("product_id", "STRING", product_id),
                bigquery.ScalarQueryParameter("tenant_id", "STRING", tenant_id)
            ]
        )
        
        logger.info(f"Querying BigQuery for product {product_id}")
        df = bq_client.query(query, job_config=job_config).to_dataframe()
        
        if len(df) < 14:
            logger.warning(f"Insufficient data for {product_id}: {len(df)} days (need 14+)")
            return None
        
        logger.info(f"Got {len(df)} days of data for {product_id}")
        
        # 2. Prepare data
        df.set_index('date', inplace=True)
        df = create_features(df)
        
        if len(df) < 10:  # After dropna
            logger.warning(f"Insufficient data after feature engineering: {len(df)} rows")
            return None
        
        # 3. Train/val split
        train_size = int(len(df) * 0.85)
        train = df[:train_size]
        val = df[train_size:]
        
        feature_cols = [col for col in df.columns if col != 'sales']
        
        # 4. Train LightGBM
        lgb_train = lgb.Dataset(train[feature_cols], train['sales'])
        lgb_val = lgb.Dataset(val[feature_cols], val['sales'], reference=lgb_train)
        
        params = {
            'objective': 'regression',
            'metric': 'rmse',
            'boosting': 'gbdt',
            'learning_rate': 0.05,
            'num_leaves': 31,
            'verbose': -1
        }
        
        logger.info(f"Training LightGBM for {product_id}")
        model = lgb.train(
            params,
            lgb_train,
            num_boost_round=100,
            valid_sets=[lgb_val],
            callbacks=[lgb.early_stopping(10, verbose=False)]
        )
        
        # 5. Generate forecast
        last_date = df.index[-1]
        forecasts = []
        
        # Use last known features as base
        last_features = df[feature_cols].iloc[-1:].copy()
        
        for i in range(horizon):
            future_date = last_date + timedelta(days=i+1)
            
            # Update temporal features
            features = last_features.copy()
            features['day_index'] = len(df) + i
            features['dayofweek'] = future_date.dayofweek
            features['dayofmonth'] = future_date.day
            features['month'] = future_date.month
            features['is_weekend'] = int(future_date.dayofweek in [5, 6])
            
            # Predict
            pred = model.predict(features)[0]
            pred = max(0, pred)  # No negative sales
            
            forecasts.append({
                'date': future_date.isoformat(),
                'predicted_units': round(pred, 2),
                'confidence_level': 0.85,
                'lower_bound': round(max(0, pred * 0.7), 2),
                'upper_bound': round(pred * 1.3, 2)
            })
        
        logger.info(f"Generated {len(forecasts)} forecasts for {product_id}")
        return forecasts
        
    except Exception as e:
        logger.error(f"Error training model for {product_id}: {str(e)}")
        return None

@functions_framework.http
def generate_forecasts(request):
    """
    Cloud Function HTTP endpoint
    
    Request JSON:
    {
        "tenant_id": "user_uid",
        "product_ids": ["prod1", "prod2"],  // Optional, if empty processes all
        "horizon": 7
    }
    """
    
    # CORS headers
    if request.method == 'OPTIONS':
        headers = {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'POST',
            'Access-Control-Allow-Headers': 'Content-Type',
            'Access-Control-Max-Age': '3600'
        }
        return ('', 204, headers)
    
    headers = {'Access-Control-Allow-Origin': '*'}
    
    try:
        request_json = request.get_json(silent=True)
        
        if not request_json:
            return ({'error': 'Invalid JSON'}, 400, headers)
        
        tenant_id = request_json.get('tenant_id')
        product_ids = request_json.get('product_ids', [])
        horizon = request_json.get('horizon', 7)
        
        if not tenant_id:
            return ({'error': 'tenant_id required'}, 400, headers)
        
        db = firestore.Client()
        results = []
        
        # If no product_ids specified, get all active products
        if not product_ids:
            logger.info(f"Fetching all products for tenant {tenant_id}")
            products = db.collection('products').where('tenant_id', '==', tenant_id).stream()
            product_ids = [(p.id, p.to_dict().get('name', p.id)) for p in products]
        else:
            # Convert to (id, name) tuples
            product_ids = [(pid, pid) for pid in product_ids]
        
        logger.info(f"Processing {len(product_ids)} products")
        
        for product_id, product_name in product_ids:
            logger.info(f"Processing product: {product_id}")
            
            forecasts = train_and_forecast(product_id, product_name, tenant_id, horizon)
            
            if forecasts:
                # Save to Firestore
                doc_ref = db.collection('forecasts').document(f"{tenant_id}_{product_id}")
                doc_ref.set({
                    'tenant_id': tenant_id,
                    'product_id': product_id,
                    'product_name': product_name,
                    'forecasts': forecasts,
                    'generated_at': datetime.utcnow(),
                    'horizon_days': horizon,
                    'model': 'lightgbm',
                    'status': 'success'
                })
                
                results.append({
                    'product_id': product_id,
                    'product_name': product_name,
                    'status': 'success',
                    'forecast_days': len(forecasts)
                })
            else:
                results.append({
                    'product_id': product_id,
                    'product_name': product_name,
                    'status': 'skipped',
                    'reason': 'insufficient_data'
                })
        
        return ({
            'success': True,
            'results': results,
            'total_processed': len(results),
            'successful': len([r for r in results if r['status'] == 'success'])
        }, 200, headers)
        
    except Exception as e:
        logger.error(f"Function error: {str(e)}")
        return ({'error': str(e)}, 500, headers)
