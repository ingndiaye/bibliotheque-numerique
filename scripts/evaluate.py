import pandas as pd
import numpy as np
import pickle
import json
import os
from sklearn.metrics import precision_score, recall_score

def evaluate_model():
    """Évaluation avancée du modèle"""
    
    with open('models/model.pkl', 'rb') as f:
        model = pickle.load(f)
    
    df = pd.read_csv('data/loans_clean.csv')
    
    test_users = df['utilisateur_id'].unique()[:30]
    k_values = [5, 10, 20]
    
    results = {f'precision@{k}': [] for k in k_values}
    results.update({f'recall@{k}': [] for k in k_values})
    
    for user_id in test_users:
        actual = set(df[df['utilisateur_id'] == user_id]['livre_id'].values)
        
        if len(actual) < 2:
            continue
        
        all_books = df['livre_id'].unique()
        preds = [(book_id, model.predict(user_id, book_id).est) for book_id in all_books]
        preds.sort(key=lambda x: x[1], reverse=True)
        
        for k in k_values:
            recommended = set([book_id for book_id, _ in preds[:k]])
            results[f'precision@{k}'].append(len(recommended & actual) / k)
            results[f'recall@{k}'].append(len(recommended & actual) / len(actual))
    
    evaluation_metrics = {
        f'{metric}': float(np.mean(values)) 
        for metric, values in results.items() if values
    }
    
    # Ajout de la diversité
    diversity_scores = []
    for user_id in test_users[:10]:
        all_books = df['livre_id'].unique()
        preds = [(book_id, model.predict(user_id, book_id).est) for book_id in all_books]
        preds.sort(key=lambda x: x[1], reverse=True)
        top_10 = [book_id for book_id, _ in preds[:10]]
        
        book_cats = df[['livre_id', 'livre_categorie']].drop_duplicates()
        cat_dict = dict(zip(book_cats['livre_id'], book_cats['livre_categorie']))
        
        cats = [cat_dict.get(b, '') for b in top_10]
        diversity = 1 - (len(set(cats)) / len(cats)) if cats else 0
        diversity_scores.append(diversity)
    
    evaluation_metrics['diversity'] = np.mean(diversity_scores)
    
    with open('models/evaluation_metrics.json', 'w') as f:
        json.dump(evaluation_metrics, f, indent=2)
    
    print("\n📊 Métriques d'évaluation:")
    for metric, value in evaluation_metrics.items():
        print(f"   {metric}: {value:.4f}")
    
    return evaluation_metrics

if __name__ == "__main__":
    evaluate_model()