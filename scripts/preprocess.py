import pandas as pd
import numpy as np
import os

def preprocess_loans():
    """Nettoie et prépare les données"""
    
    df = pd.read_csv('data/loans.csv')
    print(f"📥 Données brutes: {len(df)} lignes")
    
    # Conversion des dates
    date_cols = ['date_emprunt', 'date_retour_prevue', 'date_retour_effective']
    for col in date_cols:
        df[col] = pd.to_datetime(df[col], errors='coerce')
    
    # Suppression des NaN
    df = df.dropna(subset=['utilisateur_id', 'livre_id', 'date_emprunt'])
    
    # Features temporelles
    df['annee'] = df['date_emprunt'].dt.year
    df['mois'] = df['date_emprunt'].dt.month
    df['jour_semaine'] = df['date_emprunt'].dt.dayofweek
    
    # Durée d'emprunt
    df['duree_emprunt'] = (df['date_retour_effective'] - df['date_emprunt']).dt.days
    df['duree_emprunt'] = df['duree_emprunt'].fillna(0).clip(0, 365)
    
    # Retard
    df['est_en_retard'] = ((df['date_retour_effective'] > df['date_retour_prevue']) & 
                           (df['date_retour_effective'].notna())).astype(int)
    
    # Encodage type utilisateur
    type_mapping = {'Etudiant': 0, 'Professeur': 1, 'Personnel': 2}
    df['utilisateur_type_code'] = df['utilisateur_type'].map(type_mapping)
    
    # Rating implicite (basé sur nombre d'emprunts)
    rating_weights = df.groupby(['utilisateur_id', 'livre_id']).size().reset_index(name='count')
    rating_weights['rating'] = rating_weights['count'].clip(1, 5)
    df = df.merge(rating_weights[['utilisateur_id', 'livre_id', 'rating']], 
                  on=['utilisateur_id', 'livre_id'])
    
    # Filtrage utilisateurs/livres actifs
    user_counts = df['utilisateur_id'].value_counts()
    active_users = user_counts[user_counts >= 3].index
    df = df[df['utilisateur_id'].isin(active_users)]
    
    book_counts = df['livre_id'].value_counts()
    popular_books = book_counts[book_counts >= 2].index
    df = df[df['livre_id'].isin(popular_books)]
    
    os.makedirs('data', exist_ok=True)
    df.to_csv('data/loans_clean.csv', index=False)
    
    print(f"✅ Données nettoyées: {len(df)} lignes")
    print(f"👥 Utilisateurs: {df['utilisateur_id'].nunique()}, Livres: {df['livre_id'].nunique()}")
    
    return df

if __name__ == "__main__":
    preprocess_loans()