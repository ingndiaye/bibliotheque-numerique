import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { bookService } from '../services/bookService';

function BookForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [formData, setFormData] = useState({
    titre: '',
    auteur: '',
    isbn: '',
    categorie: '',
    annee_publication: '',
    quantite: 1,
    editeur: '',
    description: ''
  });

  useEffect(() => {
    if (id) {
      loadBook();
    }
  }, [id]);

  const loadBook = async () => {
    try {
      setLoading(true);
      const data = await bookService.getById(id);
      setFormData(data);
    } catch (err) {
      setError('Erreur lors du chargement du livre');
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
        await bookService.update(id, formData);
      } else {
        await bookService.create(formData);
      }
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur lors de l\'enregistrement');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loading">Chargement...</div>;

  return (
    <div className="card">
      <h1>{id ? '✏️ Modifier le livre' : '➕ Ajouter un livre'}</h1>
      {error && <div className="error">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Titre *</label>
          <input type="text" name="titre" value={formData.titre} onChange={handleChange} required />
        </div>
        <div className="form-group">
          <label>Auteur *</label>
          <input type="text" name="auteur" value={formData.auteur} onChange={handleChange} required />
        </div>
        <div className="form-group">
          <label>ISBN (13 chiffres) *</label>
          <input type="text" name="isbn" value={formData.isbn} onChange={handleChange} maxLength="13" required />
        </div>
        <div className="form-group">
          <label>Catégorie *</label>
          <select name="categorie" value={formData.categorie} onChange={handleChange} required>
            <option value="">Sélectionner</option>
            <option value="Informatique">Informatique</option>
            <option value="Programmation">Programmation</option>
            <option value="Intelligence Artificielle">Intelligence Artificielle</option>
            <option value="Réseaux">Réseaux</option>
            <option value="Mathématiques">Mathématiques</option>
          </select>
        </div>
        <div className="form-group">
          <label>Année de publication</label>
          <input type="number" name="annee_publication" value={formData.annee_publication} onChange={handleChange} />
        </div>
        <div className="form-group">
          <label>Quantité</label>
          <input type="number" name="quantite" value={formData.quantite} onChange={handleChange} min="0" />
        </div>
        <div className="form-group">
          <label>Éditeur</label>
          <input type="text" name="editeur" value={formData.editeur} onChange={handleChange} />
        </div>
        <div className="form-group">
          <label>Description</label>
          <textarea name="description" value={formData.description} onChange={handleChange} rows="4"></textarea>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Enregistrement...' : 'Enregistrer'}
          </button>
          <button type="button" onClick={() => navigate('/')} className="btn">Annuler</button>
        </div>
      </form>
    </div>
  );
}

export default BookForm;