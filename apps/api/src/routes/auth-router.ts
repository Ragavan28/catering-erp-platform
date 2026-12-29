import { Router, type Request, type Response, type NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import type { UserRole } from '@catering-erp/contracts';
import { getPrisma } from '../core/db/prisma.js';
import { authMiddleware, issueAccessToken } from '../core/auth/auth.js';
import { AppError } from '../core/errors/app-error.js';
import type { AppContainer } from '../container.js';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  tenantCode: z.string().trim().optional(),
});

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  tenantCode: z.string().trim().default('ACME-CATERING'),
});

function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<void> | void) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function mapUserRoles(roleCodes: string[]): UserRole[] {
  const valid: UserRole[] = [
    'OWNER',
    'ADMIN',
    'OPERATIONS_MANAGER',
    'KITCHEN_MANAGER',
    'PURCHASE_MANAGER',
    'ACCOUNTANT',
    'HR_MANAGER',
    'SUPERVISOR',
    'VIEWER',
  ];
  const matched = roleCodes.filter((r): r is UserRole => valid.includes(r as UserRole));
  return matched.length > 0 ? matched : ['VIEWER'];
}

export function createAuthRouter(container: AppContainer): Router {
  const router = Router();

  router.post(
    '/login',
    asyncHandler(async (req, res) => {
      const body = loginSchema.parse(req.body);
      const email = body.email.toLowerCase();
      const prisma = getPrisma();

      let user;
      try {
        user = await prisma.user.findFirst({
          where: {
            email,
            isActive: true,
            deletedAt: null,
            ...(body.tenantCode ? { tenant: { code: body.tenantCode.toUpperCase() } } : {}),
          },
          include: {
            tenant: true,
            userRoles: { include: { role: true } },
          },
        });
      } catch {
        throw new AppError('DATABASE_UNAVAILABLE', 'Database connection failed. Ensure PostgreSQL is running.', 503);
      }

      if (!user) {
        throw AppError.unauthorized('Invalid email or password');
      }

      const validPassword = await bcrypt.compare(body.password, user.passwordHash);
      if (!validPassword) {
        throw AppError.unauthorized('Invalid email or password');
      }

      await prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      });

      const roles = mapUserRoles(user.userRoles.map((ur) => ur.role.code));
      const permissions = Array.from(new Set(user.userRoles.flatMap((ur) => ur.role.permissions)));
      const actorBase = {
        userId: user.id,
        tenantId: user.tenantId,
        email: user.email,
        name: user.name,
        roles,
        permissions,
      };
      const token = issueAccessToken(actorBase);

      container.audit.record({
        actor: { ...actorBase, correlationId: req.correlationId ?? 'auth-login' },
        moduleId: 'audit-management',
        entityType: 'User',
        entityId: user.id,
        action: 'LOGIN',
        afterState: { email: user.email, roles },
      });

      res.json({
        success: true,
        data: {
          token,
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
            tenantId: user.tenantId,
            tenantCode: user.tenant.code,
            tenantName: user.tenant.name,
            roles,
            permissions,
          },
        },
      });
    }),
  );

  router.post(
    '/register',
    asyncHandler(async (req, res) => {
      const body = registerSchema.parse(req.body);
      const email = body.email.toLowerCase();
      const prisma = getPrisma();

      let tenant;
      try {
        tenant = await prisma.tenant.findUnique({ where: { code: body.tenantCode.toUpperCase() } });
      } catch {
        throw new AppError('DATABASE_UNAVAILABLE', 'Database connection failed. Ensure PostgreSQL is running.', 503);
      }

      if (!tenant) {
        throw AppError.notFound('Tenant', body.tenantCode);
      }

      const existing = await prisma.user.findUnique({
        where: { tenantId_email: { tenantId: tenant.id, email } },
      });
      if (existing) {
        throw AppError.conflict('An account with this email already exists');
      }

      // Self-registered accounts always receive OPERATIONS_MANAGER (never OWNER)
      const opsRole = await prisma.role.upsert({
        where: { tenantId_code: { tenantId: tenant.id, code: 'OPERATIONS_MANAGER' } },
        update: {},
        create: {
          tenantId: tenant.id,
          code: 'OPERATIONS_MANAGER',
          name: 'Operations Manager',
          description: 'Manage daily menus, recipes, meal counts, kitchen plans, inventory & purchase drafts.',
          permissions: [
            'company-management:read',
            'crm-management:*',
            'event-booking-management:*',
            'equipment-management:*',
            'employee-management:read',
            'employee-onboarding:read',
            'attendance-management:*',
            'leave-management:*',
            'client-contract-management:read',
            'food-item-management:*',
            'recipe-management:*',
            'menu-management:*',
            'menu-scheduling:*',
            'meal-count-management:*',
            'meal-forecasting:read',
            'kitchen-production:*',
            'inventory-management:*',
            'stock-movement:*',
            'supplier-management:read',
            'purchase-management:read',
            'purchase-management:write',
            'notifications:read',
            'reports-and-analytics:read',
            'ai-assistant:read',
            'ai-assistant:propose',
            'audit-management:read',
          ],
          isSystem: true,
        },
      });

      const passwordHash = await bcrypt.hash(body.password, 10);
      const created = await prisma.user.create({
        data: {
          tenantId: tenant.id,
          email,
          name: body.name,
          passwordHash,
          isActive: true,
          lastLoginAt: new Date(),
          userRoles: { create: [{ roleId: opsRole.id }] },
        },
      });

      const roles: UserRole[] = ['OPERATIONS_MANAGER'];
      const actorBase = {
        userId: created.id,
        tenantId: tenant.id,
        email: created.email,
        name: created.name,
        roles,
        permissions: opsRole.permissions,
      };
      const token = issueAccessToken(actorBase);

      container.audit.record({
        actor: { ...actorBase, correlationId: req.correlationId ?? 'auth-register' },
        moduleId: 'audit-management',
        entityType: 'User',
        entityId: created.id,
        action: 'CREATE',
        afterState: { email: created.email, roles },
      });

      res.status(201).json({
        success: true,
        data: {
          token,
          user: {
            id: created.id,
            email: created.email,
            name: created.name,
            tenantId: tenant.id,
            tenantCode: tenant.code,
            tenantName: tenant.name,
            roles,
            permissions: opsRole.permissions,
          },
        },
      });
    }),
  );

  router.get(
    '/me',
    authMiddleware,
    asyncHandler(async (req, res) => {
      const actor = req.actor!;
      const prisma = getPrisma();

      let tenantInfo = { code: 'ACME-CATERING', name: 'Annapoorna Enterprise Catering Pvt Ltd' };
      try {
        const tenant = await prisma.tenant.findUnique({ where: { id: actor.tenantId } });
        if (tenant) tenantInfo = { code: tenant.code, name: tenant.name };
      } catch {
        // Fallback label if token checked without active DB
      }

      res.json({
        success: true,
        data: {
          id: actor.userId,
          email: actor.email,
          name: actor.name,
          tenantId: actor.tenantId,
          tenantCode: tenantInfo.code,
          tenantName: tenantInfo.name,
          roles: actor.roles,
          permissions: actor.permissions,
        },
      });
    }),
  );

  router.post('/logout', authMiddleware, (req, res) => {
    container.audit.record({
      actor: req.actor,
      moduleId: 'audit-management',
      entityType: 'User',
      entityId: req.actor?.userId,
      action: 'UPDATE',
      afterState: { event: 'LOGOUT' },
    });
    res.json({ success: true, data: { loggedOut: true } });
  });

  return router;
}
