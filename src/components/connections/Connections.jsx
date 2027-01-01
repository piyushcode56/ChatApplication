// Requests you received or sent, your connections and blocked users.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api.js';

function Section({ title, people = [], children }) {
  return (
    <section className="card">
      <h2>
        {title} ({people.length})
      </h2>
      {people.length === 0 && <p className="muted">Nobody here</p>}
      {people.map((person) => (
        <div className="row" key={person.id}>
          <div>
            <strong>{person.name}</strong> <span className="muted">@{person.username}</span>
          </div>
          <div className="actions">{children(person)}</div>
        </div>
      ))}
    </section>
  );
}

export default function Connections() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = () =>
    api
      .get('/connections')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message));

  // Load once, when the page opens
  useEffect(() => {
    load();
  }, []);

  // Do the action, then load the lists again so the person moves to the right one
  const run = async (request) => {
    try {
      await request();
      setError('');
    } catch (err) {
      setError(err.message);
    }
    load();
  };
  const respond = (id, action) => run(() => api.put(`/connections/${id}`, { action }));

  return (
    <div className="page">
      {error && <p className="error">{error}</p>}
      <Section title="Requests received" people={data?.incoming}>
        {(p) => (
          <>
            <button onClick={() => respond(p.id, 'accept')}>Accept</button>
            <button className="secondary" onClick={() => respond(p.id, 'reject')}>Reject</button>
            <button className="danger" onClick={() => respond(p.id, 'block')}>Block</button>
          </>
        )}
      </Section>
      <Section title="Requests sent" people={data?.outgoing}>
        {() => <span className="muted">Waiting</span>}
      </Section>
      <Section title="My connections" people={data?.accepted}>
        {(p) => <Link className="button" to={`/chat/${p.userId}`}>Chat</Link>}
      </Section>
      <Section title="Blocked" people={data?.blocked}>
        {(p) => (
          <button className="secondary" onClick={() => run(() => api.delete(`/connections/${p.id}`))}>
            Unblock
          </button>
        )}
      </Section>
    </div>
  );
}
