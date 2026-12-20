import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { AuthContext } from './authContext';
import { authApi } from '../api/auth';
import { clearToken, getToken, setToken, setUnauthorizedHandler } from '../api/client';

/**
 * Estado de la sesión:
 *  - loading:       hay token guardado y estamos comprobándolo con /auth/me
 *  - authenticated: sesión válida (user disponible)
 *  - guest:         sin sesión
 *  - offline:       hay token pero el servidor no responde (se puede reintentar)
 */
export default function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(() => (getToken() ? 'loading' : 'guest'));

  const logout = useCallback(
    (reason) => {
      clearToken();
      setUser(null);
      setStatus('guest');
      queryClient.clear(); // no dejar datos del usuario anterior en caché
      if (reason) toast.info(reason);
    },
    [queryClient]
  );

  // Si cualquier petición autenticada recibe 401, la sesión ya no es válida
  useEffect(() => {
    setUnauthorizedHandler(() => logout('Tu sesión expiró. Inicia sesión de nuevo.'));
  }, [logout]);

  // Cada incremento vuelve a validar el token (botón "Reintentar")
  const [attempt, setAttempt] = useState(0);

  // Al cargar la app valida el token guardado (el estado inicial ya es "loading" si hay token)
  useEffect(() => {
    if (!getToken()) return undefined;
    let cancelled = false; // evita actualizar el estado si el efecto se desmonta (p.ej. StrictMode)
    authApi
      .me()
      .then((me) => {
        if (cancelled) return;
        setUser(me);
        setStatus('authenticated');
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.status === 401 || err.status === 403) logout();
        else setStatus('offline');
      });
    return () => {
      cancelled = true;
    };
  }, [attempt, logout]);

  const retry = useCallback(() => {
    setStatus('loading');
    setAttempt((n) => n + 1);
  }, []);

  const startSession = useCallback(({ token, user: sessionUser }) => {
    setToken(token);
    setUser(sessionUser);
    setStatus('authenticated');
    return sessionUser;
  }, []);

  const login = useCallback(
    async (email, password) => startSession(await authApi.login(email, password)),
    [startSession]
  );
  const register = useCallback(async (payload) => startSession(await authApi.register(payload)), [startSession]);

  const value = useMemo(
    () => ({
      user,
      status,
      role: user?.role?.name ?? null,
      isAuthenticated: status === 'authenticated',
      login,
      register,
      logout,
      setUser, // para actualizar el perfil sin recargar
      retry,
    }),
    [user, status, login, register, logout, retry]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
