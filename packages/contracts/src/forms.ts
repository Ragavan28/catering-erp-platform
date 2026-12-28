import { z } from 'zod';
import { ruleConditionSchema } from './rules.js';

export const dynamicFieldTypeSchema = z.enum([
  'TEXT',
  'NUMBER',
  'DECIMAL',
  'CURRENCY',
  'DATE',
  'DATETIME',
  'DROPDOWN',
  'MULTI_SELECT',
  'CHECKBOX',
  'RADIO',
  'FILE_UPLOAD',
  'BOOLEAN',
  'FORMULA',
  'REFERENCE',
]);

export type DynamicFieldType = z.infer<typeof dynamicFieldTypeSchema>;

export const fieldValidationSchema = z.object({
  required: z.boolean().default(false),
  min: z.number().optional(),
  max: z.number().optional(),
  minLength: z.number().int().nonnegative().optional(),
  maxLength: z.number().int().positive().optional(),
  pattern: z.string().optional(),
  customMessage: z.string().optional(),
});

export const formOptionSchema = z.object({
  label: z.string(),
  value: z.string(),
  color: z.string().optional(),
});

export const dynamicFieldDefinitionSchema = z.object({
  id: z.string(),
  key: z.string().regex(/^[a-z][a-zA-Z0-9_]*$/),
  label: z.string().min(1),
  type: dynamicFieldTypeSchema,
  sectionId: z.string().default('default'),
  order: z.number().int().nonnegative().default(0),
  placeholder: z.string().optional(),
  helpText: z.string().optional(),
  defaultValue: z.unknown().optional(),
  options: z.array(formOptionSchema).optional(),
  validation: fieldValidationSchema.default({ required: false }),
  visibilityCondition: ruleConditionSchema.optional(),
  editableRoles: z.array(z.string()).default(['OWNER', 'ADMIN', 'OPERATIONS_MANAGER']),
  visibleRoles: z.array(z.string()).default([]),
  reportable: z.boolean().default(true),
  formula: z
    .object({
      operation: z.enum(['ADD', 'SUBTRACT', 'MULTIPLY', 'DIVIDE', 'PERCENT']),
      operands: z.array(z.string()).min(2),
    })
    .optional(),
  reference: z
    .object({
      entity: z.enum(['COMPANY', 'LOCATION', 'CONTRACT', 'FOOD_ITEM', 'SUPPLIER', 'INVENTORY_ITEM', 'EMPLOYEE']),
      displayField: z.string().default('name'),
      valueField: z.string().default('id'),
    })
    .optional(),
  width: z.enum(['FULL', 'HALF', 'THIRD']).default('HALF'),
});

export type DynamicFieldDefinition = z.infer<typeof dynamicFieldDefinitionSchema>;

export const formSectionSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().optional(),
  order: z.number().int().nonnegative().default(0),
  columns: z.number().int().min(1).max(3).default(2),
});

export const formDefinitionSchema = z.object({
  id: z.string().optional(),
  code: z.string().regex(/^[a-z0-9_-]+$/),
  name: z.string().min(2),
  entityType: z.string(),
  moduleId: z.string(),
  version: z.number().int().positive().default(1),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).default('DRAFT'),
  sections: z.array(formSectionSchema).min(1),
  fields: z.array(dynamicFieldDefinitionSchema),
});

export type FormDefinitionDTO = z.infer<typeof formDefinitionSchema>;
