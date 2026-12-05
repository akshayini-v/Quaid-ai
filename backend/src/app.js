import express from 'express';
import { existsSync } from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import helmet from 'helmet';
import { apiLimiter } from './middleware/rateLimit.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import healthRoutes from './routes/healthRoutes.js';
import analyzeRoutes from './routes/analyzeRoutes.js';
import companyRoutes from './routes/companyRoutes.js';
import quizRoutes from './routes/quizRoutes.js';
import whatsappRoutes from './routes/whatsappRoutes.js';
import authRoutes from './routes/authRoutes.js';
import cookieParser from 'cookie-parser';
import { attachUser } from './auth/authMiddleware.js';

const DEFAULT_ORIGINS = ['http://localhost:5173', 'http://127.0.0.1:5173'];

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  const origins = (process.env.CORS_ORIGIN || DEFAULT_ORIGINS.join(','))
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({ origin: origins, methods: ['GET', 'POST'], credentials: true }));
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use('/api', apiLimiter);
  app.use(attachUser);

  app.use('/api/auth', authRoutes);
  app.use('/api/health', healthRoutes);
  app.use('/api/analyze', analyzeRoutes);
  app.use('/api/company', companyRoutes);
  app.use('/api/quiz', quizRoutes);
  app.use('/api/whatsapp', whatsappRoutes);

  // Serve the built website from the same server (used by the Docker/Hugging Face deployment).
  // Requests that are not API calls get index.html, so client-side routes like /check work on refresh.
  const configuredDir = process.env.SERVE_FRONTEND_DIR?.trim();
  const staticDir = configuredDir ? path.resolve(configuredDir) : null;
  if (staticDir && existsSync(path.join(staticDir, 'index.html'))) {
    app.use(express.static(staticDir, { index: 'index.html', maxAge: '1h' }));
    app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(staticDir, 'index.html')));
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
