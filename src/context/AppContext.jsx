// Shared by every page: the logged-in user and the Socket.IO connection.
import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { api, getToken, setToken } from '../lib/api.js';

const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [socket, setSocket] = useState(null);
  const [loading, setLoading] = useState(Boolean(getToken()));

  // On page refresh: load the user behind the saved token
  useEffect(() => {
    if (!getToken()) return;
    api
      .get('/auth/me')
      .then((res) => setUser(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Open the socket while someone is logged in
  useEffect(() => {
    if (!user?.id) return;
    const newSocket = io({ auth: { token: getToken() } });
    setSocket(newSocket);
    return () => {
      newSocket.disconnect();
      setSocket(null);
    };
  }, [user?.id]);

  // Used by both login and register
  const signIn = async (url, form) => {
    const { data } = await api.post(url, form);
    setToken(data.token);
    setUser(data.user);
  };

  const logout = () => {
    setToken(null);
    setUser(null);
  };

  return <AppContext.Provider value={{ user, setUser, socket, loading, signIn, logout }}>{children}</AppContext.Provider>;
}
