// Connection requests: send, accept, reject, block and unblock.
import { Router } from 'express';
import { query, queryOne } from '../db.js';
import { requireUser } from '../auth.js';
import { HttpError } from '../helpers.js';
import { pairKey } from '../socket.js';

export const connectionRoutes = Router();
connectionRoutes.use(requireUser);

connectionRoutes.get('/', async (req, res) => {
  const me = req.user.id;
  const rows = await query(
    `SELECT c.id, c.status, c.requester_id, u.id AS userId, u.name, u.username
     FROM connections c JOIN users u ON u.id = IF(c.requester_id = ?, c.receiver_id, c.requester_id)
     WHERE c.requester_id = ? OR c.receiver_id = ? ORDER BY c.id DESC`,
    [me, me, me]
  );
  res.json({
    incoming: rows.filter((r) => r.status === 'pending' && r.requester_id !== me),
    outgoing: rows.filter((r) => r.status === 'pending' && r.requester_id === me),
    accepted: rows.filter((r) => r.status === 'accepted'),
    blocked: rows.filter((r) => r.status === 'blocked' && r.requester_id !== me), // people you blocked
  });
});

// Send a request
connectionRoutes.post('/', async (req, res) => {
  const me = req.user.id;
  const other = Number(req.body.userId) || 0;
  if (other === me) throw new HttpError(400, 'You cannot connect with yourself');
  if (!(await queryOne('SELECT id FROM users WHERE id = ?', [other]))) throw new HttpError(404, 'User not found');

  const existing = await queryOne('SELECT * FROM connections WHERE pair_key = ?', [pairKey(me, other)]);
  if (existing && existing.status !== 'rejected') {
    throw new HttpError(409, 'You cannot send a request to this user right now');
  }
  if (existing) {
    await query("UPDATE connections SET requester_id = ?, receiver_id = ?, status = 'pending' WHERE id = ?", [me, other, existing.id]);
  } else {
    await query('INSERT INTO connections (requester_id, receiver_id, pair_key) VALUES (?, ?, ?)', [me, other, pairKey(me, other)]);
  }
  res.status(201).json({ message: 'Request sent' });
});

// Accept, reject or block (only the person who received the request)
connectionRoutes.put('/:id', async (req, res) => {
  const statuses = { accept: 'accepted', reject: 'rejected', block: 'blocked' };
  const status = statuses[req.body.action];
  if (!status) throw new HttpError(400, 'Unknown action');

  const request = await queryOne("SELECT * FROM connections WHERE id = ? AND receiver_id = ? AND status = 'pending'", [
    req.params.id,
    req.user.id,
  ]);
  if (!request) throw new HttpError(404, 'Request not found');

  await query('UPDATE connections SET status = ? WHERE id = ?', [status, request.id]);
  res.json({ message: `Request ${status}` });
});

// Unblock: removes the row, so either person can send a new request
connectionRoutes.delete('/:id', async (req, res) => {
  const row = await queryOne("SELECT * FROM connections WHERE id = ? AND receiver_id = ? AND status = 'blocked'", [
    req.params.id,
    req.user.id,
  ]);
  if (!row) throw new HttpError(404, 'Blocked user not found');
  await query('DELETE FROM connections WHERE id = ?', [row.id]);
  res.json({ message: 'Unblocked' });
});
