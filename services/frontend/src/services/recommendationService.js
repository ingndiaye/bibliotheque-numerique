import { recoClient } from './api';

export const recommendationService = {
  getRecommendations: async (userId, n = 10) => {
    const response = await recoClient.get(`/recommendations/${userId}`, { params: { n } });
    return response.data;
  },
  
  trainModel: async () => {
    const response = await recoClient.post('/train');
    return response.data;
  },
  
  getModelInfo: async () => {
    const response = await recoClient.get('/model/info');
    return response.data;
  },
  
  refreshCache: async () => {
    const response = await recoClient.post('/refresh-cache');
    return response.data;
  },
  
  healthCheck: async () => {
    const response = await recoClient.get('/health');
    return response.data;
  }
};