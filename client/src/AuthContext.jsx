import { createContext, useContext, useEffect, useState } from 'react';
import api, { setAccessToken } from './api';

const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.post('/auth/refresh')
      .then(({ data }) => { setAccessToken(data.accessToken); setUser(data.user); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleAuth = ({ accessToken, user }) => { setAccessToken(accessToken); setUser(user); };

  const login = async (email, password) =>
    handleAuth((await api.post('/auth/login', { email, password })).data);
  const register = async (name, email, password) =>
    handleAuth((await api.post('/auth/register', { name, email, password })).data);
  const logout = async () => { await api.post('/auth/logout'); setAccessToken(null); setUser(null); };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}