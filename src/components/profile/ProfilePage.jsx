// Edit your own profile.
import { useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { api } from '../../lib/api.js';

export default function ProfilePage() {
  const { user, setUser } = useApp();
  const [form, setForm] = useState(user);
  const [status, setStatus] = useState({});

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put('/users/me', form);
      setUser(data);
      setForm(data);
      setStatus({ ok: 'Profile saved' });
    } catch (err) {
      setStatus({ error: err.message });
    }
  };

  return (
    <form className="card page" onSubmit={save}>
      <h1>My profile</h1>
      {status.error && <p className="error">{status.error}</p>}
      {status.ok && <p className="success">{status.ok}</p>}
      <label>
        Full name
        <input name="name" value={form.name} onChange={change} required />
      </label>
      <label>
        Username
        <input name="username" value={form.username} onChange={change} required />
      </label>
      <label>
        Email
        <input name="email" type="email" value={form.email} onChange={change} required />
      </label>
      <label>
        Bio
        <textarea name="bio" value={form.bio} onChange={change} maxLength={300} rows={3} />
      </label>
      <button>Save</button>
    </form>
  );
}
