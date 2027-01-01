// Login and register pages.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';

function AuthForm({ title, url, fields, children }) {
  const { signIn } = useApp();
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    try {
      await signIn(url, Object.fromEntries(new FormData(e.target)));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form className="card auth" onSubmit={submit}>
      <h1>{title}</h1>
      {error && <p className="error">{error}</p>}
      {fields.map(([name, label, type = 'text']) => (
        <label key={name}>
          {label}
          <input name={name} type={type} required />
        </label>
      ))}
      <button>{title}</button>
      <p>{children}</p>
    </form>
  );
}

export const LoginPage = () => (
  <AuthForm
    key="login"
    title="Login"
    url="/auth/login"
    fields={[
      ['login', 'Email or username'],
      ['password', 'Password', 'password'],
    ]}
  >
    New here? <Link to="/register">Create an account</Link>
  </AuthForm>
);

export const RegisterPage = () => (
  <AuthForm
    key="register"
    title="Register"
    url="/auth/register"
    fields={[
      ['name', 'Full name'],
      ['username', 'Username'],
      ['email', 'Email', 'email'],
      ['password', 'Password (8 characters or more)', 'password'],
    ]}
  >
    Have an account? <Link to="/login">Login</Link>
  </AuthForm>
);
