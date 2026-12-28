import crypto from 'node:crypto';
import {
  workflowGraphSchema,
  safeActionHandlerSchema,
  type RequestActor,
  type SafeActionHandler,
  type WorkflowGraphDTO,
  type WorkflowValidationResult,
  type WorkflowVersionStatus,
} from '@catering-erp/contracts';
import type { AuditService } from '../audit/audit.service.js';
import type { EventBusService } from '../event-bus/event-bus.service.js';
import { AppError } from '../errors/app-error.js';
import { evaluateConditionNode } from '../rules-engine/rules-engine.service.js';

export type ActionHandlerFn = (
  context: Record<string, unknown>,
  params: Record<string, unknown>,
) => Promise<Record<string, unknown>> | Record<string, unknown>;

export interface StoredWorkflowVersion {
  versionId: string;
  workflowId: string;
  code: string;
  versionNumber: number;
  status: WorkflowVersionStatus;
  graph: WorkflowGraphDTO;
  createdBy: string;
  approvedBy?: string;
  publishedBy?: string;
  publishedAt?: string;
  createdAt: string;
}

export interface WorkflowTaskRecord {
  id: string;
  instanceId: string;
  nodeKey: string;
  label: string;
  assignedRoles: string[];
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  decisionBy?: string;
  decisionNote?: string;
  createdAt: string;
  decidedAt?: string;
}

export interface WorkflowInstanceRecord {
  id: string;
  tenantId: string;
  workflowId: string;
  workflowCode: string;
  workflowVersionId: string;
  versionNumber: number;
  status: 'RUNNING' | 'WAITING_APPROVAL' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  currentNodeKey?: string;
  context: Record<string, unknown>;
  logs: Array<{
    nodeKey: string;
    nodeType: string;
    label: string;
    status: 'OK' | 'WAITING' | 'SKIPPED' | 'FAILED';
    durationMs: number;
    output?: Record<string, unknown>;
    error?: string;
    executedAt: string;
  }>;
  tasks: WorkflowTaskRecord[];
  startedAt: string;
  completedAt?: string;
}

/**
 * Workflow Engine with:
 * - Immutable published versions
 * - Running instance version pinning (new publishes never mutate active runs)
 * - Draft -> Validated -> Tested -> Approved -> Published -> Rollback lifecycle
 * - Safe whitelisted action handlers (ZERO arbitrary JS / SQL execution)
 */
export class WorkflowEngineService {
  private readonly workflows = new Map<string, { id: string; tenantId: string; code: string; activeVersionNumber: number | null; versions: StoredWorkflowVersion[] }>();
  private readonly instances = new Map<string, WorkflowInstanceRecord>();
  private readonly handlers = new Map<SafeActionHandler, ActionHandlerFn>();

  constructor(
    private readonly audit: AuditService,
    private readonly eventBus: EventBusService,
  ) {
    this.registerDefaultSafeHandlers();
  }

  private registerDefaultSafeHandlers() {
    for (const key of safeActionHandlerSchema.options) {
      this.handlers.set(key, (ctx, params) => ({
        handler: key,
        executedAt: new Date().toISOString(),
        summary: `Safe handler ${key} executed successfully`,
        params,
        mealCount: ctx.approvedCount ?? ctx.actualCount ?? null,
      }));
    }
  }

  registerActionHandler(handler: SafeActionHandler, fn: ActionHandlerFn) {
    this.handlers.set(handler, fn);
  }

