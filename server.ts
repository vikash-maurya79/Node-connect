import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { connectDatabase } from './backend/config/db';
import { env } from './backend/config/env';
import authRoutes from './backend/routes/authRoutes';
import commentRoutes from './backend/routes/commentRoutes';
import communityRoutes from './backend/routes/communityRoutes';
import interviewRoutes from './backend/routes/interviewRoutes';
import messageRoutes from './backend/routes/messageRoutes';
import notificationRoutes from './backend/routes/notificationRoutes';
import userRoutes from './backend/routes/userRoutes';
import { resolveLocalUploadPath } from './backend/services/storageService';
import { initSocketServer } from './backend/sockets/socketHandler';

async function bootstrap() {
  await connectDatabase();

  const app = express();
  const httpServer = http.createServer(app);

  app.set('trust proxy', 1);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        callback(null, origin);
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));

  // Confined upload file serving
  app.get('/uploads/:filename', (req, res) => {
    const resolved = resolveLocalUploadPath(req.params.filename);
    if (!resolved || !fs.existsSync(resolved)) {
      return res.status(404).json({ error: 'File not found' });
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.sendFile(resolved);
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, app: 'Node-Connect' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/interviews', interviewRoutes);
  app.use('/api/messages', messageRoutes);
  app.use('/api/community', communityRoutes);
  app.use('/api/comments', commentRoutes);
  app.use('/api/notifications', notificationRoutes);

  // Multer & API error handler
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'Request error' });
    }
  });

  initSocketServer(httpServer);

  if (env.nodeEnv !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(env.port, '0.0.0.0', () => {
    console.log(`[Node-Connect] Server running on http://0.0.0.0:${env.port}`);
  });
}

bootstrap().catch((err) => {
  console.error('[Node-Connect] Fatal startup error:', err);
  process.exit(1);
});
