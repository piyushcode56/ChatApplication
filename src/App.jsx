// All the pages of the app. Which set you see depends on whether you are logged in.
import { Navigate, Route, Routes } from 'react-router-dom';
import { useApp } from './context/AppContext.jsx';
import AppLayout from './components/layout/AppLayout.jsx';
import { LoginPage, RegisterPage } from './components/auth/AuthPages.jsx';
import Messages from './components/messages/Messages.jsx';
import SearchUsers from './components/users/SearchUsers.jsx';
import Connections from './components/connections/Connections.jsx';
import ProfilePage from './components/profile/ProfilePage.jsx';

export default function App() {
  const { user, loading } = useApp();
  if (loading) return <p className="empty">Loading…</p>;

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Messages />} />
        <Route path="/chat/:userId" element={<Messages />} />
        <Route path="/search" element={<SearchUsers />} />
        <Route path="/connections" element={<Connections />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
