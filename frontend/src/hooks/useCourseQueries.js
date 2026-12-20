import { useQuery, useQueryClient } from '@tanstack/react-query';
import { coursesApi } from '../api/courses';
import { unitsApi } from '../api/content';

// Claves de caché centralizadas para poder invalidarlas desde cualquier pantalla
export const courseKeys = {
  all: ['course'],
  detail: (idOrSlug) => ['course', String(idOrSlug)],
  units: (courseId) => ['course', String(courseId), 'units'],
  students: (courseId, params) => ['course', String(courseId), 'students', params],
  lesson: (lessonId) => ['lesson', String(lessonId)],
};

export const useCourse = (idOrSlug) =>
  useQuery({ queryKey: courseKeys.detail(idOrSlug), queryFn: () => coursesApi.detail(idOrSlug), enabled: Boolean(idOrSlug) });

export const useCourseUnits = (courseId, enabled = true) =>
  useQuery({ queryKey: courseKeys.units(courseId), queryFn: () => unitsApi.list(courseId), enabled: Boolean(courseId) && enabled });

// Tras cualquier cambio en un curso, refresca todo lo relacionado
export const useInvalidateCourse = () => {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: courseKeys.all }),
      queryClient.invalidateQueries({ queryKey: ['lesson'] }),
      queryClient.invalidateQueries({ queryKey: ['courses'] }),
    ]);
};