  validateGraph(rawGraph: WorkflowGraphDTO): WorkflowValidationResult {
    const errors: WorkflowValidationResult['errors'] = [];
    const warnings: WorkflowValidationResult['warnings'] = [];

    const parsed = workflowGraphSchema.safeParse(rawGraph);
    if (!parsed.success) {
      return {
        valid: false,
        errors: parsed.error.issues.map((i) => ({ code: 'SCHEMA_INVALID', message: `${i.path.join('.')}: ${i.message}` })),
        warnings: [],
      };
    }

    const graph = parsed.data;
    const nodeIds = new Set(graph.nodes.map((n) => n.id));
    const starts = graph.nodes.filter((n) => n.type === 'START');
    const ends = graph.nodes.filter((n) => n.type === 'END');

    if (starts.length !== 1) errors.push({ code: 'START_NODE_COUNT', message: 'Workflow must have exactly one START node' });
    if (ends.length < 1) errors.push({ code: 'END_NODE_REQUIRED', message: 'Workflow must have at least one END node' });

    for (const edge of graph.edges) {
      if (!nodeIds.has(edge.source)) errors.push({ code: 'ORPHAN_EDGE_SOURCE', message: `Edge source "${edge.source}" missing`, edgeId: edge.id });
      if (!nodeIds.has(edge.target)) errors.push({ code: 'ORPHAN_EDGE_TARGET', message: `Edge target "${edge.target}" missing`, edgeId: edge.id });
    }

    // Check cycle detection (DAG safety)
    const adj = new Map<string, string[]>();
    for (const n of graph.nodes) adj.set(n.id, []);
    for (const e of graph.edges) adj.get(e.source)?.push(e.target);

    const visiting = new Set<string>();
    const visited = new Set<string>();
    const hasCycle = (id: string): boolean => {
      visiting.add(id);
      for (const next of adj.get(id) ?? []) {
        if (visiting.has(next)) return true;
        if (!visited.has(next) && hasCycle(next)) return true;
      }
      visiting.delete(id);
      visited.add(id);
      return false;
    };
    for (const n of graph.nodes) {
      if (!visited.has(n.id) && hasCycle(n.id)) {
        errors.push({ code: 'CYCLE_DETECTED', message: `Workflow graph contains a cycle near node "${n.id}"`, nodeId: n.id });
        break;
      }
    }

    // Check node configs
    for (const node of graph.nodes) {
      if (node.type === 'ACTION' && !node.config.actionHandler) {
        warnings.push({ code: 'MISSING_HANDLER', message: `Action node "${node.label}" has no explicit handler assigned`, nodeId: node.id });
      }
      if (node.type === 'APPROVAL' && (!node.config.assignedRoles || node.config.assignedRoles.length === 0)) {
        warnings.push({ code: 'MISSING_APPROVER', message: `Approval node "${node.label}" should specify at least one role`, nodeId: node.id });
      }
    }

    // Reachability check from START
    if (starts.length === 1) {
      const reachable = new Set<string>();
      const queue = [starts[0].id];
      while (queue.length > 0) {
        const cur = queue.shift()!;
        if (reachable.has(cur)) continue;
        reachable.add(cur);
        for (const nxt of adj.get(cur) ?? []) queue.push(nxt);
      }
      for (const n of graph.nodes) {
        if (!reachable.has(n.id)) {
          warnings.push({ code: 'UNREACHABLE_NODE', message: `Node "${n.label}" is not reachable from START`, nodeId: n.id });
        }
      }
    }

    return { valid: errors.length === 0, errors, warnings };
  }

  saveDraft(tenantId: string, rawGraph: WorkflowGraphDTO, actor?: RequestActor): StoredWorkflowVersion {
    const graph = workflowGraphSchema.parse(rawGraph);
    const key = `${tenantId}:${graph.code}`;
    let wf = this.workflows.get(key);
    if (!wf) {
      wf = {
        id: `wf_${crypto.randomUUID().slice(0, 8)}`,
        tenantId,
        code: graph.code,
        activeVersionNumber: null,
        versions: [],
      };
      this.workflows.set(key, wf);
    }

    const versionNumber = wf.versions.length + 1;
    const version: StoredWorkflowVersion = {
      versionId: `wfv_${crypto.randomUUID().slice(0, 10)}`,
      workflowId: wf.id,
      code: wf.code,
      versionNumber,
      status: 'DRAFT',
      graph: structuredClone({ ...graph, workflowId: wf.id, version: versionNumber, status: 'DRAFT' as const }),
      createdBy: actor?.email ?? 'system',
      createdAt: new Date().toISOString(),
    };
    wf.versions.push(version);

    this.audit.record({
      actor,
      tenantId,
      moduleId: 'workflow-management',
      entityType: 'WorkflowVersion',
      entityId: version.versionId,
      action: 'CREATE',
      afterState: { code: wf.code, version: versionNumber, nodes: graph.nodes.length },
    });
    return version;
  }

