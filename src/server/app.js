// The API. One route file per topic in ./routes
import express from 'express';
import { errorHandler, HttpError } from './helpers.js';
import { authRoutes } from './routes/auth.js';
import { userRoutes } from './routes/users.js';
import { connectionRoutes } from './routes/connections.js';
import { messageRoutes } from './routes/messages.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json());
  app.use((req, res, next) => {
    req.body ||= {};
    next();
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/connections', connectionRoutes);
  app.use('/api/messages', messageRoutes);
  app.use('/api', () => {
    throw new HttpError(404, 'Not found');
  });
  app.use(errorHandler);

  return app;
}
