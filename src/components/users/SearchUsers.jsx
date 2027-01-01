// Find people by name or username and send them a request.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { api } from '../../lib/api.js';

export default function SearchUsers() {
  const { user } = useApp();
  const [word, setWord] = useState('');
  const [people, setPeople] = useState(null);
  const [error, setError] = useState('');

  // Runs only when you press Search (or Enter), not on every letter
  const search = async (e) => {
    e?.preventDefault();
    try {
      const res = await api.get('/users/search', { params: { q: word } });
      setPeople(res.data);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  };

  const connect = async (userId) => {
    try {
      await api.post('/connections', { userId });
      await search(); // show the new "Request sent" status
    } catch (err) {
      setError(err.message);
    }
  };

  // What to show on the right side of each result
  const action = (person) => {
    if (person.status === 'accepted') return <Link className="button" to={`/chat/${person.id}`}>Chat</Link>;
    if (person.status === 'pending') {
      return person.requester_id === user.id ? <span className="muted">Request sent</span> : <Link to="/connections">Respond</Link>;
    }
    if (person.status === 'blocked') return <span className="muted">Unavailable</span>;
    return <button onClick={() => connect(person.id)}>Connect</button>;
  };

  return (
    <div className="card page">
      <h1>Search users</h1>
      <form className="search" onSubmit={search}>
        <input value={word} onChange={(e) => setWord(e.target.value)} placeholder="Type a name or username" autoFocus />
        <button>Search</button>
      </form>
      {error && <p className="error">{error}</p>}
      {people?.map((person) => (
        <div className="row" key={person.id}>
          <div>
            <strong>{person.name}</strong> <span className="muted">@{person.username}</span>
            <small className="muted">{person.bio}</small>
          </div>
          {action(person)}
        </div>
      ))}
      {people?.length === 0 && <p className="empty">No users found</p>}
    </div>
  );
}
