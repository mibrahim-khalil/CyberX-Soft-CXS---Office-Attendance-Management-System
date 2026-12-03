import { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/axios.js';

const C = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user') || 'null'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const t = localStorage.getItem('token');
      if (t) {
        try {
          const { data } = await api.get('/auth/me');
          setUser(data);
          localStorage.setItem('user', JSON.stringify(data));
        } catch {
          localStorage.clear();
          setUser(null);
        }
      }
      setLoading(false);
    })();
  }, []);

  const login = async (identifier, password) => {
    const { data } = await api.post('/auth/login', { identifier, password });
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {}
    localStorage.clear();
    setUser(null);
  };

  // Helper to sync updated username/name across the app
  const updateUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));
  };

  return (
    <C.Provider value={{ user, loading, login, logout, updateUser }}>
      {children}
    </C.Provider>
  );
};

export const useAuth = () => useContext(C);