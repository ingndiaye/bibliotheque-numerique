import pandas as pd
import numpy as np
import pickle
import json
import os
from sklearn.metrics.pairwise import cosine_similarity

def evaluate_model():
    """Évaluation avancée du modèle simplifié"""
    
    # Charger le modèle
    with open('models/model.pkl', 'rb') as f:
        model = pickle.load(f)
    
    df = pd.read_csv('data/loans_clean.csv')
    
    # Extraire les composants du modèle
    livre_similarity = model['livre_similarity']
    user_book_matrix = model['user_book_matrix']
    livres = model['livres']
    tfidf_matrix = model['tfidf_matrix']
    
    # Convertir en array numpy si nécessaire
    if hasattr(tfidf_matrix, 'toarray'):
        tfidf_matrix = tfidf_matrix.toarray()
    elif isinstance(tfidf_matrix, np.matrix):
        tfidf_matrix = np.asarray(tfidf_matrix)
    
    # Créer un mapping livre_id -> index
    livre_ids = livres['livre_id'].tolist()
    livre_to_idx = {livre_id: idx for idx, livre_id in enumerate(livre_ids)}
    idx_to_livre = {idx: livre_id for idx, livre_id in enumerate(livre_ids)}
    
    # Obtenir les utilisateurs pour le test
    test_users = df['utilisateur_id'].unique()[:30]
    k_values = [5, 10, 20]
    
    results = {f'precision@{k}': [] for k in k_values}
    results.update({f'recall@{k}': [] for k in k_values})
    
    for user_id in test_users:
        # Livres réellement empruntés par l'utilisateur
        actual = set(df[df['utilisateur_id'] == user_id]['livre_id'].values)
        
        if len(actual) < 2:
            continue
        
        # Vérifier si l'utilisateur est dans la matrice
        if user_id not in user_book_matrix.index:
            continue
        
        # Obtenir les livres déjà empruntés par l'utilisateur
        user_books = user_book_matrix.loc[user_id]
        books_borrowed = user_books[user_books > 0].index.tolist()
        
        if not books_borrowed:
            # Pas d'historique, recommander les livres populaires
            book_popularity = df['livre_id'].value_counts()
            popular_books = book_popularity.head(20).index.tolist()
            recommended = popular_books[:k_values[-1]]
        else:
            # Calculer le profil utilisateur basé sur les livres empruntés
            book_indices = [livre_to_idx[book_id] for book_id in books_borrowed if book_id in livre_to_idx]
            
            if not book_indices:
                continue
                
            # Profil utilisateur = moyenne des vecteurs des livres empruntés
            user_profile = tfidf_matrix[book_indices].mean(axis=0)
            
            # Convertir en array 2D pour cosine_similarity
            if isinstance(user_profile, np.matrix):
                user_profile = np.asarray(user_profile)
            if user_profile.ndim == 1:
                user_profile = user_profile.reshape(1, -1)
            
            # S'assurer que tfidf_matrix est en array 2D
            if tfidf_matrix.ndim == 1:
                tfidf_matrix_2d = tfidf_matrix.reshape(1, -1)
            else:
                tfidf_matrix_2d = tfidf_matrix
            
            # Calculer la similarité avec tous les livres
            similarities = cosine_similarity(user_profile, tfidf_matrix_2d).flatten()
            
            # Exclure les livres déjà empruntés
            for idx in book_indices:
                if idx < len(similarities):
                    similarities[idx] = -1
            
            # Obtenir les top recommandations
            top_indices = similarities.argsort()[-k_values[-1]:][::-1]
            top_indices = [i for i in top_indices if i < len(similarities) and similarities[i] > 0]
            
            recommended = [idx_to_livre[idx] for idx in top_indices if idx in idx_to_livre]
        
        # Calculer les métriques pour chaque k
        for k in k_values:
            recommended_k = recommended[:k]
            precision = len(set(recommended_k) & actual) / k if k > 0 else 0
            recall = len(set(recommended_k) & actual) / len(actual) if len(actual) > 0 else 0
            
            results[f'precision@{k}'].append(precision)
            results[f'recall@{k}'].append(recall)
    
    # Calculer les moyennes
    evaluation_metrics = {}
    for metric, values in results.items():
        if values:
            evaluation_metrics[metric] = float(np.mean(values))
        else:
            evaluation_metrics[metric] = 0.0
    
    # Calculer la diversité
    diversity_scores = []
    for user_id in test_users[:10]:
        if user_id not in user_book_matrix.index:
            continue
            
        user_books = user_book_matrix.loc[user_id]
        books_borrowed = user_books[user_books > 0].index.tolist()
        
        if not books_borrowed:
            continue
            
        book_indices = [livre_to_idx[book_id] for book_id in books_borrowed if book_id in livre_to_idx]
        if not book_indices:
            continue
        
        # Profil utilisateur
        user_profile = tfidf_matrix[book_indices].mean(axis=0)
        if isinstance(user_profile, np.matrix):
            user_profile = np.asarray(user_profile)
        if user_profile.ndim == 1:
            user_profile = user_profile.reshape(1, -1)
        
        # Similarités
        if tfidf_matrix.ndim == 1:
            tfidf_matrix_2d = tfidf_matrix.reshape(1, -1)
        else:
            tfidf_matrix_2d = tfidf_matrix
            
        similarities = cosine_similarity(user_profile, tfidf_matrix_2d).flatten()
        
        for idx in book_indices:
            if idx < len(similarities):
                similarities[idx] = -1
            
        top_indices = similarities.argsort()[-10:][::-1]
        top_indices = [i for i in top_indices if i < len(similarities) and similarities[i] > 0]
        top_10 = [idx_to_livre[idx] for idx in top_indices if idx in idx_to_livre]
        
        # Calculer la diversité des catégories
        book_cats = df[['livre_id', 'livre_categorie']].drop_duplicates()
        cat_dict = dict(zip(book_cats['livre_id'], book_cats['livre_categorie']))
        
        cats = [cat_dict.get(b, '') for b in top_10]
        if cats:
            diversity = 1 - (len(set(cats)) / len(cats)) if len(cats) > 0 else 0
            diversity_scores.append(diversity)
    
    evaluation_metrics['diversity'] = float(np.mean(diversity_scores)) if diversity_scores else 0.0
    
    # Sauvegarder les métriques
    with open('models/evaluation_metrics.json', 'w') as f:
        json.dump(evaluation_metrics, f, indent=2)
    
    print("\n📊 Métriques d'évaluation:")
    for metric, value in evaluation_metrics.items():
        if isinstance(value, float):
            print(f"   {metric}: {value:.4f}")
        else:
            print(f"   {metric}: {value}")
    
    return evaluation_metrics

if __name__ == "__main__":
    evaluate_model()