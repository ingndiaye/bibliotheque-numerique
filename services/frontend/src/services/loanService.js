import { empruntClient } from './api';

export const loanService = {
  getAll: async (params = {}) => {
    const response = await empruntClient.get('/emprunts', { params });
    return response.data;
  },
  
  getByUser: async (userId) => {
    const response = await empruntClient.get(`/emprunts/utilisateur/${userId}`);
    return response.data;
  },
  
  getByBook: async (bookId) => {
    const response = await empruntClient.get(`/emprunts/livre/${bookId}`);
    return response.data;
  },
  
  getHistory: async (userId) => {
    const response = await empruntClient.get(`/emprunts/historique/${userId}`);
    return response.data;
  },
  
  create: async (data) => {
    const response = await empruntClient.post('/emprunts', data);
    return response.data;
  },
  
  returnBook: async (id) => {
    const response = await empruntClient.put(`/emprunts/${id}/retour`);
    return response.data;
  },
  
  checkLateReturns: async () => {
    const response = await empruntClient.get('/emprunts/retards');
    return response.data;
  },
  
  exportCSV: async () => {
    const response = await empruntClient.get('/emprunts/export/csv');
    return response.data;
  },
  
  getStatistics: async () => {
    const response = await empruntClient.get('/emprunts/statistiques');
    return response.data;
  }
};