import crypto from 'node:crypto';
import type { AuditAction, RequestActor } from '@catering-erp/contracts';

export interface AuditRecord {
  id: string;
  tenantId: string;
  actorId?: string;
  actorEmail?: string;
  moduleId: string;
  entityType: string;
  entityId?: string;
  action: AuditAction;
  beforeState?: unknown;
  afterState?: unknown;
  metadata?: Record<string, unknown>;
  correlationId?: string;
  createdAt: string;
}

/**
 * Append-only audit service.
 * Records every sensitive mutation, config publish, rollback, workflow action, and AI proposal.
 */
export class AuditService {
  private readonly records: AuditRecord[] = [];

  record(input: {
    actor?: RequestActor;
    tenantId?: string;
    moduleId: string;
    entityType: string;
    entityId?: string;
    action: AuditAction;
    beforeState?: unknown;
    afterState?: unknown;
    metadata?: Record<string, unknown>;
  }): AuditRecord {
    const entry: AuditRecord = {
      id: `aud_${crypto.randomUUID().slice(0, 12)}`,
      tenantId: input.actor?.tenantId ?? input.tenantId ?? 'tenant-acme',
      actorId: input.actor?.userId,
      actorEmail: input.actor?.email,
      moduleId: input.moduleId,
      entityType: input.entityType,
      entityId: input.entityId,
      action: input.action,
      beforeState: input.beforeState,
      afterState: input.afterState,
      metadata: input.metadata ?? {},
      correlationId: input.actor?.correlationId,
      createdAt: new Date().toISOString(),
    };
    this.records.unshift(entry);
    if (this.records.length > 5000) this.records.pop();
    return entry;
  }

  list(tenantId: string, filters?: { moduleId?: string; entityType?: string; limit?: number }): AuditRecord[] {
    const filtered = this.records.filter((r) => {
      if (r.tenantId !== tenantId) return false;
      if (filters?.moduleId && r.moduleId !== filters.moduleId) return false;
      if (filters?.entityType && r.entityType !== filters.entityType) return false;
      return true;
    });
    return filtered.slice(0, filters?.limit ?? 100);
  }
}