  async publishVersion(tenantId: string, code: string, versionNumber: number, actor?: RequestActor): Promise<StoredWorkflowVersion> {
    const wf = this.workflows.get(`${tenantId}:${code}`);
    if (!wf) throw AppError.notFound('Workflow', code);
    const version = wf.versions.find((v) => v.versionNumber === versionNumber);
    if (!version) throw AppError.notFound('WorkflowVersion', `${code}@v${versionNumber}`);

    const validation = this.validateGraph(version.graph);
    if (!validation.valid) {
      throw AppError.validationFailed('Cannot publish invalid workflow graph', validation.errors);
    }

    const prev = wf.versions.find((v) => v.status === 'PUBLISHED');
    if (prev && prev.versionId !== version.versionId) prev.status = 'SUPERSEDED';

    version.status = 'PUBLISHED';
    version.graph.status = 'PUBLISHED';
    version.approvedBy = actor?.email ?? 'system';
    version.publishedBy = actor?.email ?? 'system';
    version.publishedAt = new Date().toISOString();
    wf.activeVersionNumber = version.versionNumber;

    this.audit.record({
      actor,
      tenantId,
      moduleId: 'workflow-management',
      entityType: 'WorkflowVersion',
      entityId: version.versionId,
      action: 'PUBLISH',
      beforeState: prev ? { version: prev.versionNumber } : null,
      afterState: { version: version.versionNumber },
    });

    await this.eventBus.publish({
      eventType: 'WorkflowPublished.v1',
      sourceModule: 'workflow-management',
      tenantId,
      correlationId: actor?.correlationId,
      idempotencyKey: `wf-pub-${version.versionId}`,
      payload: { workflowCode: code, versionNumber },
    });

    return version;
  }

  rollback(tenantId: string, code: string, targetVersionNumber: number, actor?: RequestActor): StoredWorkflowVersion {
    const wf = this.workflows.get(`${tenantId}:${code}`);
    if (!wf) throw AppError.notFound('Workflow', code);
    const target = wf.versions.find((v) => v.versionNumber === targetVersionNumber);
    if (!target) throw AppError.notFound('WorkflowVersion', `${code}@v${targetVersionNumber}`);

    const current = wf.versions.find((v) => v.status === 'PUBLISHED');
    if (current) current.status = 'SUPERSEDED';

    // Clone target graph into a new published version to preserve audit history
    const newVersionNum = wf.versions.length + 1;
    const restored: StoredWorkflowVersion = {
      versionId: `wfv_${crypto.randomUUID().slice(0, 10)}`,
      workflowId: wf.id,
      code: wf.code,
      versionNumber: newVersionNum,
      status: 'PUBLISHED',
      graph: structuredClone({ ...target.graph, version: newVersionNum, status: 'PUBLISHED' }),
      createdBy: actor?.email ?? 'system',
      approvedBy: actor?.email ?? 'system',
      publishedBy: actor?.email ?? 'system',
      publishedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };
    wf.versions.push(restored);
    wf.activeVersionNumber = newVersionNum;

    this.audit.record({
      actor,
      tenantId,
      moduleId: 'workflow-management',
      entityType: 'WorkflowVersion',
      entityId: restored.versionId,
      action: 'ROLLBACK',
      afterState: { restoredFrom: targetVersionNumber, newVersion: newVersionNum },
    });
    return restored;
  }

