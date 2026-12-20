import { api, data } from './client';

export const announcementsApi = {
  // Últimos anuncios de todos mis cursos
  feed: (limit = 5) => data(api.get('/announcements/feed', { params: { limit } })),
  // Anuncios de un curso: { data, meta }
  list: (courseId, params) => api.get(`/courses/${courseId}/announcements`, { params }).then((res) => res.data),
  create: (courseId, payload) => data(api.post(`/courses/${courseId}/announcements`, payload)),
  update: (id, payload) => data(api.put(`/announcements/${id}`, payload)),
  remove: (id) => api.delete(`/announcements/${id}`),
};
