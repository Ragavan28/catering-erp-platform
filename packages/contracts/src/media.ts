import { z } from 'zod';

export const imageStorageProviderSchema = z.enum(['LOCAL', 'S3', 'CLOUDFLARE_R2', 'SUPABASE_STORAGE', 'MINIO']);
export type ImageStorageProvider = z.infer<typeof imageStorageProviderSchema>;

export const imageSourceTypeSchema = z.enum(['UPLOADED', 'STOCK', 'AI_GENERATED', 'EXTERNAL']);
export type ImageSourceType = z.infer<typeof imageSourceTypeSchema>;

export const imageCategorySchema = z.enum([
  'FOOD_ITEM',
  'MENU_BANNER',
  'INGREDIENT',
  'COMPANY_LOGO',
  'COMPANY_COVER',
  'SUPPLIER_LOGO',
  'LOCATION',
  'KITCHEN',
  'STAFF_PROFILE',
  'INVOICE_DOCUMENT',
]);
export type ImageCategory = z.infer<typeof imageCategorySchema>;

export const mediaAssetMetadataSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  category: imageCategorySchema,
  sourceType: imageSourceTypeSchema,
  provider: imageStorageProviderSchema,
  bucket: z.string(),
  objectKey: z.string(),
  thumbnailKey: z.string().nullable().optional(),
  publicUrl: z.string(),
  thumbnailUrl: z.string().nullable().optional(),
  fileName: z.string(),
  mimeType: z.string(),
  sizeBytes: z.number().int().nonnegative(),
  width: z.number().int().positive().nullable().optional(),
  height: z.number().int().positive().nullable().optional(),
  altText: z.string(),
  version: z.number().int().positive().default(1),
  reviewStatus: z.enum(['APPROVED', 'PENDING_REVIEW', 'REJECTED']).default('APPROVED'),
  tags: z.array(z.string()).default([]),
  createdAt: z.string(),
});

export type MediaAssetMetadata = z.infer<typeof mediaAssetMetadataSchema>;

export const uploadImageRequestSchema = z.object({
  category: imageCategorySchema,
  sourceType: imageSourceTypeSchema.default('UPLOADED'),
  fileName: z.string().min(1),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'application/pdf']),
  contentBase64: z.string().optional(),
  externalUrl: z.string().url().optional(),
  altText: z.string().min(2).max(240),
  tags: z.array(z.string()).default([]),
  entityType: z.string().optional(),
  entityId: z.string().optional(),
  isPrimary: z.boolean().default(false),
});
