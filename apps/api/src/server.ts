import { env } from './core/config/env.js';
import { logger } from './core/logger/logger.js';
import { disconnectPrisma } from './core/db/prisma.js';
import { createApp } from './app.js';

const { app, container } = createApp();
const dag = container.moduleRegistry.validateAllDependencies();
if (!dag.valid) {
  logger.error('Module dependency graph invalid — aborting startup', { dag });
  process.exit(1);
}

const server = app.listen(env.PORT, () => {
  logger.info('AI-Powered Modular Catering ERP API listening', {
    port: env.PORT,
    modulesRegistered: container.moduleRegistry.list().length,
    storageProvider: env.STORAGE_PROVIDER,
    aiProvider: env.AI_PROVIDER,
  });
});

async function shutdown() {
  logger.info('Graceful shutdown initiated');
  server.close(async () => {
    await disconnectPrisma();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
