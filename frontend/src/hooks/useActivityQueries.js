import { useQueryClient } from '@tanstack/react-query';

// Claves de caché de actividades y calificaciones
export const activityKeys = {
  all: ['activity'],
  list: (courseId) => ['activity', 'course', String(courseId)],
  detail: (id) => ['activity', String(id)],
  roster: (id) => ['activity', String(id), 'roster'],
  submission: (id) => ['activity', 'submission', String(id)],
  pending: ['activity', 'pending'],
  gradebook: (courseId) => ['activity', 'gradebook', String(courseId)],
  myGrades: (courseId) => ['activity', 'grades', String(courseId)],
};

// Tras entregar/calificar/editar: todo lo de actividades queda obsoleto
export const useInvalidateActivities = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: activityKeys.all });
};
