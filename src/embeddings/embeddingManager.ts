import { config } from '../config';
import { logger } from '../utils/logger';

// @xenova/transformers is ESM-only.
// Use Function constructor to prevent TypeScript from converting
// dynamic import() to require() in CommonJS output.
const dynamicImport = new Function('specifier', 'return import(specifier)');

let embeddingPipeline: any = null;
let isLoading = false;

/**
 * Load the Transformers.js embedding model (downloads on first run).
 */
export async function loadEmbeddingModel(): Promise<any> {
  if (embeddingPipeline) return embeddingPipeline;

  if (isLoading) {
    while (isLoading) {
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    return embeddingPipeline!;
  }

  isLoading = true;
  try {
    logger.info(`Loading embedding model: ${config.embeddingModel}`);
    const { pipeline } = await dynamicImport('@xenova/transformers');
    embeddingPipeline = await pipeline('feature-extraction', config.embeddingModel);
    logger.info('Embedding model loaded successfully');
    return embeddingPipeline;
  } catch (error) {
    logger.error('Failed to load embedding model', error);
    throw error;
  } finally {
    isLoading = false;
  }
}

/**
 * Generate a normalized embedding vector for the given text.
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  const model = await loadEmbeddingModel();
  const output = await model(text, { pooling: 'mean', normalize: true });
  return Array.from(output.data as Float32Array);
}

/**
 * Generate embeddings for multiple texts in batch.
 */
export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  const results: number[][] = [];
  for (const text of texts) {
    results.push(await generateEmbedding(text));
  }
  return results;
}

/**
 * Check if the embedding model is loaded and ready.
 */
export function isModelReady(): boolean {
  return embeddingPipeline !== null;
}
