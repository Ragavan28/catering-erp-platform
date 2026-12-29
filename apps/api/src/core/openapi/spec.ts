import type { ModuleManifest } from '@catering-erp/contracts';

/**
 * Generates an OpenAPI 3.1 document dynamically from registered module manifests.
 * Ensures API-first contract documentation never drifts from the running modules.
 */
export function buildOpenApiSpec(manifests: ModuleManifest[]) {
  const paths: Record<string, Record<string, unknown>> = {
    '/api/v1/health': {
      get: {
        tags: ['platform'],
        summary: 'Platform health and module DAG integrity check',
        responses: { '200': { description: 'Healthy' } },
      },
    },
  };

  for (const manifest of manifests) {
    for (const contract of manifest.apiContracts) {
      const normalized = contract.path.replace(/:([a-zA-Z0-9_]+)/g, '{$1}');
      paths[normalized] = paths[normalized] ?? {};
      paths[normalized][contract.method.toLowerCase()] = {
        tags: [manifest.moduleId],
        summary: contract.summary,
        operationId: `${manifest.moduleId}_${contract.method}_${normalized}`.replace(/[^a-zA-Z0-9_]/g, '_'),
        'x-module-version': manifest.version,
        'x-required-permission': contract.permission,
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Successful response' },
          '401': { description: 'Unauthorized' },
          '403': { description: 'Forbidden — missing module permission' },
          '422': { description: 'Validation error' },
        },
      };
    }
  }

  return {
    openapi: '3.1.0',
    info: {
      title: 'AI-Powered Modular Catering ERP API',
      version: '1.0.0',
      description:
        `API-first contract specification generated from the dynamic Module Registry covering all ${manifests.length} Catering ERP domain modules, Workflow Engine, Configuration Studio, Image Management Service, and AI Gateway.`,
    },
    servers: [{ url: 'http://localhost:4000', description: 'Local Development' }],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
    },
    tags: manifests.map((m) => ({ name: m.moduleId, description: m.description })),
    paths,
  };
}
