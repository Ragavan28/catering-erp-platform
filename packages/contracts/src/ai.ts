import { z } from 'zod';
import { workflowGraphSchema } from './workflow.js';

export const aiProviderTypeSchema = z.enum(['MOCK', 'OPENAI', 'GEMINI', 'ANTHROPIC']);
export type AIProviderType = z.infer<typeof aiProviderTypeSchema>;

export const aiProposalTypeSchema = z.enum([
  'WORKFLOW_DRAFT',
  'PURCHASE_REQUEST_DRAFT',
  'INVOICE_EXTRACTION',
  'CUSTOM_FIELD_PROPOSAL',
  'BUSINESS_RULE_PROPOSAL',
  'APPROVAL_STEP_PROPOSAL',
  'NOTIFICATION_RULE_PROPOSAL',
  'REPORT_CONFIG_PROPOSAL',
  'IMAGE_SUGGESTION',
]);

export type AIProposalType = z.infer<typeof aiProposalTypeSchema>;

export const aiQueryRequestSchema = z.object({
  prompt: z.string().min(3).max(2000),
  contextCompanyId: z.string().optional(),
  mode: z
    .enum([
      'BUSINESS_ASSISTANT',
      'MEAL_FORECAST',
      'PURCHASE_ASSISTANT',
      'DOCUMENT_EXTRACTION',
      'WORKFLOW_GENERATOR',
      'CONFIG_ASSISTANT',
      'IMAGE_ASSISTANT',
    ])
    .default('BUSINESS_ASSISTANT'),
});

export const aiForecastResultSchema = z.object({
  companyId: z.string().optional(),
  horizonDays: z.number().int().positive(),
  predictions: z.array(
    z.object({
      date: z.string(),
      mealType: z.enum(['BREAKFAST', 'LUNCH', 'DINNER', 'SNACKS']),
      predictedCount: z.number().int().nonnegative(),
      lowerBound: z.number().int().nonnegative(),
      upperBound: z.number().int().nonnegative(),
      confidencePercent: z.number().min(0).max(100),
      wastageRisk: z.enum(['LOW', 'MEDIUM', 'HIGH']),
    }),
  ),
  ingredientHighlights: z.array(
    z.object({
      itemName: z.string(),
      estimatedQty: z.number(),
      unit: z.string(),
      stockStatus: z.enum(['OK', 'LOW', 'SHORTAGE']),
    }),
  ),
  methodology: z.string(),
});

export const aiInvoiceExtractionSchema = z.object({
  supplierName: z.string(),
  invoiceNumber: z.string(),
  invoiceDate: z.string(),
  currency: z.string().default('INR'),
  items: z.array(
    z.object({
      itemName: z.string(),
      quantity: z.number().positive(),
      unit: z.string().default('kg'),
      unitPrice: z.number().nonnegative(),
      taxPercent: z.number().nonnegative().default(5),
      lineTotal: z.number().nonnegative(),
    }),
  ),
  subtotal: z.number().nonnegative(),
  taxAmount: z.number().nonnegative(),
  totalAmount: z.number().nonnegative(),
  confidenceScore: z.number().min(0).max(100),
  warnings: z.array(z.string()).default([]),
  requiresHumanReview: z.literal(true).default(true),
});

export const aiWorkflowProposalSchema = z.object({
  summary: z.string(),
  explanation: z.string(),
  draftWorkflow: workflowGraphSchema,
  requiresApprovalToPublish: z.literal(true).default(true),
});

export interface AIToolInvocation {
  toolName: string;
  input: Record<string, unknown>;
  output?: unknown;
  authorized: boolean;
  permissionChecked: string;
}

export interface AIExecutionResponse {
  executionId: string;
  provider: AIProviderType;
  model: string;
  mode: string;
  answer: string;
  structuredData?: unknown;
  proposalId?: string;
  proposalType?: AIProposalType;
  toolCalls: AIToolInvocation[];
  requiresHumanReview: boolean;
  confidencePercent?: number;
  createdAt: string;
}
