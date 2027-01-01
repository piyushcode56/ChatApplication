// One private chat: history, live messages and the message box.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { api } from '../../lib/api.js';

const formatTime = (date) => new Date(date).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export default function ChatWindow({ person }) {
  const { user, socket } = useApp();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const bottom = useRef(null);
  const [typing, setTyping] = useState(false);
  const typingTimer = useRef(null);

  const loadMessages = () =>
    api
      .get(`/messages/${person.id}`)
      .then((res) => setMessages(res.data))
      .catch((err) => setError(err.message));

  // Load this person's messages when their chat is opened
  useEffect(() => {
    loadMessages();
  }, []);

  // Live changes: add new messages and update "Read" without calling the API
  useEffect(() => {
    if (!socket) return;
    const onMessage = (message) => {
      const theirs = message.sender_id === person.id;
      if (!theirs && message.receiver_id !== person.id) return; // belongs to another chat
      setMessages((old) => [...old, message]);
      if (theirs) {
        setTyping(false); // their message arrived, so they stopped typing
        socket.emit('message:read', { from: person.id });
      }
    };
    // Show "typing…", and hide it after 2 seconds without a new key press
    const onTyping = ({ from }) => {
      if (from !== person.id) return;
      setTyping(true);
      clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => setTyping(false), 2000);
    };
    const onRead = ({ by }) => {
      if (by === person.id) setMessages((old) => old.map((m) => (m.sender_id === user.id ? { ...m, is_read: 1 } : m)));
    };

    socket.on('message:new', onMessage).on('message:read', onRead).on('typing', onTyping);
    socket.io.on('reconnect', loadMessages); // only after a lost connection, to get missed messages
    return () => {
      socket.off('message:new', onMessage).off('message:read', onRead).off('typing', onTyping);
      clearTimeout(typingTimer.current);
      socket.io.off('reconnect', loadMessages);
    };
  }, [socket]);

  // Scroll down when a new message appears
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'nearest' });
  }, [messages.length]);

  const send = (e) => {
    e.preventDefault();
    if (!text.trim() || !socket) return;
    socket.emit('message:send', { to: person.id, message: text }, (reply) => setError(reply.error || ''));
    setText('');
  };

  return (
    <section className="window">
      <header>
        <Link className="back" to="/">←</Link>
        <div>
          <strong>{person.name}</strong> <span className="muted">@{person.username}</span>
          <small className={typing || person.online ? 'success' : 'muted'}>
            {typing ? 'typing…' : person.online ? 'Online' : 'Offline'}
          </small>
          <small className="muted">{person.bio}</small>
        </div>
      </header>

      <div className="messages">
        {messages.map((m) => {
          const mine = m.sender_id === user.id;
          return (
            <div key={m.id} className={`bubble ${mine ? 'mine' : ''}`}>
              <small className="sender">{mine ? 'You' : person.name}</small>
              <p>{m.message}</p>
              <small className="time">
                {formatTime(m.created_at)}
                {mine && (m.is_read ? ' · Read' : ' · Unread')}
              </small>
            </div>
          );
        })}
        <div ref={bottom} />
      </div>

      {error && <p className="error">{error}</p>}
      <form onSubmit={send}>
        <input
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            socket?.emit('typing', { to: person.id });
          }}
          placeholder="Type a message"
          maxLength={2000}
        />
        <button>Send</button>
      </form>
    </section>
  );
}
