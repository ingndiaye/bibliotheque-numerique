import pandas as pd
import numpy as np
from surprise import Dataset, Reader, SVD
from surprise.model_selection import train_test_split, GridSearchCV
import pickle
import json
import os
from datetime import datetime

def train_model():
    """Entraîne un modèle SVD"""
    
    df = pd.read_csv('data/loans_clean.csv')
    print(f"📊 Données: {len(df)} lignes")
    
    reader = Reader(rating_scale=(1, 5))
    data = Dataset.load_from_df(df[['utilisateur_id', 'livre_id', 'rating']], reader)
    
    trainset, testset = train_test_split(data, test_size=0.2, random_state=42)
    
    # Grid search pour meilleurs paramètres
    param_grid = {
        'n_factors': [50, 100],
        'n_epochs': [20, 30],
        'lr_all': [0.005, 0.01],
        'reg_all': [0.02, 0.1]
    }
    
    gs = GridSearchCV(SVD, param_grid, measures=['rmse', 'mae'], cv=3)
    gs.fit(data)
    
    best_params = gs.best_params['rmse']
    print(f"✅ Meilleurs paramètres: {best_params}")
    
    # Entraînement final
    model = SVD(
        n_factors=best_params['n_factors'],
        n_epochs=best_params['n_epochs'],
        lr_all=best_params['lr_all'],
        reg_all=best_params['reg_all'],
        random_state=42
    )
    model.fit(trainset)
    
    # Évaluation
    predictions = model.test(testset)
    from surprise import accuracy
    rmse = accuracy.rmse(predictions)
    mae = accuracy.mae(predictions)
    
    metrics = {
        'rmse': float(rmse),
        'mae': float(mae),
        'best_params': best_params,
        'n_users': trainset.n_users,
        'n_items': trainset.n_items,
        'training_date': datetime.now().isoformat()
    }
    
    os.makedirs('models', exist_ok=True)
    
    with open('models/metrics.json', 'w') as f:
        json.dump(metrics, f, indent=2)
    
    with open('models/model.pkl', 'wb') as f:
        pickle.dump(model, f)
    
    print(f"✅ Modèle sauvegardé - RMSE: {rmse:.4f}, MAE: {mae:.4f}")
    
    return model, metrics

if __name__ == "__main__":
    train_model()