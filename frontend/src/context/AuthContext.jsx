import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/axios.js';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('user');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('token') || null);
  const [loading, setLoading] = useState(true);

  // Verify auth session on initial load
  useEffect(() => {
    let isMounted = true;

    const checkAuth = async () => {
      const storedToken = localStorage.getItem('token');
      if (!storedToken || storedToken === 'null' || storedToken === 'undefined') {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        if (isMounted) {
          setUser(null);
          setToken(null);
          setLoading(false);
        }
        return;
      }

      try {
        const res = await api.get('/auth/me');
        if (isMounted && res.data) {
          const userData = res.data.user || res.data.data || res.data;
          setUser(userData);
          localStorage.setItem('user', JSON.stringify(userData));
        }
      } catch (err) {
        console.warn('Session expired or invalid, clearing local session.');
        if (isMounted) {
          setUser(null);
          setToken(null);
          localStorage.removeItem('token');
          localStorage.removeItem('user');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    checkAuth();
    return () => {
      isMounted = false;
    };
  }, []);

  // Async login method that performs the actual API call
  const login = async (identifier, password) => {
    const cleanId = String(identifier || '').trim();
    const res = await api.post('/auth/login', {
      identifier: cleanId,
      email: cleanId,
      username: cleanId,
      password: password
    });

    if (res.data && (res.data.token || res.data.success)) {
      const userData = res.data.user;
      const authToken = res.data.token;

      setUser(userData);
      setToken(authToken);

      if (userData) localStorage.setItem('user', JSON.stringify(userData));
      if (authToken) localStorage.setItem('token', authToken);

      return userData;
    } else {
      throw new Error(res.data?.message || 'Login failed');
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout }}>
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