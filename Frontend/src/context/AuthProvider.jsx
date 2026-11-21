import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import api from '../api/client';
import { AuthContext } from './AuthContext';

export default function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // true until we know if the visitor is logged in

  // On page load, ask the server who is logged in (the login cookie is read by the server).
  // A 401 here just means "guest".
  useEffect(() => {
    let active = true;
    api
      .get('/auth/me')
      .then(({ data }) => active && setUser(data.user))
      .catch(() => active && setUser(null))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(
    async (values) => {
      const { data } = await api.post('/auth/login', values);
      queryClient.removeQueries({ queryKey: ['cart'] }); // the server merged the guest cart into this user's cart
      setUser(data.user);
      return data.user;
    },
    [queryClient]
  );

  const register = useCallback(
    async (values) => {
      const { data } = await api.post('/auth/register', values);
      queryClient.removeQueries({ queryKey: ['cart'] });
      setUser(data.user);
      return data.user;
    },
    [queryClient]
  );

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setUser(null);
      queryClient.clear(); // forget everything that belonged to this user
    }
  }, [queryClient]);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, isAdmin: user?.role === 'admin' }),
    [user, loading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
