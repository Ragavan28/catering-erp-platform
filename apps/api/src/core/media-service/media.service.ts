import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  uploadImageRequestSchema,
  type ImageCategory,
  type ImageStorageProvider,
  type MediaAssetMetadata,
  type RequestActor,
} from '@catering-erp/contracts';
import { env } from '../config/env.js';
import { AppError } from '../errors/app-error.js';
import type { AuditService } from '../audit/audit.service.js';

export interface StorageProviderPort {
  readonly providerName: ImageStorageProvider;
  putObject(params: { bucket: string; key: string; mimeType: string; content: Buffer }): Promise<{ url: string }>;
  deleteObject(params: { bucket: string; key: string }): Promise<void>;
}

export class LocalDiskStorageAdapter implements StorageProviderPort {
  readonly providerName: ImageStorageProvider = 'LOCAL';

  async putObject(params: { bucket: string; key: string; content: Buffer }): Promise<{ url: string }> {
    const safeKey = params.key.replace(/\.\./g, '');
    const dest = path.join(env.LOCAL_UPLOAD_DIR, params.bucket, safeKey);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.writeFile(dest, params.content);
    return { url: `/uploads/${params.bucket}/${safeKey}` };
  }

  async deleteObject(params: { bucket: string; key: string }): Promise<void> {
    const safeKey = params.key.replace(/\.\./g, '');
    const dest = path.join(env.LOCAL_UPLOAD_DIR, params.bucket, safeKey);
    await fs.rm(dest, { force: true });
  }
}

export class S3CompatibleStorageAdapter implements StorageProviderPort {
  readonly providerName: ImageStorageProvider;

  constructor(providerName: ImageStorageProvider = 'S3') {
    this.providerName = providerName;
  }

  async putObject(params: { bucket: string; key: string; mimeType: string; content: Buffer }): Promise<{ url: string }> {
    // Dynamic import so deployments without S3 credentials don't break startup
    const { S3Client, PutObjectCommand } = await import('@aws-sdk/client-s3');
    const client = new S3Client({
      region: env.S3_REGION,
      endpoint: env.S3_ENDPOINT || undefined,
      forcePathStyle: Boolean(env.S3_ENDPOINT),
      credentials:
        env.S3_ACCESS_KEY && env.S3_SECRET_KEY
          ? { accessKeyId: env.S3_ACCESS_KEY, secretAccessKey: env.S3_SECRET_KEY }
          : undefined,
    });

    await client.send(
      new PutObjectCommand({
        Bucket: params.bucket,
        Key: params.key,
        Body: params.content,
        ContentType: params.mimeType,
        CacheControl: 'public, max-age=31536000, immutable',
      }),
    );

    const base = env.S3_PUBLIC_BASE_URL ?? `https://${params.bucket}.s3.${env.S3_REGION}.amazonaws.com`;
    return { url: `${base.replace(/\/$/, '')}/${params.key}` };
  }

  async deleteObject(params: { bucket: string; key: string }): Promise<void> {
    const { S3Client, DeleteObjectCommand } = await import('@aws-sdk/client-s3');
    const client = new S3Client({
      region: env.S3_REGION,
      endpoint: env.S3_ENDPOINT || undefined,
      forcePathStyle: Boolean(env.S3_ENDPOINT),
      credentials:
        env.S3_ACCESS_KEY && env.S3_SECRET_KEY
          ? { accessKeyId: env.S3_ACCESS_KEY, secretAccessKey: env.S3_SECRET_KEY }
          : undefined,
    });
    await client.send(new DeleteObjectCommand({ Bucket: params.bucket, Key: params.key }));
  }
}

/**
 * Centralized Image Management Service (Section 21).
 * Binary data is NEVER persisted in PostgreSQL — only object-storage metadata references.
 * AI-generated images automatically enter PENDING_REVIEW before publishing.
 */
export class MediaService {
  private readonly assets: MediaAssetMetadata[] = [];
  private provider: StorageProviderPort;

