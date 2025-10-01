import os
import joblib
import pandas as pd
import numpy as np
from django.shortcuts import render
from django.http import JsonResponse, HttpResponseBadRequest
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods

# Base path for pklfiles
PKL_BASE = os.path.join(os.path.dirname(__file__), '../../pklfiles')
DATASETS_BASE = os.path.join(os.path.dirname(__file__), '../../datasets')

def get_model_paths(site_id):
    if site_id == 1:
        folder = 'Site1'
    else:
        folder = f'site {site_id}'
    model_dir = os.path.join(PKL_BASE, folder)
    return {
        'o3': os.path.join(model_dir, f'site_{site_id}_model_o3.pkl'),
        'no2': os.path.join(model_dir, f'site_{site_id}_model_no2.pkl'),
        'features': os.path.join(model_dir, f'site_{site_id}_features.pkl'),
        'metrics': os.path.join(model_dir, f'site_{site_id}_metrics.pkl'),
    }

def apply_feature_engineering(df):
    """Apply the same feature engineering as in the notebook"""
    # Time features
    df['dayofyear'] = df['datetime'].dt.dayofyear
    df['hour_sin'] = np.sin(2 * np.pi * df['hour'] / 24)
    df['hour_cos'] = np.cos(2 * np.pi * df['hour'] / 24)
    df['month_sin'] = np.sin(2 * np.pi * df['month'] / 12)
    df['month_cos'] = np.cos(2 * np.pi * df['month'] / 12)

    # Meteorological features
    df['wind_speed'] = np.sqrt(df['u_forecast']**2 + df['v_forecast']**2)
    df['wind_direction'] = np.arctan2(df['v_forecast'], df['u_forecast'])
    df['wind_dir_sin'] = np.sin(df['wind_direction'])
    df['wind_dir_cos'] = np.cos(df['wind_direction'])

    # Handle satellite data
    satellite_cols = ['NO2_satellite', 'HCHO_satellite', 'ratio_satellite']
    for col in satellite_cols:
        if col in df.columns:
            df[col] = df.groupby(df['datetime'].dt.date)[col].transform(
                lambda x: x.ffill().bfill()
            )

    # Historical target features
    targets_to_feature = ['O3_target', 'NO2_target']
    lags = [24, 48, 168]
    windows = [24, 72, 168]

    for col in targets_to_feature:
        for lag in lags:
            df[f'{col}_lag_{lag}h'] = df[col].shift(lag)
        for w in windows:
            df[f'{col}_roll_mean_{w}h'] = df[col].shift(1).rolling(window=w, min_periods=1).mean()
            df[f'{col}_roll_std_{w}h'] = df[col].shift(1).rolling(window=w, min_periods=1).std()

    return df

def index(request):
    return render(request, 'prediction/index.html')

@csrf_exempt
@require_http_methods(["POST"])
def predict(request):
    try:
        site_id = int(request.POST.get('site_id', 1))
        paths = get_model_paths(site_id)
        model_o3 = joblib.load(paths['o3'])
        model_no2 = joblib.load(paths['no2'])
        feature_cols = joblib.load(paths['features'])
        metrics = joblib.load(paths['metrics'])

        # Load unseen data
        unseen_file = os.path.join(DATASETS_BASE, f'site_{site_id}_unseen_input_data.csv')
        unseen_df = pd.read_csv(unseen_file)
        unseen_df['datetime'] = pd.to_datetime(unseen_df[['year', 'month', 'day', 'hour']])
        unseen_df['site_id'] = site_id

        # Get last training data for lags
        last_train = metrics['last_training_data']

        # Combine for feature engineering
        combined_df = pd.concat([last_train, unseen_df], ignore_index=True)
        combined_df = apply_feature_engineering(combined_df)

        # Get the unseen part after feature engineering
        unseen_features = combined_df.tail(len(unseen_df))[feature_cols]

        # Predict
        pred_o3 = model_o3.predict(unseen_features)
        pred_no2 = model_no2.predict(unseen_features)

        # Calculate AQI for each prediction
        aqi_list = [max(float(o), float(n)) for o, n in zip(pred_o3, pred_no2)]

        return JsonResponse({'AQI': aqi_list, 'O3': pred_o3.tolist(), 'NO2': pred_no2.tolist()})
    except Exception as e:
        return HttpResponseBadRequest(f"Error in prediction: {str(e)}")

def weather(request):
    return render(request, 'prediction/weather.html')
