import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { loanService } from '../services/loanService';

function LoanList() {
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterStatus, setFilterStatus] = useState('');
  const [stats, setStats] = useState(null);

  useEffect(() => {
    loadLoans();
    loadStats();
  }, [filterStatus]);

  const loadLoans = async () => {
    try {
      setLoading(true);
      const data = await loanService.getAll({ statut: filterStatus });
      setLoans(data.emprunts || data);
    } catch (err) {
      setError('Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const data = await loanService.getStatistics();
      setStats(data);
    } catch (err) {
      console.error('Erreur chargement stats:', err);
    }
  };

  const handleReturn = async (id) => {
    if (window.confirm('Confirmer le retour de ce livre ?')) {
      try {
        await loanService.returnBook(id);
        loadLoans();
        loadStats();
      } catch (err) {
        setError('Erreur lors du retour');
      }
    }
  };

  const handleCheckLate = async () => {
    try {
      const data = await loanService.checkLateReturns();
      alert(`${data.length} emprunt(s) en retard détecté(s)`);
      loadLoans();
    } catch (err) {
      setError('Erreur vérification retards');
    }
  };

  const getStatusBadge = (status) => {
    const colors = {
      'ACTIF': '#4caf50',
      'RETOURNE': '#9e9e9e',
      'EN_RETARD': '#f44336'
    };
    return (
      <span style={{ backgroundColor: colors[status] || '#757575', color: 'white', padding: '3px 8px', borderRadius: '12px', fontSize: '12px' }}>
        {status === 'ACTIF' ? 'En cours' : status === 'RETOURNE' ? 'Retourné' : 'En retard'}
      </span>
    );
  };

  if (loading) return <div className="loading">Chargement...</div>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h1>📖 Gestion des Emprunts</h1>
        <div>
          <button onClick={handleCheckLate} className="btn btn-danger" style={{ marginRight: '10px' }}>Vérifier retards</button>
          <Link to="/loans/add" className="btn btn-primary">+ Nouvel emprunt</Link>
        </div>
      </div>

      {stats && (
        <div className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '15px', marginBottom: '20px' }}>
          <div style={{ textAlign: 'center' }}>
            <h3>Total</h3>
            <p style={{ fontSize: '24px', fontWeight: 'bold' }}>{stats.total}</p>
          </div>
          <div style={{ textAlign: 'center' }}>
            <h3>Actifs</h3>
            <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#4caf50' }}>{stats.actifs}</p>
          </div>
          <div style={{ textAlign: 'center' }}>
            <h3>Retours</h3>
            <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#9e9e9e' }}>{stats.retournes}</p>
          </div>
          <div style={{ textAlign: 'center' }}>
            <h3>Retards</h3>
            <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#f44336' }}>{stats.retards}</p>
          </div>
        </div>
      )}

      <div className="card" style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <label>Filtrer par statut :</label>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} style={{ padding: '10px', borderRadius: '5px' }}>
            <option value="">Tous</option>
            <option value="ACTIF">En cours</option>
            <option value="RETOURNE">Retournés</option>
            <option value="EN_RETARD">En retard</option>
          </select>
          <button onClick={() => setFilterStatus('')} className="btn">Réinitialiser</button>
        </div>
      </div>

      <div className="card">
        {loans.length === 0 ? (
          <p style={{ textAlign: 'center' }}>Aucun emprunt trouvé</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Utilisateur</th>
                <th>Livre</th>
                <th>Date emprunt</th>
                <th>Retour prévu</th>
                <th>Retour effectif</th>
                <th>Statut</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loans.map(loan => (
                <tr key={loan.id}>
                  <td>{loan.id}</td>
                  <td>{loan.utilisateur_nom || loan.nom}</td>
                  <td>{loan.livre_titre || loan.titre}</td>
                  <td>{new Date(loan.date_emprunt).toLocaleDateString()}</td>
                  <td>{new Date(loan.date_retour_prevue).toLocaleDateString()}</td>
                  <td>{loan.date_retour_effective ? new Date(loan.date_retour_effective).toLocaleDateString() : '-'}</td>
                  <td>{getStatusBadge(loan.statut)}</td>
                  <td>
                    {loan.statut === 'ACTIF' && (
                      <button onClick={() => handleReturn(loan.id)} className="btn btn-success">Retourner</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default LoanList;