import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3001';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const mapsApi = {
  searchPlaces: async (query: string, location?: { lat: number; lng: number }) => {
    const response = await api.post('/api/maps/search', { query, location });
    return response.data;
  },

  getPlaceDetails: async (placeId: string) => {
    const response = await api.get(`/api/maps/place/${placeId}`);
    return response.data;
  },

  geocodeAddress: async (address: string) => {
    const response = await api.post('/api/maps/geocode', { address });
    return response.data;
  },

  getDirectionsUrl: async (origin: { lat: number; lng: number }, destination: { lat: number; lng: number }) => {
    const response = await api.post('/api/maps/directions-url', { origin, destination });
    return response.data;
  },
};

export const llmApi = {
  chat: async (messages: any[], model?: string) => {
    const response = await api.post('/api/llm/chat', { messages, model });
    return response.data;
  },

  getModels: async () => {
    const response = await api.get('/api/llm/models');
    return response.data;
  },
};

export default api;
