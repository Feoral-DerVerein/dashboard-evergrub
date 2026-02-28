import pandas as pd
import numpy as np
import lightgbm as lgb
from sklearn.metrics import mean_squared_error
from datetime import datetime, timedelta
import os
import firebase_admin
from firebase_admin import credentials, firestore


# --- 1. Generate DAILY synthetic sales data ---
def generate_daily_data():
    """Generate 90 days of daily sales for 5 products with realistic patterns."""
    np.random.seed(42)
    end_date = datetime(2026, 2, 14)
    start_date = end_date - timedelta(days=89)
    dates = pd.date_range(start=start_date, end=end_date, freq='D')

    products = [
        {'name': 'Yogur Natural',  'base': 35, 'weekend_boost': 10, 'trend': 0.1,  'noise': 5},
        {'name': 'Leche Entera',   'base': 50, 'weekend_boost': 15, 'trend': 0.05, 'noise': 8},
        {'name': 'Queso Fresco',   'base': 15, 'weekend_boost': 5,  'trend': 0.02, 'noise': 3},
        {'name': 'Helado',         'base': 10, 'weekend_boost': 8,  'trend': 0.15, 'noise': 4},
        {'name': 'Pan de Molde',   'base': 40, 'weekend_boost': 12, 'trend': -0.05,'noise': 6},
    ]

    all_rows = []
    for p in products:
        for i, d in enumerate(dates):
            base = p['base']
            # Weekend boost (Sat=5, Sun=6)
            weekend = p['weekend_boost'] if d.weekday() >= 5 else 0
            # Linear trend
            trend = p['trend'] * i
            # Weekly seasonality (sine wave)
            weekly = 3 * np.sin(2 * np.pi * d.weekday() / 7)
            # Random noise
            noise = np.random.normal(0, p['noise'])
            value = max(1, round(base + weekend + trend + weekly + noise))
            all_rows.append({
                'Fecha': d,
                'Product': p['name'],
                'Ventas': value
            })

    df = pd.DataFrame(all_rows)
    file_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sales_data_daily.xlsx')
    df.to_excel(file_path, index=False)
    print(f"✅ Daily data generated: {len(df)} rows, saved to {file_path}")
    return df


# --- 2. Feature Engineering (Daily) ---
def create_features(df):
    df = df.copy()
    df['Fecha'] = pd.to_datetime(df['Fecha'])
    df['day_of_week'] = df['Fecha'].dt.dayofweek
    df['day_of_month'] = df['Fecha'].dt.day
    df['month'] = df['Fecha'].dt.month
    df['is_weekend'] = (df['day_of_week'] >= 5).astype(int)
    df['day_index'] = (df['Fecha'] - df['Fecha'].min()).dt.days
    df['sin_dow'] = np.sin(2 * np.pi * df['day_of_week'] / 7)
    df['cos_dow'] = np.cos(2 * np.pi * df['day_of_week'] / 7)
    # Rolling features (with min_periods=1 to avoid NaN at start)
    df['rolling_7'] = df['Ventas'].rolling(7, min_periods=1).mean()
    df['rolling_14'] = df['Ventas'].rolling(14, min_periods=1).mean()
    return df


