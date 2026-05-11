import { utilisateurClient } from './api';

export const userService = {
  getAll: async (params = {}) => {
    const response = await utilisateurClient.get('/utilisateurs', { params });
    return response.data;
  },
  
  getById: async (id) => {
    const response = await utilisateurClient.get(`/utilisateurs/${id}`);
    return response.data;
  },
  
  getByEmail: async (email) => {
    const response = await utilisateurClient.get(`/utilisateurs/email/${email}`);
    return response.data;
  },
  
  getByType: async (type) => {
    const response = await utilisateurClient.get(`/utilisateurs/type/${type}`);
    return response.data;
  },
  
  create: async (data) => {
    const response = await utilisateurClient.post('/utilisateurs', data);
    return response.data;
  },
  
  update: async (id, data) => {
    const response = await utilisateurClient.put(`/utilisateurs/${id}`, data);
    return response.data;
  },
  
  delete: async (id) => {
    const response = await utilisateurClient.delete(`/utilisateurs/${id}`);
    return response.data;
  }
};