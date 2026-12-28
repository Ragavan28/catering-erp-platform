import { z } from 'zod';
import { ruleConditionSchema } from './rules.js';

export const workflowNodeTypeSchema = z.enum([
  'START',
  'END',
  'ACTION',
  'APPROVAL',
  'CONDITION',
  'BRANCH',
  'AI_DECISION',
  'NOTIFICATION',
  'DELAY',
  'SCHEDULED',
  'API_INTEGRATION',
  'HUMAN_TASK',
  'DATA_TRANSFORM',
]);

export type WorkflowNodeType = z.infer<typeof workflowNodeTypeSchema>;

export const workflowStatusSchema = z.enum([
  'DRAFT',
  'VALIDATED',
  'TESTED',
  'PENDING_APPROVAL',
  'PUBLISHED',
  'SUPERSEDED',
  'ARCHIVED',
]);

export type WorkflowVersionStatus = z.infer<typeof workflowStatusSchema>;

export const retryPolicySchema = z.object({
  maxAttempts: z.number().int().min(1).max(10).default(3),
  backoffMs: z.number().int().min(100).max(300000).default(2000),
  strategy: z.enum(['FIXED', 'EXPONENTIAL']).default('EXPONENTIAL'),
});

export const safeActionHandlerSchema = z.enum([
  'CHECK_INVENTORY_STOCK',
  'CALCULATE_RECIPE_DEMAND',
  'CREATE_PURCHASE_REQUEST_DRAFT',
  'CREATE_DRAFT_PURCHASE_INVOICE',
  'CREATE_PRODUCTION_PLAN',
  'GENERATE_INVOICE_DRAFT',
  'SEND_NOTIFICATION',
  'RECORD_AUDIT_NOTE',
  'FLAG_CONTRACT_REVIEW',
  'ESCALATE_WASTAGE_ALERT',
  'UPDATE_RECORD_STATUS',
  'EVALUATE_AI_RISK',
  'TRANSFORM_FIELDS',
  'CALL_APPROVED_WEBHOOK',
]);

export type SafeActionHandler = z.infer<typeof safeActionHandlerSchema>;

export const workflowNodeSchema = z.object({
  id: z.string().min(1),
  type: workflowNodeTypeSchema,
  label: z.string().min(1),
  description: z.string().optional(),
  position: z.object({ x: z.number(), y: z.number() }),
  config: z
    .object({
      actionHandler: safeActionHandlerSchema.optional(),
      actionParams: z.record(z.unknown()).optional(),
      assignedRoles: z.array(z.string()).optional(),
      approvalThreshold: z.number().optional(),
      condition: ruleConditionSchema.optional(),
      branchMode: z.enum(['PARALLEL', 'EXCLUSIVE']).optional(),
      notificationChannels: z.array(z.enum(['IN_APP', 'EMAIL', 'SMS', 'WHATSAPP'])).optional(),
      messageTemplate: z.string().optional(),
      delaySeconds: z.number().int().nonnegative().optional(),
      cronExpression: z.string().optional(),
      webhookAlias: z.string().optional(),
      aiPromptTemplate: z.string().optional(),
      aiOutputKey: z.string().optional(),
      fieldMappings: z.record(z.string()).optional(),
      timeoutMs: z.number().int().positive().default(60000),
      retryPolicy: retryPolicySchema.optional(),
      onError: z.enum(['FAIL', 'CONTINUE', 'FALLBACK']).default('FAIL'),
      fallbackNodeId: z.string().optional(),
    })
    .default({}),
});

export type WorkflowNodeDTO = z.infer<typeof workflowNodeSchema>;

export const workflowEdgeSchema = z.object({
  id: z.string().min(1),
  source: z.string().min(1),
  target: z.string().min(1),
  label: z.string().optional(),
  conditionHandle: z.enum(['default', 'true', 'false', 'approved', 'rejected', 'branch_a', 'branch_b']).default('default'),
  condition: ruleConditionSchema.optional(),
});

export type WorkflowEdgeDTO = z.infer<typeof workflowEdgeSchema>;

export const workflowGraphSchema = z.object({
  workflowId: z.string().optional(),
  code: z.string().regex(/^[A-Z0-9_]+$/),
  name: z.string().min(2),
  description: z.string().optional(),
  moduleId: z.string(),
  triggerType: z.enum(['DOMAIN_EVENT', 'SCHEDULE', 'MANUAL', 'API']),
  triggerEvent: z.string().optional(),
  scheduleCron: z.string().optional(),
  version: z.number().int().positive().default(1),
  status: workflowStatusSchema.default('DRAFT'),
  inputSchema: z.record(z.unknown()).default({}),
  outputSchema: z.record(z.unknown()).default({}),
  permissions: z.array(z.string()).default(['workflow-management:execute']),
  timeoutMs: z.number().int().positive().default(86400000),
  retryPolicy: retryPolicySchema.default({ maxAttempts: 3, backoffMs: 2000, strategy: 'EXPONENTIAL' }),
  nodes: z.array(workflowNodeSchema),
  edges: z.array(workflowEdgeSchema),
});

export type WorkflowGraphDTO = z.infer<typeof workflowGraphSchema>;

export const workflowValidationResultSchema = z.object({
  valid: z.boolean(),
  errors: z.array(
    z.object({
      code: z.string(),
      message: z.string(),
      nodeId: z.string().optional(),
      edgeId: z.string().optional(),
    }),
  ),
  warnings: z.array(
    z.object({
      code: z.string(),
      message: z.string(),
      nodeId: z.string().optional(),
    }),
  ),
});

export type WorkflowValidationResult = z.infer<typeof workflowValidationResultSchema>;
