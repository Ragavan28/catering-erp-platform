import fs from 'node:fs';
import path from 'node:path';
import { createContainer } from '../../container.js';
import { buildOpenApiSpec } from './spec.js';

const container = createContainer();
const manifests = container.moduleRegistry.list().map((m) => m.manifest);
const spec = buildOpenApiSpec(manifests);
const outPath = path.resolve(process.cwd(), '../../docs/openapi.json');
fs.writeFileSync(outPath, JSON.stringify(spec, null, 2), 'utf8');
console.log(`Exported OpenAPI 3.1 spec with ${Object.keys(spec.paths).length} paths to ${outPath}`);
