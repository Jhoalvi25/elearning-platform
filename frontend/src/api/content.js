import { api, data } from './client';

// Unidades, clases y materiales de un curso
export const unitsApi = {
  // Temario completo (para inscritos y docentes); incluye "completed" por clase para el estudiante
  list: (courseId) => data(api.get(`/courses/${courseId}/units`)),
  create: (courseId, payload) => data(api.post(`/courses/${courseId}/units`, payload)),
  update: (id, payload) => data(api.put(`/units/${id}`, payload)),
  remove: (id) => api.delete(`/units/${id}`),
};

export const lessonsApi = {
  get: (id) => data(api.get(`/lessons/${id}`)),
  create: (unitId, payload) => data(api.post(`/units/${unitId}/lessons`, payload)),
  update: (id, payload) => data(api.put(`/lessons/${id}`, payload)),
  remove: (id) => api.delete(`/lessons/${id}`),
  complete: (id) => data(api.post(`/lessons/${id}/complete`)),
  uncomplete: (id) => data(api.delete(`/lessons/${id}/complete`)),
};

export const materialsApi = {
  createLink: (lessonId, payload) => data(api.post(`/lessons/${lessonId}/materials`, payload)),
  upload: (lessonId, file, title) => {
    const form = new FormData();
    form.append('file', file);
    if (title) form.append('title', title);
    return data(api.post(`/lessons/${lessonId}/materials/upload`, form));
  },
  remove: (id) => api.delete(`/materials/${id}`),
  // Enlace temporal (firmado) para descargar
  download: (id) => data(api.get(`/materials/${id}/download`)),
};