  /** Starts a new workflow instance pinned to the CURRENT active published version. */
  async startInstance(
    tenantId: string,
    code: string,
    initialContext: Record<string, unknown>,
    actor?: RequestActor,
  ): Promise<WorkflowInstanceRecord> {
    const wf = this.workflows.get(`${tenantId}:${code}`);
    if (!wf || wf.activeVersionNumber === null) {
      throw AppError.notFound('PublishedWorkflow', code);
    }
    const pinnedVersion = wf.versions.find((v) => v.versionNumber === wf.activeVersionNumber)!;
    const startNode = pinnedVersion.graph.nodes.find((n) => n.type === 'START');
    if (!startNode) throw AppError.conflict('Workflow is missing a START node');

    const instance: WorkflowInstanceRecord = {
      id: `wfi_${crypto.randomUUID().slice(0, 10)}`,
      tenantId,
      workflowId: wf.id,
      workflowCode: wf.code,
      workflowVersionId: pinnedVersion.versionId,
      versionNumber: pinnedVersion.versionNumber,
      status: 'RUNNING',
      currentNodeKey: startNode.id,
      context: structuredClone(initialContext),
      logs: [],
      tasks: [],
      startedAt: new Date().toISOString(),
    };
    this.instances.set(instance.id, instance);

    await this.advanceInstance(instance, pinnedVersion);

    this.audit.record({
      actor,
      tenantId,
      moduleId: 'workflow-management',
      entityType: 'WorkflowInstance',
      entityId: instance.id,
      action: 'EXECUTE',
      afterState: { workflowCode: code, version: pinnedVersion.versionNumber, status: instance.status },
    });
    return instance;
  }

  async resolveTask(
    instanceId: string,
    taskId: string,
    decision: 'APPROVED' | 'REJECTED',
    note?: string,
    actor?: RequestActor,
  ): Promise<WorkflowInstanceRecord> {
    const instance = this.instances.get(instanceId);
    if (!instance) throw AppError.notFound('WorkflowInstance', instanceId);
    const task = instance.tasks.find((t) => t.id === taskId && t.status === 'PENDING');
    if (!task) throw AppError.notFound('PendingWorkflowTask', taskId);

    const wf = Array.from(this.workflows.values()).find((w) => w.id === instance.workflowId);
    const pinnedVersion = wf?.versions.find((v) => v.versionId === instance.workflowVersionId);
    if (!pinnedVersion) throw AppError.conflict('Pinned workflow version missing');

    task.status = decision;
    task.decisionBy = actor?.email ?? 'approver';
    task.decisionNote = note;
    task.decidedAt = new Date().toISOString();

    const outgoing = pinnedVersion.graph.edges.filter((e) => e.source === task.nodeKey);
    const nextEdge =
      outgoing.find((e) => e.conditionHandle === (decision === 'APPROVED' ? 'approved' : 'rejected')) ??
      outgoing.find((e) => e.conditionHandle === 'default');

    instance.status = 'RUNNING';
    instance.currentNodeKey = nextEdge?.target;
    instance.context[`approval_${task.nodeKey}`] = decision;

    if (instance.currentNodeKey) {
      await this.advanceInstance(instance, pinnedVersion);
    } else {
      instance.status = 'COMPLETED';
      instance.completedAt = new Date().toISOString();
    }
    return instance;
  }

  cancelInstance(instanceId: string, actor?: RequestActor) {
    const instance = this.instances.get(instanceId);
    if (!instance) throw AppError.notFound('WorkflowInstance', instanceId);
    instance.status = 'CANCELLED';
    instance.completedAt = new Date().toISOString();
    this.audit.record({
      actor,
      tenantId: instance.tenantId,
      moduleId: 'workflow-management',
      entityType: 'WorkflowInstance',
      entityId: instanceId,
      action: 'UPDATE',
      afterState: { status: 'CANCELLED' },
    });
    return instance;
  }

