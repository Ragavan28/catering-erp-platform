import { describe, it, expect } from 'vitest';
import { AuditService } from '../src/core/audit/audit.service.js';
import { EventBusService } from '../src/core/event-bus/event-bus.service.js';
import { ConfigEngineService } from '../src/core/config-engine/config-engine.service.js';

describe('ConfigEngineService (Versioning, Snapshots & Safe Rollback)', () => {
  it('preserves historical snapshots and creates a new immutable version on rollback', async () => {
    const engine = new ConfigEngineService(new AuditService(), new EventBusService());
    const d1 = engine.createDraft('t1', {
      configKey: 'pricing.tax',
      configType: 'PRICING_RULES',
      moduleId: 'billing-management',
      payload: { taxPercent: 5 },
      changeSummary: 'Initial GST rate',
    });
    await engine.publish('t1', d1.id);
    const snapV1 = engine.captureSnapshot('t1', 'pricing.tax');

    const d2 = engine.createDraft('t1', {
      configKey: 'pricing.tax',
      configType: 'PRICING_RULES',
      moduleId: 'billing-management',
      payload: { taxPercent: 12 },
      changeSummary: 'Updated rate',
    });
    await engine.publish('t1', d2.id);

    // Historical transaction snapshot remains untouched
    expect(snapV1?.payload.taxPercent).toBe(5);
    expect(engine.captureSnapshot('t1', 'pricing.tax')?.payload.taxPercent).toBe(12);

    // Rollback to v1 appends immutable v3
    const restored = await engine.rollback('t1', 'pricing.tax', 1, 'Revert GST adjustment');
    expect(restored.versionNumber).toBe(3);
    expect(restored.payload.taxPercent).toBe(5);
    expect(engine.captureSnapshot('t1', 'pricing.tax')?.version).toBe(3);
  });
});
