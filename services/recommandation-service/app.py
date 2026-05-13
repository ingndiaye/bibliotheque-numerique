from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
import pandas as pd
import numpy as np
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.feature_extraction.text import TfidfVectorizer
import httpx
import os
import random
from datetime import datetime

app = FastAPI(title="Service de Recommandation", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

EMPRUNT_SERVICE_URL = os.getenv('EMPRUNT_SERVICE_URL', 'http://emprunt-service:3003')
LIVRE_SERVICE_URL = os.getenv('LIVRE_SERVICE_URL', 'http://livre-service:3001')
UTILISATEUR_SERVICE_URL = os.getenv('UTILISATEUR_SERVICE_URL', 'http://utilisateur-service:3002')

book_cache = {}
tfidf_matrix = None
vectorizer = None

class RecommendationResponse(BaseModel):
    user_id: int
    user_name: Optional[str] = None
    recommendations: List[Dict[str, Any]]
    timestamp: datetime

class TrainResponse(BaseModel):
    message: str
    metrics: Dict[str, Any]
    timestamp: datetime

@app.on_event("startup")
async def startup_event():
    await load_cache()
    await build_recommendation_model()

async def load_cache():
    global book_cache
    async with httpx.AsyncClient(timeout=30.0) as client:
        try:
            response = await client.get(f"{LIVRE_SERVICE_URL}/livres?limit=1000")
            if response.status_code == 200:
                data = response.json()
                books = data.get('livres', [])
                book_cache = {book['id']: book for book in books}
                print(f"📚 {len(book_cache)} livres en cache")
        except Exception as e:
            print(f"Erreur chargement livres: {e}")

async def build_recommendation_model():
    global tfidf_matrix, vectorizer
    
    if not book_cache:
        return
    
    books_list = list(book_cache.values())
    
    book_texts = [
        f"{book.get('titre', '')} {book.get('auteur', '')} {book.get('categorie', '')}"
        for book in books_list
    ]
    
    vectorizer = TfidfVectorizer(stop_words='english', max_features=100)
    tfidf_matrix_sparse = vectorizer.fit_transform(book_texts)
    
    # Convertir en array numpy dès le départ
    tfidf_matrix = tfidf_matrix_sparse.toarray()
    
    print(f"✅ Modèle de similarité construit avec {len(books_list)} livres")

async def load_user_history(user_id: int):
    async with httpx.AsyncClient(timeout=10.0) as client:
        try:
            response = await client.get(f"{EMPRUNT_SERVICE_URL}/emprunts/historique/{user_id}")
            if response.status_code == 200:
                history = response.json()
                return [h['livre_id'] for h in history if h.get('livre_id')]
        except Exception as e:
            print(f"Erreur chargement historique: {e}")
    return []

def get_similar_books(book_ids, n_recommendations=10):
    if not book_ids or tfidf_matrix is None:
        return []
    
    books_list = list(book_cache.keys())
    book_indices = []
    
    for book_id in book_ids:
        if book_id in books_list:
            idx = books_list.index(book_id)
            book_indices.append(idx)
    
    if not book_indices:
        return []
    
    # S'assurer que tfidf_matrix est un array numpy
    if isinstance(tfidf_matrix, np.matrix):
        tfidf_array = np.asarray(tfidf_matrix)
    else:
        tfidf_array = tfidf_matrix
    
    # Profil utilisateur
    user_profile = tfidf_array[book_indices].mean(axis=0)
    
    if user_profile.ndim == 1:
        user_profile = user_profile.reshape(1, -1)
    
    # Calculer les similarités
    similarities = cosine_similarity(user_profile, tfidf_array).flatten()
    
    # Exclure les livres déjà lus
    for idx in book_indices:
        if idx < len(similarities):
            similarities[idx] = -1
    
    # Obtenir les top recommendations
    top_indices = similarities.argsort()[-n_recommendations:][::-1]
    top_indices = [i for i in top_indices if i < len(similarities) and similarities[i] > 0]
    
    recommendations = []
    for idx in top_indices:
        if idx < len(books_list):
            book_id = books_list[idx]
            book = book_cache.get(book_id, {})
            recommendations.append({
                'livre_id': book_id,
                'titre': book.get('titre', 'Inconnu'),
                'auteur': book.get('auteur', 'Inconnu'),
                'categorie': book.get('categorie', 'Inconnu'),
                'score': round(float(similarities[idx]), 4),
                'isbn': book.get('isbn', '')
            })
    
    return recommendations

def get_popular_books(n=10):
    all_books = list(book_cache.values())
    if not all_books:
        return []
    
    random.shuffle(all_books)
    
    recommendations = []
    for book in all_books[:n]:
        recommendations.append({
            'livre_id': book.get('id'),
            'titre': book.get('titre', 'Inconnu'),
            'auteur': book.get('auteur', 'Inconnu'),
            'categorie': book.get('categorie', 'Inconnu'),
            'score': round(random.uniform(0.5, 0.9), 4),
            'isbn': book.get('isbn', '')
        })
    return recommendations

async def get_user_name(user_id: int) -> str:
    """Récupère le nom de l'utilisateur"""
    async with httpx.AsyncClient(timeout=10.0) as client:
        try:
            response = await client.get(f"{UTILISATEUR_SERVICE_URL}/utilisateurs/{user_id}")
            if response.status_code == 200:
                user_data = response.json()
                return user_data.get('nom', 'Utilisateur inconnu')
        except Exception as e:
            print(f"Erreur récupération utilisateur {user_id}: {e}")
    return "Utilisateur inconnu"

@app.get("/recommendations/{user_id}", response_model=RecommendationResponse)
async def get_recommendations(user_id: int, n: int = 10):
    # Charger l'historique de l'utilisateur
    borrowed_books = await load_user_history(user_id)
    
    if not borrowed_books:
        recommendations = get_popular_books(n)
    else:
        recommendations = get_similar_books(borrowed_books, n)
    
    # Obtenir le nom de l'utilisateur
    user_name = await get_user_name(user_id)
    
    return RecommendationResponse(
        user_id=user_id,
        user_name=user_name,
        recommendations=recommendations,
        timestamp=datetime.now()
    )

@app.post("/train", response_model=TrainResponse)
async def train_model():
    await load_cache()
    await build_recommendation_model()
    return TrainResponse(
        message="Modèle de recommandation reconstruit avec succès",
        metrics={
            "n_books": len(book_cache),
            "model_type": "Content-based (TF-IDF + Cosine Similarity)"
        },
        timestamp=datetime.now()
    )

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "model_loaded": tfidf_matrix is not None,
        "books_cached": len(book_cache)
    }

@app.get("/model/info")
async def get_model_info():
    return {
        "status": "loaded" if tfidf_matrix is not None else "not_loaded",
        "model_type": "Content-based Filtering",
        "n_books": len(book_cache),
        "features": tfidf_matrix.shape[1] if tfidf_matrix is not None else 0
    }

@app.post("/refresh-cache")
async def refresh_cache():
    await load_cache()
    await build_recommendation_model()
    return {"message": "Cache actualisé", "books": len(book_cache)}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv('PORT', 8000)))