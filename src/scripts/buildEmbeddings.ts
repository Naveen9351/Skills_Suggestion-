/**
 * Build Embeddings Script
 *
 * Generates embeddings for all skills and stores them in LanceDB.
 * Run: npm run build:embeddings
 */
import { buildAllEmbeddings } from '../services/embedding.service';
import { logger } from '../utils/logger';

async function main() {
  logger.info('=== Building Skill Embeddings ===');
  const startTime = Date.now();

  try {
    const recordCount = await buildAllEmbeddings();
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    logger.info(`✅ Done! Created ${recordCount} embedding records in ${duration}s`);
  } catch (error) {
    logger.error('❌ Failed to build embeddings', error);
    process.exit(1);
  }

  process.exit(0);
}

main();
