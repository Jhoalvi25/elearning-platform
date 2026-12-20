import { api, data } from './client';

const upload = (file) => {
  const form = new FormData();
  form.append('file', file);
  return form;
};

export const coursesApi = {
  // Devuelve { data, meta } (paginado)
  list: (params) => api.get('/courses', { params }).then((res) => res.data),
  mine: () => data(api.get('/courses/mine')),
  // Acepta id numérico o slug
  detail: (idOrSlug) => data(api.get(`/courses/${idOrSlug}`)),
  create: (payload) => data(api.post('/courses', payload)),
  update: (id, payload) => data(api.put(`/courses/${id}`, payload)),
  remove: (id) => api.delete(`/courses/${id}`),
  uploadThumbnail: (id, file) => data(api.put(`/courses/${id}/thumbnail`, upload(file))),

  enroll: (id) => data(api.post(`/courses/${id}/enroll`)),
  unenroll: (id) => data(api.delete(`/courses/${id}/enroll`)),
  students: (id, params) => api.get(`/courses/${id}/students`, { params }).then((res) => res.data),
  removeStudent: (id, userId) => api.delete(`/courses/${id}/students/${userId}`),
};

export const categoriesApi = {
  // Incluye coursesCount (publicados) y coursesTotal (todos)
  list: () => data(api.get('/categories')),
  create: (payload) => data(api.post('/categories', payload)),
  update: (id, payload) => data(api.put(`/categories/${id}`, payload)),
  remove: (id) => api.delete(`/categories/${id}`),
};
