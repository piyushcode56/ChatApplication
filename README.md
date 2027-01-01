# Chat App

Real-time one-to-one chat built with React, Node.js, Express, Socket.IO and MySQL.

## Run it

1. Start MySQL (for XAMPP: start **MySQL** in the control panel).
2. `npm install`
3. Copy `.env.example` to `.env` and set `JWT_SECRET` (and your MySQL password if you have one).
4. `npm run dev` and open http://localhost:4000

The database `chat_app` and its tables are created on the first start.

To try the chat, register two users in two different browsers (or one normal and one private window).
Search for the other user, send a request, accept it, then start chatting.

For production: `npm run build`, then `npm start`.

## Folders

```
server.js              starts everything
schema.sql             the three tables
src/server/            backend
  app.js               connects the routes
  routes/              auth, users, connections, messages
  socket.js            real-time messages
  auth.js, db.js, helpers.js
src/                   React frontend
  App.jsx              pages
  context/             logged-in user and socket
  lib/api.js           calls the backend
  components/          one folder per feature
```

## Database

| Table           | Holds                                                   |
| --------------- | ------------------------------------------------------- |
| `users`         | accounts and profiles                                   |
| `connections`   | requests: pending, accepted, rejected or blocked        |
| `conversations` | one row per message: sender, receiver, text, read, time |

## How real-time works

1. A message is sent with the socket event `message:send`.
2. The server saves it and emits `message:new`, with the message inside, to both users.
3. The browser adds it to the open chat, or adds 1 to the unread count. No API call is made.
4. If the chat is open, the browser emits `message:read`, and the sender's screen shows **Read**.

## When the API is called

| You do this         | API call                    |
| ------------------- | --------------------------- |
| Open Chats          | `GET /messages` (your connections) |
| Click a person      | `GET /messages/:userId`     |
| Press Search        | `GET /users/search`         |
| Open Requests       | `GET /connections`          |

Connection requests are not live: open the Requests page to see new ones.

## Rules

- Only connected users can chat.
- A rejected request can be sent again.
- A blocked person cannot send requests until you unblock them.
- A chat shows the latest 200 messages.
