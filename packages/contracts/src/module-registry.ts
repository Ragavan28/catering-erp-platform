import { z } from 'zod';

export const moduleStatusSchema = z.enum(['ACTIVE', 'DISABLED', 'DEGRADED', 'MAINTENANCE']);
export type ModuleStatus = z.infer<typeof moduleStatusSchema>;

export const moduleHealthSchema = z.object({
  status: z.enum(['HEALTHY', 'DEGRADED', 'DOWN', 'DISABLED']),
  checkedAt: z.string(),
  message: z.string().optional(),
  metrics: z.record(z.union([z.string(), z.number(), z.boolean()])).optional(),
});

export const moduleNavigationItemSchema = z.object({
  label: z.string(),
  path: z.string(),
  icon: z.string(),
  group: z.enum(['CORE', 'OPERATIONS', 'FINANCE', 'INTELLIGENCE', 'PLATFORM']),
  order: z.number().int(),
  requiredPermission: z.string(),
});

export const moduleApiContractSchema = z.object({
  method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']),
  path: z.string(),
  summary: z.string(),
  version: z.string().default('v1'),
  permission: z.string(),
  requestSchemaRef: z.string().optional(),
  responseSchemaRef: z.string().optional(),
});

export const moduleManifestSchema = z.object({
  moduleId: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(2),
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
  description: z.string(),
  tier: z.enum(['FOUNDATION', 'PLATFORM', 'CULINARY', 'OPERATIONS', 'FINANCE', 'INTELLIGENCE']),
  dependencies: z.array(z.string()).default([]),
  permissions: z.array(z.string()).default([]),
  emittedEvents: z.array(z.string()).default([]),
  consumedEvents: z.array(z.string()).default([]),
  navigation: z.array(moduleNavigationItemSchema).default([]),
  apiContracts: z.array(moduleApiContractSchema).default([]),
  defaultConfig: z.record(z.unknown()).default({}),
  status: moduleStatusSchema.default('ACTIVE'),
  isCore: z.boolean().default(false),
});

export type ModuleManifest = z.infer<typeof moduleManifestSchema>;
export type ModuleApiContract = z.infer<typeof moduleApiContractSchema>;
export type ModuleNavigationItem = z.infer<typeof moduleNavigationItemSchema>;

export const toggleModuleRequestSchema = z.object({
  enabled: z.boolean(),
  force: z.boolean().default(false),
  reason: z.string().min(3).max(500).optional(),
});

export const updateModuleConfigRequestSchema = z.object({
  config: z.record(z.unknown()),
  changeSummary: z.string().min(3).max(500).default('Updated module configuration'),
});
