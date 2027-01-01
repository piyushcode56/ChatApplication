// Update your profile and search for other people.
import { Router } from 'express';
import { query } from '../db.js';
import { requireUser } from '../auth.js';
import { profileFields } from '../helpers.js';

export const userRoutes = Router();
userRoutes.use(requireUser);

userRoutes.put('/me', async (req, res) => {
  const { name, username, email, bio } = profileFields(req.body);
  await query('UPDATE users SET name = ?, username = ?, email = ?, bio = ? WHERE id = ?', [name, username, email, bio, req.user.id]);
  res.json({ id: req.user.id, name, username, email, bio });
});

// Search by name or username. Also returns how each person is related to you.
userRoutes.get('/search', async (req, res) => {
  const me = req.user.id;
  const word = String(req.query.q || '').trim().slice(0, 100);
  if (!word) return res.json([]);
  const like = `%${word.replace(/[\\%_]/g, '\\$&')}%`; // treat % and _ as normal letters
  const rows = await query(
    `SELECT u.id, u.name, u.username, u.bio, c.status, c.requester_id
     FROM users u
     LEFT JOIN connections c ON (c.requester_id = u.id AND c.receiver_id = ?) OR (c.receiver_id = u.id AND c.requester_id = ?)
     WHERE u.id <> ? AND (u.name LIKE ? OR u.username LIKE ?)
     ORDER BY u.name LIMIT 20`,
    [me, me, me, like, like]
  );
  res.json(rows);
});
