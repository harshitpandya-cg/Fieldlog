import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { authApi } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; message: string }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('fieldlog_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('fieldlog_token');
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    async function verifySession() {
      if (token) {
        try {
          const res = await authApi.getMe();
          if (res.data.success && res.data.user) {
            setUser(res.data.user);
            localStorage.setItem('fieldlog_user', JSON.stringify(res.data.user));
          }
        } catch (err) {
          console.warn('[Auth] Session validation failed:', err);
          logout();
        }
      }
      setIsLoading(false);
    }
    verifySession();
  }, [token]);

  const login = async (email: string, password: string) => {
    try {
      const res = await authApi.login({ email, password });
      if (res.data.success) {
        const { token: newToken, user: newUser } = res.data;
        if (newUser.role !== 'supervisor') {
          return {
            success: false,
            message: 'Access restricted: Only Supervisor accounts can log into this Operations Dashboard. Inspectors should use the FieldLog Mobile App.',
          };
        }

        setToken(newToken);
        setUser(newUser);
        localStorage.setItem('fieldlog_token', newToken);
        localStorage.setItem('fieldlog_user', JSON.stringify(newUser));
        return { success: true, message: res.data.message };
      }
      return { success: false, message: res.data.message || 'Login failed.' };
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Unable to connect to the server. Please check your network.';
      return { success: false, message: msg };
    }
  };

  const logout = () => {
    try {
      authApi.logout();
    } catch (e) {
      // Ignore network errors on logout
    }
    setToken(null);
    setUser(null);
    localStorage.removeItem('fieldlog_token');
    localStorage.removeItem('fieldlog_user');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token && !!user,
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
