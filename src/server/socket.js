// Real-time chat. Every logged-in browser tab joins a room named after its user.
import { Server } from 'socket.io';
import { query, queryOne } from './db.js';
import { userFromToken } from './auth.js';

let io;

export const pairKey = (a, b) => `${Math.min(a, b)}-${Math.max(a, b)}`;

// Are these two connected? Only connected users may chat.
export const isConnected = (a, b) =>
  queryOne("SELECT id FROM connections WHERE pair_key = ? AND status = 'accepted'", [pairKey(a, b)]);

// Online = at least one open tab, so that user's room exists
export const isOnline = (userId) => io.sockets.adapter.rooms.has(`user:${userId}`);

// Tell your connections that you came online or went offline
async function tellConnections(me, online) {
  const rows = await query(
    `SELECT IF(requester_id = ?, receiver_id, requester_id) AS id FROM connections
     WHERE status = 'accepted' AND (requester_id = ? OR receiver_id = ?)`,
    [me, me, me]
  );
  console.log(rows);
  rows.forEach((row) => io.to(`user:${row.id}`).emit('presence', { userId: me, online }));
}

// Mark the other person's messages as read, and tell them
export async function markRead(me, other) {
  const result = await query('UPDATE conversations SET is_read = 1 WHERE sender_id = ? AND receiver_id = ? AND is_read = 0', [other, me]);
  if (result.affectedRows) {
    io.to(`user:${other}`).emit('message:read', { by: me });
  }
}

export function initSocket(server) {
  io = new Server(server);

  // Only logged-in users may open a socket
  io.use(async (socket, next) => {
    socket.user = await userFromToken(socket.handshake.auth?.token);
    next(socket.user ? undefined : new Error('unauthorized'));
  });

  io.on('connection', (socket) => {
    const me = socket.user.id;
    socket.join(`user:${me}`);
    tellConnections(me, true).catch(console.error);

    // A closed tab leaves the room by itself. Offline only when no tab is left.
    socket.on('disconnect', () => {
      if (!isOnline(me)) tellConnections(me, false).catch(console.error);
    });

    // Save the message, then send it to both people
    socket.on('message:send', async (data, reply) => {
      if (typeof reply !== 'function') return;
      try {
        const to = Number(data?.to) || 0;
        const text = String(data?.message || '').trim();
        if (!text || text.length > 2000) return reply({ error: 'Message must be 1 to 2000 characters' });
        if (!(await isConnected(me, to))) return reply({ error: 'You can only message your connections' });

        const { insertId } = await query('INSERT INTO conversations (sender_id, receiver_id, message) VALUES (?, ?, ?)', [me, to, text]);
        const saved = await queryOne('SELECT * FROM conversations WHERE id = ?', [insertId]);
        io.to(`user:${me}`).to(`user:${to}`).emit('message:new', saved);
        reply({});
      } catch (err) {
        console.error(err);
        reply({ error: 'Message could not be sent' });
      }
    });

    // "typing" is only passed on to the other person, never saved
    socket.on('typing', (data) => {
      io.to(`user:${Number(data?.to) || 0}`).emit('typing', { from: me });
    });

    // Sent by the browser when a message arrives in the chat that is open
    socket.on('message:read', (data) => {
      console.log(data);
      console.log(me);
      markRead(me, Number(data?.from) || 0).catch(console.error);
    });
  });
}
