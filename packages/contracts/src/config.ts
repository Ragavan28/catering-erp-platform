import { z } from 'zod';

export const configTypeSchema = z.enum([
  'COMPANY_CONFIGURATION',
  'LOCATION_CONFIGURATION',
  'MODULE_CONFIGURATION',
  'WORKFLOW_CONFIGURATION',
  'BUSINESS_RULES',
  'PRICING_RULES',
  'APPROVAL_RULES',
  'NOTIFICATION_RULES',
  'FORM_CONFIGURATION',
  'CUSTOM_FIELDS',
  'REPORT_CONFIGURATION',
  'USER_ROLE_CONFIGURATION',
  'FEATURE_FLAGS',
  'UI_LAYOUT_CONFIGURATION',
  'IMAGE_PROVIDER_CONFIGURATION',
]);

export type ConfigurationType = z.infer<typeof configTypeSchema>;

export const configStatusSchema = z.enum(['DRAFT', 'VALIDATED', 'PUBLISHED', 'SUPERSEDED', 'ROLLED_BACK']);

export const createConfigDraftSchema = z.object({
  configKey: z.string().regex(/^[a-zA-Z0-9_.:-]+$/),
  configType: configTypeSchema,
  moduleId: z.string().default('system-configuration'),
  scopeType: z.enum(['TENANT', 'COMPANY', 'LOCATION', 'ROLE']).default('TENANT'),
  scopeId: z.string().nullable().optional(),
  payload: z.record(z.unknown()),
  changeSummary: z.string().min(3).max(500),
});

export const publishConfigSchema = z.object({
  versionId: z.string(),
  notes: z.string().max(500).optional(),
});

export const rollbackConfigSchema = z.object({
  targetVersionNumber: z.number().int().positive(),
  reason: z.string().min(3).max(500),
});

export const configurationSnapshotSchema = z.object({
  configKey: z.string(),
  configType: configTypeSchema,
  version: z.number().int().positive(),
  payload: z.record(z.unknown()),
  publishedAt: z.string(),
  publishedBy: z.string(),
});

export type ConfigurationSnapshot = z.infer<typeof configurationSnapshotSchema>;
