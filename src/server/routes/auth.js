// Register, login and "who am I".
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { query, queryOne } from '../db.js';
import { signToken, requireUser } from '../auth.js';
import { HttpError, text, profileFields } from '../helpers.js';

export const authRoutes = Router();

authRoutes.post('/register', async (req, res) => {
  const { name, username, email, bio } = profileFields(req.body);
  const { password } = req.body;
  if (typeof password !== 'string' || password.length < 8 || password.length > 72) {
    throw new HttpError(400, 'Password must be 8 to 72 characters');
  }
  const hash = await bcrypt.hash(password, 10);
  const { insertId } = await query('INSERT INTO users (name, username, email, password_hash, bio) VALUES (?, ?, ?, ?, ?)', [
    name,
    username,
    email,
    hash,
    bio,
  ]);
  res.status(201).json({ token: signToken(insertId), user: { id: insertId, name, username, email, bio } });
});

// Log in with either the email or the username
authRoutes.post('/login', async (req, res) => {
  const login = text(req.body.login, 'Email or username', { max: 150 }).toLowerCase();
  const password = String(req.body.password || '');
  const row = await queryOne('SELECT * FROM users WHERE email = ? OR username = ?', [login, login]);
  if (!row || !(await bcrypt.compare(password, row.password_hash))) {
    throw new HttpError(401, 'Wrong email/username or password');
  }
  const { id, name, username, email, bio } = row;
  res.json({ token: signToken(id), user: { id, name, username, email, bio } });
});

authRoutes.get('/me', requireUser, (req, res) => res.json(req.user));
