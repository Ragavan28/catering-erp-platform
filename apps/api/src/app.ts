import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './core/config/env.js';
import { authMiddleware, correlationMiddleware } from './core/auth/auth.js';
import { AppError } from './core/errors/app-error.js';
import { createContainer, type AppContainer } from './container.js';
import { createApiRouter } from './routes/api-router.js';
import { createAuthRouter } from './routes/auth-router.js';

export function createApp(existingContainer?: AppContainer) {
  const container = existingContainer ?? createContainer();
  const app = express();

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
  app.use(express.json({ limit: '12mb' }));
  app.use(correlationMiddleware);
  if (env.NODE_ENV !== 'test') app.use(morgan('dev'));

  // Local object storage static route (only used when STORAGE_PROVIDER=local)
  app.use('/uploads', express.static(env.LOCAL_UPLOAD_DIR));

  // Public liveness probe
  app.get('/healthz', (_req, res) => {
    res.json({ ok: true, service: 'catering-erp-api' });
  });

  // Public Auth routes (login / register) & token-verified /me
  app.use('/api/v1/auth', createAuthRouter(container));

  // Protected API v1
  app.use('/api/v1', authMiddleware, createApiRouter(container));

  // 404 handler
  app.use((req, res) => {
    res.status(404).json({
      success: false,
      error: {
        code: 'ROUTE_NOT_FOUND',
        message: `Cannot ${req.method} ${req.path}`,
        correlationId: req.correlationId,
        timestamp: new Date().toISOString(),
      },
    });
  });

  // Global structured error handler
  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        success: false,
        error: {
          code: err.code,
          message: err.message,
          details: err.details,
          correlationId: req.correlationId,
          timestamp: new Date().toISOString(),
        },
      });
      return;
    }

    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: env.NODE_ENV === 'production' ? 'Unexpected server error' : message,
        correlationId: req.correlationId,
        timestamp: new Date().toISOString(),
      },
    });
  });

  return { app, container };
}
