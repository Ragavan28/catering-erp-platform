import { describe, it, expect } from 'vitest';
import jwt from 'jsonwebtoken';
import { hasPermission, issueAccessToken } from '../src/core/auth/auth.js';
import { env } from '../src/core/config/env.js';

describe('JWT Auth & RBAC', () => {
  it('issues and verifies a signed JWT access token with tenant and role claims', () => {
    const token = issueAccessToken({
      userId: 'usr-1',
      tenantId: 'tenant-1',
      email: 'owner@annapoorna-erp.com',
      name: 'Rajesh Kumar',
      roles: ['OWNER'],
      permissions: ['*'],
    });

    const decoded = jwt.verify(token, env.JWT_SECRET) as {
      userId: string;
      tenantId: string;
      email: string;
      roles: string[];
    };

    expect(decoded.userId).toBe('usr-1');
    expect(decoded.tenantId).toBe('tenant-1');
    expect(decoded.email).toBe('owner@annapoorna-erp.com');
    expect(decoded.roles).toEqual(['OWNER']);
  });

  it('enforces granular module permissions for non-owner roles', () => {
    const actor = {
      userId: 'usr-2',
      tenantId: 'tenant-1',
      email: 'ops@annapoorna-erp.com',
      name: 'Operations Lead',
      roles: ['OPERATIONS_MANAGER' as const],
      permissions: ['recipe-management:*', 'inventory-management:read'],
      correlationId: 'corr-auth-1',
    };

    expect(hasPermission(actor, 'recipe-management:write')).toBe(true);
    expect(hasPermission(actor, 'inventory-management:read')).toBe(true);
    expect(hasPermission(actor, 'invoice-management:approve')).toBe(false);
  });
});
