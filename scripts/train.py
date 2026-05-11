import pandas as pd
import numpy as np
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.feature_extraction.text import TfidfVectorizer
import pickle
import json
import os
from datetime import datetime

def train_model():
    """Entraîne un modèle de recommandation content-based"""
    
    df = pd.read_csv('data/loans_clean.csv')
    print(f"📊 Données: {len(df)} lignes")
    
    # Préparer les livres
    livres = df[['livre_id', 'livre_titre', 'livre_auteur', 'livre_categorie']].drop_duplicates()
    livres['features'] = livres['livre_titre'] + " " + livres['livre_auteur'] + " " + livres['livre_categorie']
    
    # Matrice TF-IDF
    vectorizer = TfidfVectorizer(max_features=100)
    tfidf_matrix = vectorizer.fit_transform(livres['features'])
    livre_similarity = cosine_similarity(tfidf_matrix)
    
    # Matrice utilisateur-livre
    user_book_matrix = df.pivot_table(
        index='utilisateur_id', 
        columns='livre_id', 
        values='rating',
        fill_value=0
    )
    
    # Sauvegarde
    model = {
        'livre_similarity': livre_similarity,
        'user_book_matrix': user_book_matrix,
        'livres': livres,
        'vectorizer': vectorizer,
        'tfidf_matrix': tfidf_matrix
    }
    
    os.makedirs('models', exist_ok=True)
    
    with open('models/model.pkl', 'wb') as f:
        pickle.dump(model, f)
    
    metrics = {
        'model_type': 'Content-based (TF-IDF + Cosine Similarity)',
        'n_users': int(user_book_matrix.shape[0]),
        'n_items': int(len(livres)),
        'n_ratings': int(len(df)),
        'training_date': datetime.now().isoformat()
    }
    
    with open('models/metrics.json', 'w') as f:
        json.dump(metrics, f, indent=2)
    
    print(f"✅ Modèle sauvegardé - {metrics['n_users']} utilisateurs, {metrics['n_items']} livres")
    return model, metrics

if __name__ == "__main__":
    train_model()