import React, { useState, useEffect } from 'react';
import { bookService } from '../services/bookService';
import { userService } from '../services/userService';
import { loanService } from '../services/loanService';
import { recommendationService } from '../services/recommendationService';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell,
  LineChart, Line, ResponsiveContainer
} from 'recharts';

function Statistics() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    books: { total: 0, parCategorie: [] },
    users: { total: 0, parType: [] },
    loans: { total: 0, actifs: 0, retards: 0, retournes: 0, parMois: [] }
  });

  useEffect(() => {
    loadStatistics();
  }, []);

  const loadStatistics = async () => {
    try {
      setLoading(true);
      
      // Livres
      const booksData = await bookService.getAll();
      const books = booksData.livres || booksData;
      const categories = {};
      books.forEach(book => {
        categories[book.categorie] = (categories[book.categorie] || 0) + 1;
      });
      
      // Utilisateurs
      const usersData = await userService.getAll();
      const users = usersData.utilisateurs || usersData;
      const userTypes = {};
      users.forEach(user => {
        userTypes[user.type] = (userTypes[user.type] || 0) + 1;
      });
      
      // Emprunts
      const loansStats = await loanService.getStatistics();
      
      setStats({
        books: {
          total: books.length,
          parCategorie: Object.entries(categories).map(([name, value]) => ({ name, value }))
        },
        users: {
          total: users.length,
          parType: Object.entries(userTypes).map(([name, value]) => ({ name, value }))
        },
        loans: loansStats
      });
    } catch (err) {
      console.error('Erreur chargement statistiques:', err);
    } finally {
      setLoading(false);
    }
  };

  const COLORS = ['#1976d2', '#4caf50', '#ff9800', '#9c27b0', '#f44336'];

  if (loading) return <div className="loading">Chargement des statistiques...</div>;

  return (
    <div>
      <h1>📊 Tableau de Bord</h1>

      {/* Cartes KPI */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '30px' }}>
        <div className="card" style={{ textAlign: 'center' }}>
          <h3>📚 Livres</h3>
          <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#1976d2' }}>{stats.books.total}</p>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <h3>👥 Utilisateurs</h3>
          <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#4caf50' }}>{stats.users.total}</p>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <h3>📖 Emprunts</h3>
          <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#ff9800' }}>{stats.loans.total}</p>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <h3>⚠️ Retards</h3>
          <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#f44336' }}>{stats.loans.retards || 0}</p>
        </div>
      </div>

      {/* Graphiques */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px' }}>
        {/* Livres par catégorie */}
        <div className="card">
          <h3>Livres par Catégorie</h3>
          {stats.books.parCategorie.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={stats.books.parCategorie}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" angle={-45} textAnchor="end" height={80} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" fill="#1976d2" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p>Aucune donnée</p>
          )}
        </div>

        {/* Utilisateurs par type */}
        <div className="card">
          <h3>Utilisateurs par Type</h3>
          {stats.users.parType.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={stats.users.parType}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {stats.users.parType.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p>Aucune donnée</p>
          )}
        </div>

        {/* Emprunts par mois */}
        {stats.loans.par_mois && stats.loans.par_mois.length > 0 && (
          <div className="card" style={{ gridColumn: 'span 2' }}>
            <h3>Évolution des Emprunts</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={stats.loans.par_mois.map(item => ({
                mois: new Date(item.mois).toLocaleDateString('fr-FR', { month: 'short' }),
                total: parseInt(item.total)
              }))}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="mois" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="total" stroke="#1976d2" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Statuts emprunts */}
        <div className="card" style={{ gridColumn: 'span 2' }}>
          <h3>Distribution des Emprunts</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart
              data={[
                { statut: 'Actifs', count: stats.loans.actifs || 0 },
                { statut: 'Retournés', count: stats.loans.retournes || 0 },
                { statut: 'En retard', count: stats.loans.retards || 0 }
              ]}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="statut" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#ff9800" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

export default Statistics;