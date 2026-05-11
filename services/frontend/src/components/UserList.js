import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { userService } from '../services/userService';

function UserList() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterType, setFilterType] = useState('');

  useEffect(() => {
    loadUsers();
  }, [filterType]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const data = await userService.getAll();
      let filteredData = data.utilisateurs || data;
      if (filterType) {
        filteredData = filteredData.filter(u => u.type === filterType);
      }
      setUsers(filteredData);
      setError(null);
    } catch (err) {
      setError('Erreur lors du chargement des utilisateurs');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cet utilisateur ?')) {
      try {
        await userService.delete(id);
        loadUsers();
      } catch (err) {
        setError('Erreur lors de la suppression');
      }
    }
  };

  const getTypeColor = (type) => {
    switch(type) {
      case 'Etudiant': return '#4caf50';
      case 'Professeur': return '#2196f3';
      case 'Personnel': return '#ff9800';
      default: return '#9e9e9e';
    }
  };

  if (loading) return <div className="loading">Chargement...</div>;
  if (error) return <div className="error">{error}</div>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h1>👥 Utilisateurs</h1>
        <Link to="/users/add" className="btn btn-primary">+ Ajouter un utilisateur</Link>
      </div>

      <div className="card" style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <label>Filtrer par type :</label>
          <select value={filterType} onChange={(e) => setFilterType(e.target.value)} style={{ padding: '10px', borderRadius: '5px' }}>
            <option value="">Tous</option>
            <option value="Etudiant">Étudiant</option>
            <option value="Professeur">Professeur</option>
            <option value="Personnel">Personnel</option>
          </select>
          <button onClick={() => setFilterType('')} className="btn">Réinitialiser</button>
        </div>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Nom</th>
              <th>Email</th>
              <th>Type</th>
              <th>Téléphone</th>
              <th>Date inscription</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map(user => (
              <tr key={user.id}>
                <td>{user.id}</td>
                <td>{user.nom}</td>
                <td>{user.email}</td>
                <td>
                  <span style={{ 
                    backgroundColor: getTypeColor(user.type), 
                    color: 'white', 
                    padding: '3px 8px', 
                    borderRadius: '12px',
                    fontSize: '12px'
                  }}>
                    {user.type}
                  </span>
                </td>
                <td>{user.telephone || '-'}</td>
                <td>{new Date(user.date_inscription).toLocaleDateString()}</td>
                <td>
                  <Link to={`/users/edit/${user.id}`} className="btn btn-primary" style={{ marginRight: '10px' }}>Modifier</Link>
                  <button onClick={() => handleDelete(user.id)} className="btn btn-danger">Supprimer</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default UserList;