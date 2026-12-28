import crypto from 'node:crypto';
import {
  createConfigDraftSchema,
  type ConfigurationSnapshot,
  type ConfigurationType,
  type RequestActor,
} from '@catering-erp/contracts';
import type { AuditService } from '../audit/audit.service.js';
import type { EventBusService } from '../event-bus/event-bus.service.js';
import { AppError } from '../errors/app-error.js';

export interface ConfigVersionRecord {
  id: string;
  configKey: string;
  configType: ConfigurationType;
  moduleId: string;
  scopeType: 'TENANT' | 'COMPANY' | 'LOCATION' | 'ROLE';
  scopeId?: string | null;
  versionNumber: number;
  status: 'DRAFT' | 'VALIDATED' | 'PUBLISHED' | 'SUPERSEDED' | 'ROLLED_BACK';
  payload: Record<string, unknown>;
  changeSummary: string;
  createdBy: string;
  publishedBy?: string;
  publishedAt?: string;
  rolledBackFrom?: number;
  createdAt: string;
}

interface ConfigBucket {
  tenantId: string;
  configKey: string;
  configType: ConfigurationType;
  moduleId: string;
  scopeType: 'TENANT' | 'COMPANY' | 'LOCATION' | 'ROLE';
  scopeId?: string | null;
  activeVersion: number;
  versions: ConfigVersionRecord[];
}

/**
 * Versioned Configuration Engine supporting:
 * Draft -> Validate -> Publish -> Preview -> Rollback -> Immutable Historical Snapshots.
 */
export class ConfigEngineService {
  private readonly buckets = new Map<string, ConfigBucket>();

  constructor(
    private readonly audit: AuditService,
    private readonly eventBus: EventBusService,
  ) {}

  private bucketKey(tenantId: string, configKey: string, scopeType: string, scopeId?: string | null) {
    return `${tenantId}::${configKey}::${scopeType}::${scopeId ?? 'GLOBAL'}`;
  }

  createDraft(tenantId: string, rawInput: unknown, actor?: RequestActor): ConfigVersionRecord {
    const input = createConfigDraftSchema.parse(rawInput);
    const key = this.bucketKey(tenantId, input.configKey, input.scopeType, input.scopeId);
    let bucket = this.buckets.get(key);
    if (!bucket) {
      bucket = {
        tenantId,
        configKey: input.configKey,
        configType: input.configType,
        moduleId: input.moduleId,
        scopeType: input.scopeType,
        scopeId: input.scopeId,
        activeVersion: 0,
        versions: [],
      };
      this.buckets.set(key, bucket);
    }

    const nextVersion = bucket.versions.length + 1;
    const version: ConfigVersionRecord = {
      id: `cfgv_${crypto.randomUUID().slice(0, 10)}`,
      configKey: input.configKey,
      configType: input.configType,
      moduleId: input.moduleId,
      scopeType: input.scopeType,
      scopeId: input.scopeId,
      versionNumber: nextVersion,
      status: 'DRAFT',
      payload: structuredClone(input.payload),
      changeSummary: input.changeSummary,
      createdBy: actor?.email ?? 'system',
      createdAt: new Date().toISOString(),
    };

    bucket.versions.push(version);
    this.audit.record({
      actor,
      tenantId,
      moduleId: input.moduleId,
      entityType: 'ConfigurationVersion',
      entityId: version.id,
      action: 'CREATE',
      afterState: version,
    });
    return version;
  }

  validateDraft(versionId: string): { valid: boolean; errors: string[] } {
    const found = this.findVersion(versionId);
    if (!found) throw AppError.notFound('ConfigurationVersion', versionId);
    const errors: string[] = [];

    if (!found.version.payload || typeof found.version.payload !== 'object') {
      errors.push('Configuration payload must be a JSON object');
    }
    const serialized = JSON.stringify(found.version.payload);
    if (serialized.includes('__proto__') || serialized.includes('constructor(')) {
      errors.push('Configuration payload contains disallowed prototype or code keys');
    }
    if (errors.length === 0) found.version.status = 'VALIDATED';
    return { valid: errors.length === 0, errors };
  }

  async publish(tenantId: string, versionId: string, actor?: RequestActor): Promise<ConfigVersionRecord> {
    const found = this.findVersion(versionId);
    if (!found || found.bucket.tenantId !== tenantId) throw AppError.notFound('ConfigurationVersion', versionId);

    const validation = this.validateDraft(versionId);
    if (!validation.valid) throw AppError.validationFailed('Configuration validation failed', validation.errors);

    const { bucket, version } = found;
    const prevActive = bucket.versions.find((v) => v.status === 'PUBLISHED');
    if (prevActive && prevActive.id !== version.id) {
      prevActive.status = 'SUPERSEDED';
    }

    version.status = 'PUBLISHED';
    version.publishedBy = actor?.email ?? 'system';
    version.publishedAt = new Date().toISOString();
    bucket.activeVersion = version.versionNumber;

    this.audit.record({
      actor,
      tenantId,
      moduleId: bucket.moduleId,
      entityType: 'ConfigurationVersion',
      entityId: version.id,
      action: 'PUBLISH',
      beforeState: prevActive ? { version: prevActive.versionNumber, payload: prevActive.payload } : null,
      afterState: { version: version.versionNumber, payload: version.payload },
    });

    await this.eventBus.publish({
      eventType: 'ConfigurationPublished.v1',
      sourceModule: 'system-configuration',
      tenantId,
      correlationId: actor?.correlationId,
      idempotencyKey: `cfg-pub-${version.id}`,
      payload: {
        configKey: bucket.configKey,
        configType: bucket.configType,
        version: version.versionNumber,
      },
    });

    return version;
  }

