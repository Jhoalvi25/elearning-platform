import { api, data } from './client';

export const authApi = {
  login: (email, password) => data(api.post('/auth/login', { email, password })),
  register: (payload) => data(api.post('/auth/register', payload)),
  me: () => data(api.get('/auth/me')),
  updateMe: (payload) => data(api.put('/auth/me', payload)),
  changePassword: (payload) => data(api.put('/auth/change-password', payload)),
  uploadAvatar: (file) => {
    const form = new FormData();
    form.append('file', file);
    return data(api.put('/auth/me/avatar', form));
  },
  removeAvatar: () => data(api.delete('/auth/me/avatar')),
};
