import { useQueryClient } from '@tanstack/react-query';

export const forumKeys = {
  all: ['forum'],
  list: (courseId) => ['forum', 'course', String(courseId)],
  threads: (forumId, params) => ['forum', String(forumId), 'threads', params],
  thread: (id) => ['forum', 'thread', String(id)],
};

export const announcementKeys = {
  all: ['announcements'], // incluye el feed del panel
  list: (courseId, params) => ['announcements', 'course', String(courseId), params],
};

export const useInvalidateForums = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: forumKeys.all });
};

export const useInvalidateAnnouncements = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: announcementKeys.all });
};