  async rollback(
    tenantId: string,
    configKey: string,
    targetVersionNumber: number,
    reason: string,
    scopeType: 'TENANT' | 'COMPANY' | 'LOCATION' | 'ROLE' = 'TENANT',
    scopeId?: string | null,
    actor?: RequestActor,
  ): Promise<ConfigVersionRecord> {
    const bucket = this.buckets.get(this.bucketKey(tenantId, configKey, scopeType, scopeId));
    if (!bucket) throw AppError.notFound('Configuration', configKey);

    const target = bucket.versions.find((v) => v.versionNumber === targetVersionNumber);
    if (!target) throw AppError.notFound('ConfigurationVersion', `${configKey}@v${targetVersionNumber}`);

    // Rollback creates a NEW immutable published version cloned from the target
    // so full historical audit trail is never overwritten or erased.
    const currentPublished = bucket.versions.find((v) => v.status === 'PUBLISHED');
    if (currentPublished) currentPublished.status = 'ROLLED_BACK';

    const nextVersionNumber = bucket.versions.length + 1;
    const restored: ConfigVersionRecord = {
      id: `cfgv_${crypto.randomUUID().slice(0, 10)}`,
      configKey: bucket.configKey,
      configType: bucket.configType,
      moduleId: bucket.moduleId,
      scopeType: bucket.scopeType,
      scopeId: bucket.scopeId,
      versionNumber: nextVersionNumber,
      status: 'PUBLISHED',
      payload: structuredClone(target.payload),
      changeSummary: `Rollback to v${targetVersionNumber}: ${reason}`,
      createdBy: actor?.email ?? 'system',
      publishedBy: actor?.email ?? 'system',
      publishedAt: new Date().toISOString(),
      rolledBackFrom: currentPublished?.versionNumber,
      createdAt: new Date().toISOString(),
    };
    bucket.versions.push(restored);
    bucket.activeVersion = restored.versionNumber;

    this.audit.record({
      actor,
      tenantId,
      moduleId: bucket.moduleId,
      entityType: 'ConfigurationVersion',
      entityId: restored.id,
      action: 'ROLLBACK',
      beforeState: currentPublished ? { version: currentPublished.versionNumber } : null,
      afterState: { version: restored.versionNumber, restoredFrom: targetVersionNumber, reason },
    });

    await this.eventBus.publish({
      eventType: 'ConfigurationRolledBack.v1',
      sourceModule: 'system-configuration',
      tenantId,
      correlationId: actor?.correlationId,
      idempotencyKey: `cfg-rb-${restored.id}`,
      payload: {
        configKey,
        newVersion: restored.versionNumber,
        targetVersionNumber,
        reason,
      },
    });

    return restored;
  }

  /** Returns an immutable snapshot to persist on historical transactions. */
  captureSnapshot(
    tenantId: string,
    configKey: string,
    scopeType: 'TENANT' | 'COMPANY' | 'LOCATION' | 'ROLE' = 'TENANT',
    scopeId?: string | null,
  ): ConfigurationSnapshot | null {
    const bucket = this.buckets.get(this.bucketKey(tenantId, configKey, scopeType, scopeId));
    if (!bucket) return null;
    const active = bucket.versions.find((v) => v.status === 'PUBLISHED');
    if (!active) return null;
    return {
      configKey: active.configKey,
      configType: active.configType,
      version: active.versionNumber,
      payload: structuredClone(active.payload),
      publishedAt: active.publishedAt ?? active.createdAt,
      publishedBy: active.publishedBy ?? active.createdBy,
    };
  }

  listAll(tenantId: string) {
    return Array.from(this.buckets.values())
      .filter((b) => b.tenantId === tenantId)
      .map((b) => ({
        configKey: b.configKey,
        configType: b.configType,
        moduleId: b.moduleId,
        scopeType: b.scopeType,
        scopeId: b.scopeId,
        activeVersion: b.activeVersion,
        versions: b.versions,
      }));
  }

  private findVersion(versionId: string): { bucket: ConfigBucket; version: ConfigVersionRecord } | null {
    for (const bucket of this.buckets.values()) {
      const version = bucket.versions.find((v) => v.id === versionId);
      if (version) return { bucket, version };
    }
    return null;
  }
}
