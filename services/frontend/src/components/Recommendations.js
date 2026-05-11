import React, { useState } from 'react';
import { recommendationService } from '../services/recommendationService';

function Recommendations() {
  const [userId, setUserId] = useState('');
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [training, setTraining] = useState(false);
  const [modelInfo, setModelInfo] = useState(null);

  const handleGetRecommendations = async () => {
    if (!userId) {
      setError('Veuillez entrer un ID utilisateur');
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const data = await recommendationService.getRecommendations(userId);
      setRecommendations(data.recommendations || []);
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur lors de la récupération des recommandations');
    } finally {
      setLoading(false);
    }
  };

  const handleTrainModel = async () => {
    try {
      setTraining(true);
      await recommendationService.trainModel();
      alert('Entraînement du modèle démarré !');
      setTimeout(() => loadModelInfo(), 5000);
    } catch (err) {
      setError('Erreur lors de l\'entraînement');
    } finally {
      setTraining(false);
    }
  };

  const loadModelInfo = async () => {
    try {
      const info = await recommendationService.getModelInfo();
      setModelInfo(info);
    } catch (err) {
      console.error('Erreur chargement infos modèle:', err);
    }
  };

  return (
    <div>
      <h1>⭐ Recommandations Personnalisées</h1>

      <div className="card" style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '20px' }}>
          <input
            type="number"
            placeholder="ID Utilisateur"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            style={{ padding: '10px', width: '200px', borderRadius: '5px', border: '1px solid #ddd' }}
          />
          <button onClick={handleGetRecommendations} className="btn btn-primary" disabled={loading}>
            {loading ? 'Chargement...' : 'Obtenir recommandations'}
          </button>
          <button onClick={handleTrainModel} className="btn btn-success" disabled={training}>
            {training ? 'Entraînement...' : '🔄 Ré-entraîner le modèle'}
          </button>
          <button onClick={loadModelInfo} className="btn">Info modèle</button>
        </div>

        {error && <div className="error">{error}</div>}
      </div>

      {modelInfo && modelInfo.status === 'loaded' && (
        <div className="card" style={{ marginBottom: '20px', backgroundColor: '#e3f2fd' }}>
          <h3>📊 Informations du modèle</h3>
          <p><strong>Type:</strong> {modelInfo.model_type}</p>
          {modelInfo.metrics && (
            <>
              <p><strong>RMSE:</strong> {modelInfo.metrics.rmse?.toFixed(4)}</p>
              <p><strong>MAE:</strong> {modelInfo.metrics.mae?.toFixed(4)}</p>
              <p><strong>Date entraînement:</strong> {new Date(modelInfo.metrics.training_date).toLocaleString()}</p>
            </>
          )}
          <p><strong>Livres en cache:</strong> {modelInfo.cache?.books}</p>
          <p><strong>Utilisateurs en cache:</strong> {modelInfo.cache?.users}</p>
        </div>
      )}

      {recommendations.length > 0 && (
        <div className="card">
          <h2>📚 Livres recommandés pour l'utilisateur #{userId}</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '15px', marginTop: '20px' }}>
            {recommendations.map((rec, index) => (
              <div key={index} style={{ border: '1px solid #ddd', borderRadius: '8px', padding: '15px', backgroundColor: '#f9f9f9' }}>
                <div style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '10px' }}>
                  #{index + 1} - {rec.titre}
                </div>
                <div style={{ color: '#666', marginBottom: '5px' }}>
                  <strong>Auteur:</strong> {rec.auteur}
                </div>
                <div style={{ color: '#666', marginBottom: '5px' }}>
                  <strong>Catégorie:</strong> {rec.categorie}
                </div>
                <div style={{ color: '#4caf50', fontWeight: 'bold' }}>
                  <strong>Score:</strong> {rec.score}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {recommendations.length === 0 && userId && !loading && !error && (
        <div className="card" style={{ textAlign: 'center' }}>
          <p>Aucune recommandation disponible pour cet utilisateur.</p>
        </div>
      )}
    </div>
  );
}

export default Recommendations;