import { api, data } from './client';

// Gestión de usuarios (solo administradores)
export const usersApi = {
  // Devuelve { data, meta } (paginado)
  list: (params) => api.get('/users', { params }).then((res) => res.data),
  get: (id) => data(api.get(`/users/${id}`)),
  create: (payload) => data(api.post('/users', payload)),
  update: (id, payload) => data(api.put(`/users/${id}`, payload)),
  setStatus: (id, isActive) => data(api.patch(`/users/${id}/status`, { isActive })),
  remove: (id) => api.delete(`/users/${id}`),
};
