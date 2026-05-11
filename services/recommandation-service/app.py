from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
import pickle
import pandas as pd
import numpy as np
import httpx
import os
from datetime import datetime
import asyncio
import subprocess
import json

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
MODEL_PATH = os.getenv('MODEL_PATH', '/app/models/model.pkl')

model = None
book_cache = {}
user_cache = {}

class RecommendationResponse(BaseModel):
    user_id: int
    user_name: Optional[str]
    recommendations: List[Dict[str, Any]]
    timestamp: datetime
    model_version: str

class TrainResponse(BaseModel):
    message: str
    metrics: Dict[str, Any]
    timestamp: datetime

class HealthResponse(BaseModel):
    status: str
    model_loaded: bool
    books_cached: int
    users_cached: int

def load_model():
    global model
    try:
        if os.path.exists(MODEL_PATH):
            with open(MODEL_PATH, 'rb') as f:
                model = pickle.load(f)
            print(f"✅ Modèle chargé depuis {MODEL_PATH}")
            return True
        else:
            print(f"⚠️ Modèle non trouvé: {MODEL_PATH}")
            return False
    except Exception as e:
        print(f"❌ Erreur chargement modèle: {e}")
        return False

@app.on_event("startup")
async def startup_event():
    load_model()
    await load_cache()

async def load_cache():
    global book_cache, user_cache
    async with httpx.AsyncClient(timeout=30.0) as client:
        try:
            response = await client.get(f"{LIVRE_SERVICE_URL}/livres?limit=1000")
            if response.status_code == 200:
                books = response.json().get('livres', [])
                book_cache = {book['id']: book for book in books}
                print(f"📚 {len(book_cache)} livres en cache")
        except Exception as e:
            print(f"Erreur chargement livres: {e}")
        
        try:
            response = await client.get(f"{UTILISATEUR_SERVICE_URL}/utilisateurs?limit=1000")
            if response.status_code == 200:
                users = response.json().get('utilisateurs', [])
                user_cache = {user['id']: user for user in users}
                print(f"👥 {len(user_cache)} utilisateurs en cache")
        except Exception as e:
            print(f"Erreur chargement utilisateurs: {e}")

@app.get("/health", response_model=HealthResponse)
async def health_check():
    return HealthResponse(
        status="healthy",
        model_loaded=model is not None,
        books_cached=len(book_cache),
        users_cached=len(user_cache)
    )

@app.get("/recommendations/{user_id}", response_model=RecommendationResponse)
async def get_recommendations(user_id: int, n: int = 10):
    if model is None:
        raise HTTPException(status_code=503, detail="Modèle non chargé")
    
    if user_id not in user_cache:
        async with httpx.AsyncClient() as client:
            try:
                response = await client.get(f"{UTILISATEUR_SERVICE_URL}/utilisateurs/{user_id}")
                if response.status_code == 404:
                    raise HTTPException(status_code=404, detail="Utilisateur non trouvé")
                user_cache[user_id] = response.json()
            except Exception as e:
                raise HTTPException(status_code=500, detail=f"Erreur vérification utilisateur: {e}")
    
    async with httpx.AsyncClient() as client:
        try:
            history_response = await client.get(f"{EMPRUNT_SERVICE_URL}/emprunts/historique/{user_id}")
            history = history_response.json() if history_response.status_code == 200 else []
        except Exception as e:
            history = []
    
    borrowed_books = {h['livre_id'] for h in history if h['statut'] != 'RETOURNE'}
    
    all_books = list(book_cache.keys())
    predictions = []
    
    for book_id in all_books:
        if book_id in borrowed_books:
            continue
        pred = model.predict(user_id, book_id)
        predictions.append((book_id, pred.est))
    
    predictions.sort(key=lambda x: x[1], reverse=True)
    top_predictions = predictions[:n]
    
    recommendations = []
    for book_id, score in top_predictions:
        book = book_cache.get(book_id, {})
        recommendations.append({
            'livre_id': book_id,
            'titre': book.get('titre', 'Inconnu'),
            'auteur': book.get('auteur', 'Inconnu'),
            'categorie': book.get('categorie', 'Inconnu'),
            'score': round(score, 4),
            'isbn': book.get('isbn', '')
        })
    
    model_version = os.path.basename(MODEL_PATH) if MODEL_PATH else "unknown"
    
    return RecommendationResponse(
        user_id=user_id,
        user_name=user_cache.get(user_id, {}).get('nom'),
        recommendations=recommendations,
        timestamp=datetime.now(),
        model_version=model_version
    )

@app.post("/train", response_model=TrainResponse)
async def train_model_endpoint(background_tasks: BackgroundTasks):
    background_tasks.add_task(run_training_pipeline)
    return TrainResponse(
        message="Entraînement démarré en arrière-plan",
        metrics={},
        timestamp=datetime.now()
    )

def run_training_pipeline():
    try:
        subprocess.run(["dvc", "repro"], cwd="/app", check=True)
        load_model()
        print("✅ Entraînement terminé avec succès")
    except subprocess.CalledProcessError as e:
        print(f"❌ Erreur entraînement: {e}")

@app.post("/refresh-cache")
async def refresh_cache():
    await load_cache()
    return {"message": "Cache actualisé", "books": len(book_cache), "users": len(user_cache)}

@app.get("/model/info")
async def get_model_info():
    if model is None:
        return {"status": "no_model"}
    
    metrics_path = "/app/models/metrics.json"
    metrics = {}
    if os.path.exists(metrics_path):
        with open(metrics_path, 'r') as f:
            metrics = json.load(f)
    
    return {
        "status": "loaded",
        "model_type": "SVD",
        "metrics": metrics,
        "cache": {
            "books": len(book_cache),
            "users": len(user_cache)
        }
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv('PORT', 8000)))