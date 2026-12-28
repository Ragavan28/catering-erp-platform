import type { Request, Response, NextFunction } from 'express';
import {
  moduleManifestSchema,
  type ModuleManifest,
  type ModuleStatus,
  type RequestActor,
} from '@catering-erp/contracts';
import { AppError } from '../errors/app-error.js';
import type { AuditService } from '../audit/audit.service.js';

export interface RegisteredModuleState {
  manifest: ModuleManifest;
  status: ModuleStatus;
  config: Record<string, unknown>;
  health: {
    status: 'HEALTHY' | 'DEGRADED' | 'DOWN' | 'DISABLED';
    checkedAt: string;
    message?: string;
  };
  updatedAt: string;
}

/**
 * Dynamic Module Registry with DAG dependency validation & cycle detection.
 * Disabling a module preserves all data and blocks disabling when active dependents exist.
 */
export class ModuleRegistryService {
  private readonly modules = new Map<string, RegisteredModuleState>();

  constructor(private readonly audit: AuditService) {}

  register(rawManifest: ModuleManifest): RegisteredModuleState {
    const manifest = moduleManifestSchema.parse(rawManifest);

    // Ensure dependencies do not introduce circular references
    const candidateGraph = new Map<string, string[]>();
    for (const [id, mod] of this.modules.entries()) {
      candidateGraph.set(id, mod.manifest.dependencies);
    }
    candidateGraph.set(manifest.moduleId, manifest.dependencies);
    this.assertAcyclic(candidateGraph);

    const state: RegisteredModuleState = {
      manifest,
      status: manifest.status,
      config: { ...manifest.defaultConfig },
      health: {
        status: manifest.status === 'ACTIVE' ? 'HEALTHY' : 'DISABLED',
        checkedAt: new Date().toISOString(),
        message: manifest.status === 'ACTIVE' ? 'Module registered and operational' : 'Module disabled',
      },
      updatedAt: new Date().toISOString(),
    };
    this.modules.set(manifest.moduleId, state);
    return state;
  }

  validateAllDependencies(): { valid: boolean; missing: Array<{ moduleId: string; missingDep: string }>; cycles: string[][] } {
    const missing: Array<{ moduleId: string; missingDep: string }> = [];
    const graph = new Map<string, string[]>();
    for (const [id, mod] of this.modules.entries()) {
      graph.set(id, mod.manifest.dependencies);
      for (const dep of mod.manifest.dependencies) {
        if (!this.modules.has(dep)) {
          missing.push({ moduleId: id, missingDep: dep });
        }
      }
    }
    const cycles = this.detectCycles(graph);
    return { valid: missing.length === 0 && cycles.length === 0, missing, cycles };
  }

  getActiveDependents(moduleId: string): string[] {
    const dependents: string[] = [];
    for (const [id, state] of this.modules.entries()) {
      if (state.status === 'ACTIVE' && state.manifest.dependencies.includes(moduleId)) {
        dependents.push(id);
      }
    }
    return dependents;
  }

  setEnabled(moduleId: string, enabled: boolean, actor?: RequestActor, reason?: string): RegisteredModuleState {
    const state = this.modules.get(moduleId);
    if (!state) throw AppError.notFound('Module', moduleId);

    if (!enabled) {
      if (state.manifest.isCore) {
        throw AppError.conflict(`Core module "${moduleId}" cannot be disabled`);
      }
      const activeDependents = this.getActiveDependents(moduleId);
      if (activeDependents.length > 0) {
        throw AppError.dependencyViolation(
          `Cannot disable "${moduleId}" because active modules depend on it: ${activeDependents.join(', ')}. Existing records remain safe.`,
          activeDependents,
        );
      }
    } else {
      const inactiveDeps = state.manifest.dependencies.filter((dep) => this.modules.get(dep)?.status !== 'ACTIVE');
      if (inactiveDeps.length > 0) {
        throw AppError.dependencyViolation(
          `Cannot enable "${moduleId}" because required dependencies are inactive: ${inactiveDeps.join(', ')}`,
          inactiveDeps,
        );
      }
    }

    const beforeStatus = state.status;
    state.status = enabled ? 'ACTIVE' : 'DISABLED';
    state.health = {
      status: enabled ? 'HEALTHY' : 'DISABLED',
      checkedAt: new Date().toISOString(),
      message: enabled ? 'Module enabled' : 'Module disabled (data preserved read-only)',
    };
    state.updatedAt = new Date().toISOString();

    this.audit.record({
      actor,
      moduleId: 'system-configuration',
      entityType: 'Module',
      entityId: moduleId,
      action: enabled ? 'ENABLE' : 'DISABLE',
      beforeState: { status: beforeStatus },
      afterState: { status: state.status },
      metadata: { reason, dataPreserved: true },
    });

    return state;
  }

  updateConfig(moduleId: string, config: Record<string, unknown>, actor?: RequestActor): RegisteredModuleState {
    const state = this.modules.get(moduleId);
    if (!state) throw AppError.notFound('Module', moduleId);
    const before = { ...state.config };
    state.config = { ...state.config, ...config };
    state.updatedAt = new Date().toISOString();
    this.audit.record({
      actor,
      moduleId: 'system-configuration',
      entityType: 'ModuleConfig',
      entityId: moduleId,
      action: 'UPDATE',
      beforeState: before,
      afterState: state.config,
    });
    return state;
  }

  get(moduleId: string): RegisteredModuleState | undefined {
    return this.modules.get(moduleId);
  }

  isActive(moduleId: string): boolean {
    return this.modules.get(moduleId)?.status === 'ACTIVE';
  }

  list(): RegisteredModuleState[] {
    return Array.from(this.modules.values());
  }

  guardMiddleware(moduleId: string) {
    return (_req: Request, _res: Response, next: NextFunction) => {
      if (!this.isActive(moduleId)) {
        return next(AppError.moduleDisabled(moduleId));
      }
      return next();
    };
  }

  private assertAcyclic(graph: Map<string, string[]>) {
    const cycles = this.detectCycles(graph);
    if (cycles.length > 0) {
      throw AppError.conflict(`Circular module dependency detected: ${cycles[0].join(' -> ')}`, { cycles });
    }
  }

  private detectCycles(graph: Map<string, string[]>): string[][] {
    const WHITE = 0;
    const GRAY = 1;
    const BLACK = 2;
    const colors = new Map<string, number>();
    const stack: string[] = [];
    const cycles: string[][] = [];

    const visit = (node: string) => {
      colors.set(node, GRAY);
      stack.push(node);
      for (const dep of graph.get(node) ?? []) {
        const color = colors.get(dep) ?? WHITE;
        if (color === GRAY) {
          const idx = stack.indexOf(dep);
          cycles.push([...stack.slice(idx), dep]);
        } else if (color === WHITE) {
          visit(dep);
        }
      }
      stack.pop();
      colors.set(node, BLACK);
    };

    for (const node of graph.keys()) {
      if ((colors.get(node) ?? WHITE) === WHITE) visit(node);
    }
    return cycles;
  }
}
