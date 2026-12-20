import { api, data } from './client';

export const forumsApi = {
  list: (courseId) => data(api.get(`/courses/${courseId}/forums`)),
  create: (courseId, payload) => data(api.post(`/courses/${courseId}/forums`, payload)),
  update: (id, payload) => data(api.put(`/forums/${id}`, payload)),
  remove: (id) => api.delete(`/forums/${id}`),
  // { data: hilos, meta, forum: { ..., canCreateThread } }
  threads: (forumId, params) => api.get(`/forums/${forumId}/threads`, { params }).then((res) => res.data),
  createThread: (forumId, payload) => data(api.post(`/forums/${forumId}/threads`, payload)),
};

export const threadsApi = {
  // Hilo con sus mensajes en árbol y los permisos del usuario
  get: (id) => data(api.get(`/threads/${id}`)),
  update: (id, payload) => data(api.put(`/threads/${id}`, payload)),
  moderate: (id, payload) => data(api.patch(`/threads/${id}/moderate`, payload)),
  remove: (id) => api.delete(`/threads/${id}`),
  reply: (id, payload) => data(api.post(`/threads/${id}/posts`, payload)),
};

export const postsApi = {
  update: (id, payload) => data(api.put(`/posts/${id}`, payload)),
  remove: (id) => api.delete(`/posts/${id}`),
};
