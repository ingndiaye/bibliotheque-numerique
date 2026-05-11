import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import BookList from './components/BookList';
import BookForm from './components/BookForm';
import UserList from './components/UserList';
import UserForm from './components/UserForm';
import LoanList from './components/LoanList';
import LoanForm from './components/LoanForm';
import Recommendations from './components/Recommendations';
import Statistics from './components/Statistics';

function App() {
  const [activeTab, setActiveTab] = useState('books');

  return (
    <Router>
      <div>
        <nav className="navbar">
          <div className="container">
            <Link to="/" onClick={() => setActiveTab('books')}>📚 Livres</Link>
            <Link to="/users" onClick={() => setActiveTab('users')}>👥 Utilisateurs</Link>
            <Link to="/loans" onClick={() => setActiveTab('loans')}>📖 Emprunts</Link>
            <Link to="/recommendations" onClick={() => setActiveTab('recommendations')}>⭐ Recommandations</Link>
            <Link to="/statistics" onClick={() => setActiveTab('statistics')}>📊 Statistiques</Link>
          </div>
        </nav>

        <div className="container">
          <Routes>
            <Route path="/" element={<BookList />} />
            <Route path="/books/add" element={<BookForm />} />
            <Route path="/books/edit/:id" element={<BookForm />} />
            <Route path="/users" element={<UserList />} />
            <Route path="/users/add" element={<UserForm />} />
            <Route path="/users/edit/:id" element={<UserForm />} />
            <Route path="/loans" element={<LoanList />} />
            <Route path="/loans/add" element={<LoanForm />} />
            <Route path="/recommendations" element={<Recommendations />} />
            <Route path="/statistics" element={<Statistics />} />
          </Routes>
        </div>
      </div>
    </Router>
  );
}

export default App;