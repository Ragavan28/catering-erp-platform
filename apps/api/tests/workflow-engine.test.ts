import { describe, it, expect } from 'vitest';
import { AuditService } from '../src/core/audit/audit.service.js';
import { EventBusService } from '../src/core/event-bus/event-bus.service.js';
import { WorkflowEngineService } from '../src/core/workflow-engine/workflow-engine.service.js';

describe('WorkflowEngineService (Immutable Versions & Instance Pinning)', () => {
  function setup() {
    const audit = new AuditService();
    const bus = new EventBusService();
    return new WorkflowEngineService(audit, bus);
  }

  it('rejects workflow graphs with cycles or missing START node', () => {
    const wf = setup();
    const invalid = wf.validateGraph({
      code: 'BAD_WF',
      name: 'Invalid Graph',
      moduleId: 'workflow-management',
      triggerType: 'MANUAL',
      version: 1,
      status: 'DRAFT',
      inputSchema: {},
      outputSchema: {},
      permissions: [],
      timeoutMs: 60000,
      retryPolicy: { maxAttempts: 2, backoffMs: 1000, strategy: 'FIXED' },
      nodes: [
        { id: 'a', type: 'ACTION', label: 'A', position: { x: 0, y: 0 }, config: { timeoutMs: 1000, onError: 'FAIL' } },
        { id: 'b', type: 'ACTION', label: 'B', position: { x: 100, y: 0 }, config: { timeoutMs: 1000, onError: 'FAIL' } },
      ],
      edges: [
        { id: 'e1', source: 'a', target: 'b', conditionHandle: 'default' },
        { id: 'e2', source: 'b', target: 'a', conditionHandle: 'default' },
      ],
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.some((e) => e.code === 'START_NODE_COUNT')).toBe(true);
    expect(invalid.errors.some((e) => e.code === 'CYCLE_DETECTED')).toBe(true);
  });

  it('keeps running workflow instances pinned to their original version after a new publish', async () => {
    const wf = setup();
    const baseGraph = {
      code: 'PR_FLOW',
      name: 'Purchase Approval Flow',
      moduleId: 'purchase-management',
      triggerType: 'MANUAL' as const,
      version: 1,
      status: 'DRAFT' as const,
      inputSchema: {},
      outputSchema: {},
      permissions: [],
      timeoutMs: 60000,
      retryPolicy: { maxAttempts: 2, backoffMs: 1000, strategy: 'EXPONENTIAL' as const },
      nodes: [
        { id: 's', type: 'START' as const, label: 'Start', position: { x: 0, y: 0 }, config: { timeoutMs: 1000, onError: 'FAIL' as const } },
        { id: 'a', type: 'APPROVAL' as const, label: 'Manager Approval', position: { x: 150, y: 0 }, config: { assignedRoles: ['PURCHASE_MANAGER'], timeoutMs: 1000, onError: 'FAIL' as const } },
        { id: 'e', type: 'END' as const, label: 'Done', position: { x: 300, y: 0 }, config: { timeoutMs: 1000, onError: 'FAIL' as const } },
      ],
      edges: [
        { id: 'e1', source: 's', target: 'a', conditionHandle: 'default' as const },
        { id: 'e2', source: 'a', target: 'e', conditionHandle: 'approved' as const },
      ],
    };

    const v1 = wf.saveDraft('t1', baseGraph);
    await wf.publishVersion('t1', 'PR_FLOW', v1.versionNumber);

    const runningV1 = await wf.startInstance('t1', 'PR_FLOW', { amount: 50000 });
    expect(runningV1.versionNumber).toBe(1);
    expect(runningV1.status).toBe('WAITING_APPROVAL');

    // Publish v2 while v1 instance is still awaiting approval
    const v2 = wf.saveDraft('t1', { ...baseGraph, name: 'Purchase Approval Flow v2' });
    await wf.publishVersion('t1', 'PR_FLOW', v2.versionNumber);

    const runningV2 = await wf.startInstance('t1', 'PR_FLOW', { amount: 75000 });
    expect(runningV2.versionNumber).toBe(2);
    expect(wf.getInstance(runningV1.id)?.versionNumber).toBe(1);

    // Resolve v1 task cleanly against pinned v1 version
    const resolved = await wf.resolveTask(runningV1.id, runningV1.tasks[0].id, 'APPROVED');
    expect(resolved.status).toBe('COMPLETED');
    expect(resolved.versionNumber).toBe(1);

    // Rollback creates immutable v3 restoring v1
    const rolled = wf.rollback('t1', 'PR_FLOW', 1);
    expect(rolled.versionNumber).toBe(3);
    expect(rolled.status).toBe('PUBLISHED');
  });
});
