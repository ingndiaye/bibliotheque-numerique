import { livreClient } from './api';

export const bookService = {
  getAll: async (params = {}) => {
    const response = await livreClient.get('/livres', { params });
    return response.data;
  },
  
  getById: async (id) => {
    const response = await livreClient.get(`/livres/${id}`);
    return response.data;
  },
  
  search: async (params) => {
    const response = await livreClient.get('/livres/search', { params });
    return response.data;
  },
  
  create: async (data) => {
    const response = await livreClient.post('/livres', data);
    return response.data;
  },
  
  update: async (id, data) => {
    const response = await livreClient.put(`/livres/${id}`, data);
    return response.data;
  },
  
  delete: async (id) => {
    const response = await livreClient.delete(`/livres/${id}`);
    return response.data;
  },
  
  getCategories: async () => {
    const response = await livreClient.get('/livres/categories');
    return response.data;
  }
};