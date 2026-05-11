import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { userService } from '../services/userService';

function UserForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [formData, setFormData] = useState({
    nom: '',
    email: '',
    type: 'Etudiant',
    adresse: '',
    telephone: '',
    mot_de_passe: ''
  });

  useEffect(() => {
    if (id) {
      loadUser();
    }
  }, [id]);

  const loadUser = async () => {
    try {
      setLoading(true);
      const data = await userService.getById(id);
      setFormData({ ...data, mot_de_passe: '' });
    } catch (err) {
      setError('Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      if (id) {
        await userService.update(id, formData);
      } else {
        await userService.create(formData);
      }
      navigate('/users');
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur lors de l\'enregistrement');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <h1>{id ? '✏️ Modifier utilisateur' : '➕ Ajouter un utilisateur'}</h1>
      {error && <div className="error">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Nom complet *</label>
          <input type="text" name="nom" value={formData.nom} onChange={handleChange} required />
        </div>
        <div className="form-group">
          <label>Email *</label>
          <input type="email" name="email" value={formData.email} onChange={handleChange} required />
        </div>
        <div className="form-group">
          <label>Type *</label>
          <select name="type" value={formData.type} onChange={handleChange} required>
            <option value="Etudiant">Étudiant</option>
            <option value="Professeur">Professeur</option>
            <option value="Personnel">Personnel</option>
          </select>
        </div>
        <div className="form-group">
          <label>Téléphone</label>
          <input type="tel" name="telephone" value={formData.telephone} onChange={handleChange} />
        </div>
        <div className="form-group">
          <label>Adresse</label>
          <textarea name="adresse" value={formData.adresse} onChange={handleChange} rows="2"></textarea>
        </div>
        <div className="form-group">
          <label>{id ? 'Nouveau mot de passe (laisser vide pour ne pas modifier)' : 'Mot de passe *'}</label>
          <input type="password" name="mot_de_passe" value={formData.mot_de_passe} onChange={handleChange} required={!id} />
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Enregistrement...' : 'Enregistrer'}
          </button>
          <button type="button" onClick={() => navigate('/users')} className="btn">Annuler</button>
        </div>
      </form>
    </div>
  );
}

export default UserForm;