import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { loanService } from '../services/loanService';
import { userService } from '../services/userService';
import { bookService } from '../services/bookService';

function LoanForm() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [users, setUsers] = useState([]);
  const [books, setBooks] = useState([]);
  const [formData, setFormData] = useState({
    utilisateur_id: '',
    livre_id: '',
    date_retour_prevue: ''
  });

  useEffect(() => {
    loadUsers();
    loadBooks();
  }, []);

  const loadUsers = async () => {
    try {
      const data = await userService.getAll();
      setUsers(data.utilisateurs || data);
    } catch (err) {
      setError('Erreur chargement utilisateurs');
    }
  };

  const loadBooks = async () => {
    try {
      const data = await bookService.getAll();
      setBooks(data.livres || data);
    } catch (err) {
      setError('Erreur chargement livres');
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
      await loanService.create(formData);
      navigate('/loans');
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur lors de l\'emprunt');
    } finally {
      setLoading(false);
    }
  };

  const getMinDate = () => {
    const date = new Date();
    date.setDate(date.getDate() + 1);
    return date.toISOString().split('T')[0];
  };

  return (
    <div className="card">
      <h1>➕ Nouvel Emprunt</h1>
      {error && <div className="error">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Utilisateur *</label>
          <select name="utilisateur_id" value={formData.utilisateur_id} onChange={handleChange} required>
            <option value="">Sélectionner un utilisateur</option>
            {users.map(user => (
              <option key={user.id} value={user.id}>{user.nom} ({user.type})</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label>Livre *</label>
          <select name="livre_id" value={formData.livre_id} onChange={handleChange} required>
            <option value="">Sélectionner un livre</option>
            {books.map(book => (
              <option key={book.id} value={book.id}>{book.titre} - {book.auteur}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label>Date de retour prévue *</label>
          <input type="date" name="date_retour_prevue" value={formData.date_retour_prevue} onChange={handleChange} min={getMinDate()} required />
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Enregistrement...' : 'Emprunter'}
          </button>
          <button type="button" onClick={() => navigate('/loans')} className="btn">Annuler</button>
        </div>
      </form>
    </div>
  );
}

export default LoanForm;