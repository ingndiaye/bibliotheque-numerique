import axios from 'axios';

const LIVRE_API = process.env.REACT_APP_LIVRE_API || 'http://localhost:3001';
const UTILISATEUR_API = process.env.REACT_APP_UTILISATEUR_API || 'http://localhost:3002';
const EMPRUNT_API = process.env.REACT_APP_EMPRUNT_API || 'http://localhost:3003';
const RECO_API = process.env.REACT_APP_RECO_API || 'http://localhost:8000';

export const livreClient = axios.create({
  baseURL: LIVRE_API,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' }
});

export const utilisateurClient = axios.create({
  baseURL: UTILISATEUR_API,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' }
});

export const empruntClient = axios.create({
  baseURL: EMPRUNT_API,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' }
});

export const recoClient = axios.create({
  baseURL: RECO_API,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' }
});

// Intercepteurs d'erreur
const errorInterceptor = (error) => {
  console.error('API Error:', error.response?.data || error.message);
  return Promise.reject(error);
};

livreClient.interceptors.response.use(response => response, errorInterceptor);
utilisateurClient.interceptors.response.use(response => response, errorInterceptor);
empruntClient.interceptors.response.use(response => response, errorInterceptor);
recoClient.interceptors.response.use(response => response, errorInterceptor);