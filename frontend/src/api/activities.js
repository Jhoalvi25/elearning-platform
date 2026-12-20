import { api, data } from './client';

// Actividades, preguntas, entregas y calificaciones
export const activitiesApi = {
  list: (courseId) => data(api.get(`/courses/${courseId}/activities`)),
  get: (id) => data(api.get(`/activities/${id}`)),
  create: (courseId, payload) => data(api.post(`/courses/${courseId}/activities`, payload)),
  update: (id, payload) => data(api.put(`/activities/${id}`, payload)),
  remove: (id, { force } = {}) => api.delete(`/activities/${id}`, { params: force ? { force: true } : undefined }),
  // Estudiante: por entregar · docente/admin: por calificar
  pending: () => data(api.get('/activities/pending')),
  // Docente: cada inscrito con sus entregas y nota
  roster: (id) => data(api.get(`/activities/${id}/roster`)),
};

export const questionsApi = {
  create: (activityId, payload) => data(api.post(`/activities/${activityId}/questions`, payload)),
  update: (id, payload) => data(api.put(`/questions/${id}`, payload)),
  remove: (id) => api.delete(`/questions/${id}`),
};

export const submissionsApi = {
  // payload: { content?, fileUrl?, answers? } y opcionalmente un archivo
  submit: (activityId, { file, ...payload }) => {
    if (!file) return data(api.post(`/activities/${activityId}/submissions`, payload));
    const form = new FormData();
    form.append('file', file);
    for (const [key, value] of Object.entries(payload)) {
      if (value !== undefined && value !== null && value !== '') form.append(key, value);
    }
    return data(api.post(`/activities/${activityId}/submissions`, form));
  },
  get: (id) => data(api.get(`/submissions/${id}`)),
  download: (id) => data(api.get(`/submissions/${id}/download`)),
};

export const gradesApi = {
  upsert: (activityId, studentId, payload) => data(api.put(`/activities/${activityId}/grades/${studentId}`, payload)),
  remove: (activityId, studentId) => api.delete(`/activities/${activityId}/grades/${studentId}`),
  gradebook: (courseId) => data(api.get(`/courses/${courseId}/gradebook`)),
  mine: (courseId) => data(api.get(`/courses/${courseId}/grades/me`)),
};
