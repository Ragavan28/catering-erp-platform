import { describe, it, expect } from 'vitest';
import { evaluateConditionNode, RulesEngineService } from '../src/core/rules-engine/rules-engine.service.js';
import { AuditService } from '../src/core/audit/audit.service.js';

describe('RulesEngineService (Controlled AST — Zero Arbitrary Code)', () => {
  it('evaluates nested AND / OR and valueRef comparisons accurately', () => {
    const result = evaluateConditionNode(
      {
        type: 'GROUP',
        logic: 'AND',
        conditions: [
          { type: 'CONDITION', field: 'actualCount', operator: 'GT', valueRef: 'contractCount' },
          {
            type: 'GROUP',
            logic: 'OR',
            conditions: [
              { type: 'CONDITION', field: 'mealType', operator: 'EQ', value: 'LUNCH' },
              { type: 'CONDITION', field: 'invoiceAmount', operator: 'GTE', value: 250000 },
            ],
          },
        ],
      },
      { actualCount: 1185, contractCount: 1050, mealType: 'LUNCH', invoiceAmount: 100000 },
    );
    expect(result).toBe(true);
  });

  it('matches company-specific published rules sorted by priority', () => {
    const engine = new RulesEngineService(new AuditService());
    engine.registerRule(
      {
        code: 'INV_OWNER_APPROVAL',
        name: 'High value invoice requires owner approval',
        moduleId: 'invoice-management',
        triggerEvent: 'InvoiceGenerated.v1',
        roles: [],
        priority: 10,
        version: 1,
        status: 'PUBLISHED',
        condition: { type: 'CONDITION', field: 'totalAmount', operator: 'GT', value: 250000 },
        actions: [{ type: 'REQUIRE_APPROVAL', params: { approverRole: 'OWNER' } }],
      },
      'tenant-acme',
    );

    const hits = engine.evaluate({
      tenantId: 'tenant-acme',
      triggerEvent: 'InvoiceGenerated.v1',
      context: { totalAmount: 480000 },
    });
    expect(hits).toHaveLength(1);
    expect(hits[0].matched).toBe(true);
    expect(hits[0].actionsToExecute[0].type).toBe('REQUIRE_APPROVAL');
  });
});
