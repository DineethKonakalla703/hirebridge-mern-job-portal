import { useCallback, useEffect, useState } from 'react';
import { AuthContext } from './authContextValue';
import { authService } from '../services/authService';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('hirebridge_user');
    try {
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('hirebridge_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('hirebridge_token')));

  const persistAuth = useCallback((nextToken, nextUser) => {
    localStorage.setItem('hirebridge_token', nextToken);
    localStorage.setItem('hirebridge_user', JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('hirebridge_token');
    localStorage.removeItem('hirebridge_user');
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!localStorage.getItem('hirebridge_token')) {
      setLoading(false);
      return;
    }
    try {
      const data = await authService.getMe();
      setUser(data.user);
      localStorage.setItem('hirebridge_user', JSON.stringify(data.user));
    } catch {
      logout();
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (credentials) => {
    const data = await authService.login(credentials);
    persistAuth(data.token, data.user);
    return data.user;
  };

  const register = async (payload) => {
    const data = await authService.register(payload);
    persistAuth(data.token, data.user);
    return data.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        logout,
        refreshUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