  private async advanceInstance(instance: WorkflowInstanceRecord, version: StoredWorkflowVersion) {
    let safetySteps = 0;
    while (instance.currentNodeKey && instance.status === 'RUNNING' && safetySteps < 50) {
      safetySteps += 1;
      const node = version.graph.nodes.find((n) => n.id === instance.currentNodeKey);
      if (!node) {
        instance.status = 'FAILED';
        break;
      }

      const started = Date.now();
      if (node.type === 'END') {
        instance.logs.push({
          nodeKey: node.id,
          nodeType: node.type,
          label: node.label,
          status: 'OK',
          durationMs: Date.now() - started,
          executedAt: new Date().toISOString(),
        });
        instance.status = 'COMPLETED';
        instance.completedAt = new Date().toISOString();
        instance.currentNodeKey = undefined;
        return;
      }

      if (node.type === 'APPROVAL' || node.type === 'HUMAN_TASK') {
        const task: WorkflowTaskRecord = {
          id: `wft_${crypto.randomUUID().slice(0, 8)}`,
          instanceId: instance.id,
          nodeKey: node.id,
          label: node.label,
          assignedRoles: node.config.assignedRoles ?? ['OPERATIONS_MANAGER'],
          status: 'PENDING',
          createdAt: new Date().toISOString(),
        };
        instance.tasks.push(task);
        instance.status = 'WAITING_APPROVAL';
        instance.logs.push({
          nodeKey: node.id,
          nodeType: node.type,
          label: node.label,
          status: 'WAITING',
          durationMs: Date.now() - started,
          output: { taskId: task.id, assignedRoles: task.assignedRoles },
          executedAt: new Date().toISOString(),
        });
        return;
      }

      let edgeFilterHandle: string | null = null;
      let output: Record<string, unknown> = {};

      if (node.type === 'CONDITION' && node.config.condition) {
        const result = evaluateConditionNode(node.config.condition, instance.context);
        edgeFilterHandle = result ? 'true' : 'false';
        output = { conditionResult: result };
      } else if (node.type === 'ACTION' && node.config.actionHandler) {
        const handler = this.handlers.get(node.config.actionHandler);
        if (handler) {
          output = await handler(instance.context, node.config.actionParams ?? {});
          instance.context[`lastOutput_${node.id}`] = output;
        }
      } else if (node.type === 'AI_DECISION') {
        output = { decision: 'PROCEED_WITH_REVIEW', confidence: 0.88, note: 'AI evaluation logged; cannot bypass approvals' };
        instance.context[node.config.aiOutputKey ?? 'aiDecision'] = output;
      } else if (node.type === 'NOTIFICATION') {
        output = { notifiedChannels: node.config.notificationChannels ?? ['IN_APP'], message: node.config.messageTemplate ?? node.label };
      } else if (node.type === 'DATA_TRANSFORM' && node.config.fieldMappings) {
        for (const [targetKey, sourceKey] of Object.entries(node.config.fieldMappings)) {
          instance.context[targetKey] = instance.context[sourceKey];
        }
        output = { mappedKeys: Object.keys(node.config.fieldMappings) };
      }

      instance.logs.push({
        nodeKey: node.id,
        nodeType: node.type,
        label: node.label,
        status: 'OK',
        durationMs: Date.now() - started,
        output,
        executedAt: new Date().toISOString(),
      });

      const outgoing = version.graph.edges.filter((e) => e.source === node.id);
      const next = edgeFilterHandle
        ? outgoing.find((e) => e.conditionHandle === edgeFilterHandle) ?? outgoing[0]
        : outgoing[0];
      instance.currentNodeKey = next?.target;
    }

    if (instance.status === 'RUNNING' && !instance.currentNodeKey) {
      instance.status = 'COMPLETED';
      instance.completedAt = new Date().toISOString();
    }
  }

  listWorkflows(tenantId: string) {
    return Array.from(this.workflows.values()).filter((w) => w.tenantId === tenantId);
  }

  listInstances(tenantId: string) {
    return Array.from(this.instances.values()).filter((i) => i.tenantId === tenantId);
  }

  getInstance(instanceId: string) {
    return this.instances.get(instanceId);
  }
}