  constructor(private readonly audit: AuditService) {
    const map: Record<string, ImageStorageProvider> = {
      local: 'LOCAL',
      s3: 'S3',
      r2: 'CLOUDFLARE_R2',
      supabase: 'SUPABASE_STORAGE',
      minio: 'MINIO',
    };
    const resolved = map[env.STORAGE_PROVIDER] ?? 'LOCAL';
    this.provider = resolved === 'LOCAL' ? new LocalDiskStorageAdapter() : new S3CompatibleStorageAdapter(resolved);
  }

  switchProvider(adapter: StorageProviderPort) {
    this.provider = adapter;
  }

  async upload(tenantId: string, rawInput: unknown, actor?: RequestActor): Promise<MediaAssetMetadata> {
    const input = uploadImageRequestSchema.parse(rawInput);
    const id = `med_${crypto.randomUUID().slice(0, 10)}`;
    const safeExt = path.extname(input.fileName).toLowerCase() || '.webp';
    const objectKey = `${tenantId}/${input.category.toLowerCase()}/${id}_v1${safeExt}`;
    const thumbnailKey = `${tenantId}/${input.category.toLowerCase()}/thumbs/${id}_v1${safeExt}`;

    let publicUrl = input.externalUrl ?? '';
    let sizeBytes = 0;

    if (input.contentBase64) {
      const buffer = Buffer.from(input.contentBase64, 'base64');
      sizeBytes = buffer.byteLength;
      if (sizeBytes > env.MAX_IMAGE_UPLOAD_MB * 1024 * 1024) {
        throw AppError.badRequest(`Image exceeds maximum allowed size of ${env.MAX_IMAGE_UPLOAD_MB} MB`);
      }
      const put = await this.provider.putObject({
        bucket: env.S3_BUCKET,
        key: objectKey,
        mimeType: input.mimeType,
        content: buffer,
      });
      publicUrl = put.url;
    }

    if (!publicUrl) {
      throw AppError.badRequest('Either contentBase64 or externalUrl must be provided');
    }

    const asset: MediaAssetMetadata = {
      id,
      tenantId,
      category: input.category,
      sourceType: input.sourceType,
      provider: input.externalUrl ? 'LOCAL' : this.provider.providerName,
      bucket: env.S3_BUCKET,
      objectKey,
      thumbnailKey,
      publicUrl,
      thumbnailUrl: publicUrl,
      fileName: input.fileName,
      mimeType: input.mimeType,
      sizeBytes,
      width: 1024,
      height: 768,
      altText: input.altText,
      version: 1,
      // Enforce mandatory review for AI-generated images per Section 21G
      reviewStatus: input.sourceType === 'AI_GENERATED' ? 'PENDING_REVIEW' : 'APPROVED',
      tags: input.tags,
      createdAt: new Date().toISOString(),
    };

    this.assets.unshift(asset);
    this.audit.record({
      actor,
      tenantId,
      moduleId: 'food-item-management',
      entityType: 'MediaAsset',
      entityId: asset.id,
      action: 'CREATE',
      afterState: { category: asset.category, sourceType: asset.sourceType, reviewStatus: asset.reviewStatus },
    });
    return asset;
  }

  seedAsset(asset: MediaAssetMetadata) {
    if (!this.assets.some((a) => a.id === asset.id)) {
      this.assets.push(asset);
    }
  }

  approveImage(assetId: string, approved: boolean, actor?: RequestActor) {
    const asset = this.assets.find((a) => a.id === assetId);
    if (!asset) throw AppError.notFound('MediaAsset', assetId);
    asset.reviewStatus = approved ? 'APPROVED' : 'REJECTED';
    this.audit.record({
      actor,
      tenantId: asset.tenantId,
      moduleId: 'food-item-management',
      entityType: 'MediaAsset',
      entityId: asset.id,
      action: approved ? 'APPROVE' : 'REJECT',
      afterState: { reviewStatus: asset.reviewStatus },
    });
    return asset;
  }

  list(tenantId: string, category?: ImageCategory) {
    return this.assets.filter((a) => a.tenantId === tenantId && (!category || a.category === category));
  }

  getProviderInfo() {
    return {
      activeProvider: this.provider.providerName,
      bucket: env.S3_BUCKET,
      maxUploadMb: env.MAX_IMAGE_UPLOAD_MB,
      storesBinariesInPostgres: false,
    };
  }
}
