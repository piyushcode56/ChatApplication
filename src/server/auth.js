// Login tokens (JWT) and the "is this person logged in?" check.
import jwt from 'jsonwebtoken';
import { queryOne } from './db.js';
import { HttpError } from './helpers.js';

export const signToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });

// Returns the user behind a token, or null
export async function userFromToken(token) {
  try {
    const { id } = jwt.verify(token || '', process.env.JWT_SECRET);
    const user = await queryOne('SELECT id, name, username, email, bio FROM users WHERE id = ?', [id]);
    return user || null;
  } catch {
    return null;
  }
}

export async function requireUser(req, res, next) {
  req.user = await userFromToken(req.headers.authorization?.replace('Bearer ', ''));
  if (!req.user) throw new HttpError(401, 'Please log in');
  next();
}
