// Your connections on the left, the open chat on the right. On phones you see one at a time.
import { useEffect, useState } from 'react';
import { NavLink, useParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { api } from '../../lib/api.js';
import ChatWindow from './ChatWindow.jsx';

export default function Messages() {
  const { userId } = useParams();
  const { socket } = useApp();
  const [people, setPeople] = useState(null);
  const [error, setError] = useState('');

  const loadPeople = () =>
    api
      .get('/messages')
      .then((res) => setPeople(res.data))
      .catch((err) => setError(err.message));

  // Load the connections once, when the page opens
  useEffect(() => {
    loadPeople();
  }, []);

  // Someone came online or went offline: change only that person
  useEffect(() => {
    const onPresence = ({ userId: id, online }) =>
      setPeople((list) => list?.map((p) => (p.id === id ? { ...p, online } : p)));
    socket?.on('presence', onPresence);
    socket?.io.on('reconnect', loadPeople); // after a lost connection the statuses may be old
    return () => {
      socket?.off('presence', onPresence);
      socket?.io.off('reconnect', loadPeople);
    };
  }, [socket]);

  const loaded = people !== null;

  const setUnread = (id, change) =>
    setPeople((list) => list?.map((p) => (p.id === id ? { ...p, unread: change(p.unread) } : p)));

  // A message from someone whose chat is not open: add 1 to their unread count
  useEffect(() => {
    const onMessage = (message) => {
      if (message.sender_id !== Number(userId)) setUnread(message.sender_id, (n) => n + 1);
    };
    socket?.on('message:new', onMessage);
    return () => {
      socket?.off('message:new', onMessage);
    };
  }, [socket, userId]);

  // Opening a chat clears its count
  useEffect(() => {
    if (userId) setUnread(Number(userId), () => 0);
  }, [userId, loaded]);

  const person = people?.find((p) => p.id === Number(userId));

  return (
    <div className={`chat card ${userId ? 'open' : ''}`}>
      <aside>
        {error && <p className="error">{error}</p>}
        {people?.length === 0 && <p className="empty">No connections yet. Use Search to find people.</p>}
        {people?.map((p) => (
          <NavLink className="row" key={p.id} to={`/chat/${p.id}`}>
            <div>
              <strong>{p.name}</strong> {p.online && <span className="dot" title="Online" />}
              <small className="muted">@{p.username}</small>
            </div>
            {p.unread > 0 && <span className="badge">{p.unread}</span>}
          </NavLink>
        ))}
      </aside>
      {person ? <ChatWindow key={person.id} person={person} /> : <p className="empty window">Select a chat</p>}
    </div>
  );
}
