import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import type { RequestActor, UserRole } from '@catering-erp/contracts';
import { env } from '../config/env.js';
import { AppError } from '../errors/app-error.js';

declare global {
  namespace Express {
    interface Request {
      actor?: RequestActor;
      correlationId?: string;
    }
  }
}

export function issueAccessToken(actor: Omit<RequestActor, 'correlationId'>): string {
  return jwt.sign(actor, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] });
}

export function hasPermission(actor: RequestActor, requiredPermission: string): boolean {
  if (actor.roles.includes('OWNER')) return true;
  if (actor.permissions.includes('*')) return true;
  if (actor.permissions.includes(requiredPermission)) return true;
  const [modulePrefix] = requiredPermission.split(':');
  return Boolean(modulePrefix && actor.permissions.includes(`${modulePrefix}:*`));
}

export function correlationMiddleware(req: Request, res: Response, next: NextFunction) {
  const incoming = req.header('x-correlation-id');
  const correlationId = incoming && incoming.length <= 128 ? incoming : crypto.randomUUID();
  req.correlationId = correlationId;
  res.setHeader('x-correlation-id', correlationId);
  next();
}

export function authMiddleware(req: Request, _res: Response, next: NextFunction) {
  const header = req.header('authorization');
  const correlationId = req.correlationId ?? crypto.randomUUID();

  if (header?.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    try {
      const payload = jwt.verify(token, env.JWT_SECRET) as Omit<RequestActor, 'correlationId'>;
      req.actor = { ...payload, correlationId };
      return next();
    } catch {
      return next(AppError.unauthorized('Invalid or expired access token'));
    }
  }

  // Controlled demo actor for local development only (explicitly gated by env).
  if (env.ALLOW_DEMO_AUTH === 'true' && env.NODE_ENV !== 'production') {
    req.actor = {
      userId: 'demo-owner',
      tenantId: req.header('x-tenant-id') ?? 'tenant-acme',
      email: 'owner@annapoorna-erp.com',
      name: 'Rajesh Kumar',
      roles: ['OWNER' as UserRole],
      permissions: ['*'],
      correlationId,
    };
    return next();
  }

  return next(AppError.unauthorized());
}

export function requirePermission(permission: string) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.actor) return next(AppError.unauthorized());
    if (!hasPermission(req.actor, permission)) {
      return next(AppError.forbidden(`Missing required permission: ${permission}`));
    }
    return next();
  };
}
