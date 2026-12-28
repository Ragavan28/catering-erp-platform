import { z } from 'zod';

export const uuidSchema = z.string().min(1);
export const isoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD date');
export const isoDateTimeSchema = z.string().datetime({ offset: true }).or(z.string().min(10));
export const decimalStringSchema = z.union([
  z.number(),
  z.string().regex(/^-?\d+(\.\d{1,4})?$/, 'Expected numeric decimal string'),
]);

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(25),
  search: z.string().max(200).optional(),
  sortBy: z.string().max(64).optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export const apiErrorSchema = z.object({
  code: z.string(),
  message: z.string(),
  details: z.unknown().optional(),
  correlationId: z.string().optional(),
  timestamp: z.string(),
});

export type ApiError = z.infer<typeof apiErrorSchema>;

export function createApiResponseSchema<T extends z.ZodTypeAny>(dataSchema: T) {
  return z.object({
    success: z.literal(true),
    data: dataSchema,
    meta: z
      .object({
        page: z.number().optional(),
        limit: z.number().optional(),
        total: z.number().optional(),
        version: z.string().optional(),
        correlationId: z.string().optional(),
      })
      .optional(),
  });
}

export interface ApiResponse<T> {
  success: true;
  data: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    version?: string;
    correlationId?: string;
  };
}

export const userRoleSchema = z.enum([
  'OWNER',
  'ADMIN',
  'OPERATIONS_MANAGER',
  'KITCHEN_MANAGER',
  'PURCHASE_MANAGER',
  'ACCOUNTANT',
  'HR_MANAGER',
  'SUPERVISOR',
  'VIEWER',
]);

export type UserRole = z.infer<typeof userRoleSchema>;

export interface RequestActor {
  userId: string;
  tenantId: string;
  email: string;
  name: string;
  roles: UserRole[];
  permissions: string[];
  companyScopeIds?: string[];
  correlationId: string;
}

export const auditActionSchema = z.enum([
  'CREATE',
  'UPDATE',
  'DELETE',
  'APPROVE',
  'REJECT',
  'PUBLISH',
  'ROLLBACK',
  'ENABLE',
  'DISABLE',
  'AI_PROPOSE',
  'EXECUTE',
  'LOGIN',
]);

export type AuditAction = z.infer<typeof auditActionSchema>;
