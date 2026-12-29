import { describe, it, expect } from 'vitest';
import { AuditService } from '../src/core/audit/audit.service.js';
import { ModuleRegistryService } from '../src/core/module-registry/module-registry.service.js';
import { createContainer } from '../src/container.js';

describe('ModuleRegistryService', () => {
  it('registers all 34 catering ERP modules with an acyclic dependency graph', () => {
    const c = createContainer();
    const validation = c.moduleRegistry.validateAllDependencies();
    expect(c.moduleRegistry.list().length).toBe(34);
    expect(validation.valid).toBe(true);
    expect(validation.missing).toEqual([]);
    expect(validation.cycles).toEqual([]);
  });

  it('rejects circular module dependencies', () => {
    const reg = new ModuleRegistryService(new AuditService());
    reg.register({
      moduleId: 'mod-a',
      name: 'Module A',
      version: '1.0.0',
      description: 'Test A',
      tier: 'PLATFORM',
      dependencies: ['mod-b'],
      permissions: [],
      emittedEvents: [],
      consumedEvents: [],
      navigation: [],
      apiContracts: [],
      defaultConfig: {},
      status: 'ACTIVE',
      isCore: false,
    });

    expect(() =>
      reg.register({
        moduleId: 'mod-b',
        name: 'Module B',
        version: '1.0.0',
        description: 'Test B',
        tier: 'PLATFORM',
        dependencies: ['mod-a'],
        permissions: [],
        emittedEvents: [],
        consumedEvents: [],
        navigation: [],
        apiContracts: [],
        defaultConfig: {},
        status: 'ACTIVE',
        isCore: false,
      }),
    ).toThrow(/Circular module dependency/);
  });

  it('blocks disabling a module when active modules depend on it', () => {
    const c = createContainer();
    expect(() => c.moduleRegistry.setEnabled('inventory-management', false)).toThrow(/Cannot disable/);
  });

  it('allows disabling a leaf module safely while recording preservation audit log', () => {
    const c = createContainer();
    const updated = c.moduleRegistry.setEnabled('meal-forecasting', false);
    expect(updated.status).toBe('DISABLED');
    const logs = c.audit.list('tenant-acme', { entityType: 'Module' });
    expect(logs[0]?.metadata?.dataPreserved).toBe(true);
  });
});
