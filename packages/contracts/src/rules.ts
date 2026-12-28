import { z } from 'zod';

/**
 * Controlled AST-based business rule format.
 * Intentionally forbids arbitrary JavaScript, Function(), or SQL execution.
 */
export const ruleOperatorSchema = z.enum([
  'EQ',
  'NEQ',
  'GT',
  'GTE',
  'LT',
  'LTE',
  'IN',
  'NOT_IN',
  'CONTAINS',
  'EXISTS',
  'DATE_BEFORE',
  'DATE_AFTER',
  'DATE_DIFF_DAYS_LTE',
  'DATE_DIFF_DAYS_GTE',
]);

export type RuleOperator = z.infer<typeof ruleOperatorSchema>;

export const ruleLeafConditionSchema = z.object({
  type: z.literal('CONDITION'),
  field: z.string().regex(/^[a-zA-Z0-9_.-]+$/),
  operator: ruleOperatorSchema,
  value: z.union([z.string(), z.number(), z.boolean(), z.array(z.union([z.string(), z.number()])), z.null()]).optional(),
  valueRef: z.string().regex(/^[a-zA-Z0-9_.-]+$/).optional(),
});

export type RuleLeafCondition = z.infer<typeof ruleLeafConditionSchema>;

export type RuleConditionGroup = {
  type: 'GROUP';
  logic: 'AND' | 'OR';
  conditions: Array<RuleLeafCondition | RuleConditionGroup>;
};

export const ruleConditionSchema: z.ZodType<RuleLeafCondition | RuleConditionGroup> = z.lazy(() =>
  z.union([
    ruleLeafConditionSchema,
    z.object({
      type: z.literal('GROUP'),
      logic: z.enum(['AND', 'OR']),
      conditions: z.array(ruleConditionSchema).min(1),
    }),
  ]),
);

export const ruleActionTypeSchema = z.enum([
  'REQUIRE_APPROVAL',
  'CREATE_PURCHASE_REQUEST_DRAFT',
  'CREATE_DRAFT_PURCHASE_INVOICE',
  'SEND_NOTIFICATION',
  'TRIGGER_WORKFLOW',
  'SET_FIELD_VALUE',
  'FLAG_FOR_REVIEW',
  'APPLY_PRICING_ADJUSTMENT',
]);

export const ruleActionSchema = z.object({
  type: ruleActionTypeSchema,
  params: z.record(z.unknown()).default({}),
});

export const businessRuleSchema = z.object({
  id: z.string().optional(),
  code: z.string().regex(/^[A-Z0-9_]+$/),
  name: z.string().min(2),
  description: z.string().optional(),
  moduleId: z.string(),
  triggerEvent: z.string(),
  companyId: z.string().nullable().optional(),
  locationId: z.string().nullable().optional(),
  roles: z.array(z.string()).default([]),
  priority: z.number().int().min(1).max(1000).default(100),
  effectiveFrom: z.string().optional(),
  effectiveTo: z.string().nullable().optional(),
  version: z.number().int().positive().default(1),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).default('DRAFT'),
  condition: ruleConditionSchema,
  actions: z.array(ruleActionSchema).min(1),
});

export type BusinessRuleDTO = z.infer<typeof businessRuleSchema>;
export type RuleActionDTO = z.infer<typeof ruleActionSchema>;
