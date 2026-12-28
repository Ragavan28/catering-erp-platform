import crypto from 'node:crypto';
import {
  businessRuleSchema,
  type BusinessRuleDTO,
  type RuleActionDTO,
  type RuleConditionGroup,
  type RuleLeafCondition,
  type RequestActor,
} from '@catering-erp/contracts';
import type { AuditService } from '../audit/audit.service.js';
import { AppError } from '../errors/app-error.js';

export interface RuleEvaluationResult {
  ruleId: string;
  ruleCode: string;
  ruleName: string;
  version: number;
  matched: boolean;
  actionsToExecute: RuleActionDTO[];
}

function getFieldValue(context: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, key) => {
    if (acc && typeof acc === 'object' && key in acc) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, context);
}

/**
 * Safe AST evaluator for configurable business rules.
 * Supports AND/OR, numeric, comparison, list, existence, and date operators.
 * ZERO arbitrary JavaScript or SQL evaluation.
 */
export function evaluateConditionNode(
  node: RuleLeafCondition | RuleConditionGroup,
  context: Record<string, unknown>,
): boolean {
  if (node.type === 'GROUP') {
    if (node.logic === 'AND') return node.conditions.every((c) => evaluateConditionNode(c, context));
    return node.conditions.some((c) => evaluateConditionNode(c, context));
  }

  const left = getFieldValue(context, node.field);
  const right = node.valueRef ? getFieldValue(context, node.valueRef) : node.value;

  switch (node.operator) {
    case 'EQ':
      return left === right;
    case 'NEQ':
      return left !== right;
    case 'GT':
      return Number(left) > Number(right);
    case 'GTE':
      return Number(left) >= Number(right);
    case 'LT':
      return Number(left) < Number(right);
    case 'LTE':
      return Number(left) <= Number(right);
    case 'IN':
      return Array.isArray(right) && right.includes(left as never);
    case 'NOT_IN':
      return Array.isArray(right) && !right.includes(left as never);
    case 'CONTAINS':
      return typeof left === 'string' && typeof right === 'string'
        ? left.toLowerCase().includes(right.toLowerCase())
        : Array.isArray(left) && left.includes(right);
    case 'EXISTS':
      return left !== undefined && left !== null && left !== '';
    case 'DATE_BEFORE': {
      const ld = new Date(String(left)).getTime();
      const rd = new Date(String(right)).getTime();
      return !Number.isNaN(ld) && !Number.isNaN(rd) && ld < rd;
    }
    case 'DATE_AFTER': {
      const ld = new Date(String(left)).getTime();
      const rd = new Date(String(right)).getTime();
      return !Number.isNaN(ld) && !Number.isNaN(rd) && ld > rd;
    }
    case 'DATE_DIFF_DAYS_LTE': {
      const ld = new Date(String(left)).getTime();
      const now = Date.now();
      const days = (ld - now) / (1000 * 60 * 60 * 24);
      return !Number.isNaN(days) && days <= Number(right);
    }
    case 'DATE_DIFF_DAYS_GTE': {
      const ld = new Date(String(left)).getTime();
      const now = Date.now();
      const days = (ld - now) / (1000 * 60 * 60 * 24);
      return !Number.isNaN(days) && days >= Number(right);
    }
    default:
      return false;
  }
}

export class RulesEngineService {
  private readonly rules: Array<BusinessRuleDTO & { id: string; tenantId: string }> = [];

  constructor(private readonly audit: AuditService) {}

  registerRule(rawRule: BusinessRuleDTO, tenantId: string, actor?: RequestActor) {
    const parsed = businessRuleSchema.parse(rawRule);
    const id = parsed.id ?? `rule_${crypto.randomUUID().slice(0, 10)}`;
    const record = { ...parsed, id, tenantId };
    this.rules.push(record);
    this.audit.record({
      actor,
      tenantId,
      moduleId: 'system-configuration',
      entityType: 'BusinessRule',
      entityId: id,
      action: parsed.status === 'PUBLISHED' ? 'PUBLISH' : 'CREATE',
      afterState: record,
    });
    return record;
  }

  publishRule(ruleId: string, actor?: RequestActor) {
    const rule = this.rules.find((r) => r.id === ruleId);
    if (!rule) throw AppError.notFound('BusinessRule', ruleId);
    rule.status = 'PUBLISHED';
    this.audit.record({
      actor,
      tenantId: rule.tenantId,
      moduleId: 'system-configuration',
      entityType: 'BusinessRule',
      entityId: ruleId,
      action: 'PUBLISH',
      afterState: rule,
    });
    return rule;
  }

  evaluate(params: {
    tenantId: string;
    triggerEvent: string;
    context: Record<string, unknown>;
    companyId?: string;
    locationId?: string;
    role?: string;
    atDate?: Date;
  }): RuleEvaluationResult[] {
    const now = (params.atDate ?? new Date()).getTime();
    const candidates = this.rules
      .filter((r) => {
        if (r.tenantId !== params.tenantId) return false;
        if (r.status !== 'PUBLISHED') return false;
        if (r.triggerEvent !== params.triggerEvent) return false;
        if (r.companyId && r.companyId !== params.companyId) return false;
        if (r.locationId && r.locationId !== params.locationId) return false;
        if (r.roles.length > 0 && params.role && !r.roles.includes(params.role)) return false;
        if (r.effectiveFrom && new Date(r.effectiveFrom).getTime() > now) return false;
        if (r.effectiveTo && new Date(r.effectiveTo).getTime() < now) return false;
        return true;
      })
      .sort((a, b) => a.priority - b.priority);

    return candidates.map((rule) => {
      const matched = evaluateConditionNode(rule.condition, params.context);
      return {
        ruleId: rule.id,
        ruleCode: rule.code,
        ruleName: rule.name,
        version: rule.version,
        matched,
        actionsToExecute: matched ? rule.actions : [],
      };
    });
  }

  list(tenantId: string) {
    return this.rules.filter((r) => r.tenantId === tenantId);
  }
}
