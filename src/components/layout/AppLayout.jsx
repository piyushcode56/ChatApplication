// Top menu.
import { NavLink, Outlet } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';

export default function AppLayout() {
  const { logout } = useApp();

  return (
    <>
      <header className="topbar">
        <strong className="brand">Chat App</strong>
        <nav>
          <NavLink to="/" end>Chats</NavLink>
          <NavLink to="/search">Search</NavLink>
          <NavLink to="/connections">Requests</NavLink>
          <NavLink to="/profile">Profile</NavLink>
          <button className="link" onClick={logout}>
            Logout
          </button>
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  );
}