# --- 3. Train + Predict per product ---
def train_predict_product(df_product, product_name):
    print(f"\n📦 Training LightGBM for: {product_name}")
    df = create_features(df_product.reset_index(drop=True))

    features = ['day_of_week', 'day_of_month', 'month', 'is_weekend',
                'day_index', 'sin_dow', 'cos_dow', 'rolling_7', 'rolling_14']
    target = 'Ventas'

    # Split: last 14 days = validation
    split_idx = len(df) - 14
    train_df = df.iloc[:split_idx]
    val_df = df.iloc[split_idx:]

    X_train, y_train = train_df[features], train_df[target]
    X_val, y_val = val_df[features], val_df[target]

    params = {
        'objective': 'regression',
        'metric': 'rmse',
        'boosting_type': 'gbdt',
        'verbosity': -1,
        'seed': 42,
        'learning_rate': 0.05,
        'num_leaves': 15,
        'min_data_in_leaf': 3,
    }

    dtrain = lgb.Dataset(X_train, label=y_train)
    dval = lgb.Dataset(X_val, label=y_val, reference=dtrain)

    model = lgb.train(
        params, dtrain,
        valid_sets=[dtrain, dval],
        num_boost_round=500,
        callbacks=[lgb.early_stopping(50), lgb.log_evaluation(0)]
    )

    val_preds = model.predict(X_val)
    rmse = float(np.sqrt(mean_squared_error(y_val, val_preds)))
    print(f"   RMSE: {rmse:.2f}")

    # --- Forecast next 14 days ---
    last_date = df['Fecha'].iloc[-1]
    last_rolling_7 = df['rolling_7'].iloc[-1]
    last_rolling_14 = df['rolling_14'].iloc[-1]
    last_day_index = df['day_index'].iloc[-1]

    future_rows = []
    for i in range(1, 15):
        d = last_date + timedelta(days=i)
        future_rows.append({
            'Fecha': d,
            'day_of_week': d.weekday(),
            'day_of_month': d.day,
            'month': d.month,
            'is_weekend': int(d.weekday() >= 5),
            'day_index': last_day_index + i,
            'sin_dow': np.sin(2 * np.pi * d.weekday() / 7),
            'cos_dow': np.cos(2 * np.pi * d.weekday() / 7),
            'rolling_7': last_rolling_7,   # Approximate with last known
            'rolling_14': last_rolling_14,
        })

    future_df = pd.DataFrame(future_rows)
    future_df['Ventas_Pred'] = model.predict(future_df[features]).clip(min=0).round(1)

    print(f"   Forecast range: {future_df['Ventas_Pred'].min():.0f} — {future_df['Ventas_Pred'].max():.0f} units/day")
    return df, future_df, rmse


# --- 4. Main ---
def main():
    # Generate fresh data
    raw_df = generate_daily_data()

    products = raw_df['Product'].unique()
    print(f"\n🔍 Products found: {list(products)}")

    product_results = {}

    for product in products:
        p_df = raw_df[raw_df['Product'] == product].copy()
        historical_df, forecast_df, rmse = train_predict_product(p_df, product)

        # Format for Firestore
        hist_records = [
            {'date_str': row['Fecha'].strftime('%Y-%m-%d'), 'value': float(row['Ventas'])}
            for _, row in historical_df.iterrows()
        ]
        forecast_records = [
            {
                'date_str': row['Fecha'].strftime('%Y-%m-%d'),
                'Ventas_Pred': float(row['Ventas_Pred']),
            }
            for _, row in forecast_df.iterrows()
        ]

        product_results[product] = {
            'rmse': rmse,
            'historical': hist_records,   # <-- NEW: save historical too
            'forecast': forecast_records,
        }

    # --- Save to JSON (Backup/Node Upload) ---
    import json
    json_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'forecast_results.json')
    with open(json_path, 'w') as f:
        json.dump(product_results, f, default=str)
    print(f"✅ Saved forecast results to JSON: {json_path}")

    # --- Save to Firestore ---
    print("\n--- Saving to Firestore (Python) ---")
    try:
        if not firebase_admin._apps:
            script_dir = os.path.dirname(os.path.abspath(__file__))
            cred_path = os.path.join(script_dir, '../python-forecasting-worker/service-account.json')
            if os.path.exists(cred_path):
                cred = credentials.Certificate(cred_path)
                firebase_admin.initialize_app(cred)
            else:
                print(f"❌ service-account.json not found at {cred_path}")
                return

        db = firestore.client()

        payload = {
            'updated_at': firestore.SERVER_TIMESTAMP,
            'products': product_results,
            'summary': f"Daily forecast for {len(products)} products. 90 days history + 14 days forecast."
        }

        db.collection('lightgbm_forecasts').document('demo-user').set(payload)
        print("✅ Saved to Firestore: lightgbm_forecasts/demo-user")
        print(f"   Products: {list(product_results.keys())}")
        for name, data in product_results.items():
            print(f"   - {name}: {len(data['historical'])} hist + {len(data['forecast'])} forecast points, RMSE={data['rmse']:.2f}")

    except Exception as e:
        print(f"❌ Error saving to Firestore: {e}")
        import traceback
        traceback.print_exc()


if __name__ == "__main__":
    main()
