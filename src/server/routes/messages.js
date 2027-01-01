// Chat list and history. New messages are sent through Socket.IO (see ../socket.js).
import { Router } from 'express';
import { query } from '../db.js';
import { requireUser } from '../auth.js';
import { HttpError } from '../helpers.js';
import { isConnected, isOnline, markRead } from '../socket.js';

export const messageRoutes = Router();
messageRoutes.use(requireUser);

// Your connections, with the number of unread messages from each
messageRoutes.get('/', async (req, res) => {
  const me = req.user.id;
  const people = await query(
    `SELECT u.id, u.name, u.username, u.bio,
       (SELECT COUNT(*) FROM conversations m WHERE m.sender_id = u.id AND m.receiver_id = ? AND m.is_read = 0) AS unread
     FROM connections c
     JOIN users u ON u.id = IF(c.requester_id = ?, c.receiver_id, c.requester_id)
     WHERE c.status = 'accepted' AND (c.requester_id = ? OR c.receiver_id = ?)
     ORDER BY u.name`,
    [me, me, me, me]
  );
  res.json(people.map((p) => ({ ...p, online: isOnline(p.id) })));
});

// Messages with one person (the latest 200). Opening them marks them as read.
messageRoutes.get('/:userId', async (req, res) => {
  const me = req.user.id;
  const other = Number(req.params.userId) || 0;
  if (!(await isConnected(me, other))) throw new HttpError(403, 'You are not connected with this user');

  await markRead(me, other);
  const newest = await query(
    `SELECT * FROM conversations
     WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)
     ORDER BY id DESC LIMIT 200`,
    [me, other, other, me]
  );
  res.json(newest.reverse());
});
