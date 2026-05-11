import * as lancedb from '@lancedb/lancedb';
import { config } from '../config';
import { logger } from '../utils/logger';
import { SkillEmbeddingRecord, VectorSearchResult } from '../types';
import { normalizeDistance } from '../utils/scoring';

const TABLE_NAME = 'skill_embeddings';
let db: lancedb.Connection | null = null;

/**
 * Connect to LanceDB (creates the database directory if it doesn't exist).
 */
export async function connectVectorDb(): Promise<lancedb.Connection> {
  if (db) return db;
  try {
    db = await lancedb.connect(config.vectorDbPath);
    logger.info(`Connected to LanceDB at ${config.vectorDbPath}`);
    return db;
  } catch (error) {
    logger.error('Failed to connect to LanceDB', error);
    throw error;
  }
}

/**
 * Check if the embeddings table exists.
 */
export async function tableExists(): Promise<boolean> {
  const connection = await connectVectorDb();
  const tables = await connection.tableNames();
  return tables.includes(TABLE_NAME);
}

/**
 * Create or overwrite the embeddings table with new records.
 */
export async function createEmbeddingsTable(
  records: SkillEmbeddingRecord[]
): Promise<void> {
  const connection = await connectVectorDb();

  // Drop existing table if it exists
  const tables = await connection.tableNames();
  if (tables.includes(TABLE_NAME)) {
    await connection.dropTable(TABLE_NAME);
    logger.info('Dropped existing embeddings table');
  }

  await connection.createTable(TABLE_NAME, records as any);
  logger.info(`Created embeddings table with ${records.length} records`);
}

/**
 * Search the vector store for similar skills.
 */
export async function vectorSearch(
  queryVector: number[],
  limit: number = 10
): Promise<VectorSearchResult[]> {
  const connection = await connectVectorDb();

  if (!(await tableExists())) {
    logger.warn('Embeddings table does not exist. Run build:embeddings first.');
    return [];
  }

  const table = await connection.openTable(TABLE_NAME);
  const results = await table.search(queryVector).limit(limit).toArray();

  return results.map((row: any) => ({
    skillName: row.skillName,
    score: normalizeDistance(row._distance || 0),
    category: row.category,
    logo: row.logo,
    text: row.text,
  }));
}

/**
 * Get total number of records in the embeddings table.
 */
export async function getRecordCount(): Promise<number> {
  const connection = await connectVectorDb();
  if (!(await tableExists())) return 0;
  const table = await connection.openTable(TABLE_NAME);
  return await table.countRows();
}

/**
 * Add a new record to the embeddings table.
 */
export async function addRecordToTable(record: SkillEmbeddingRecord): Promise<void> {
  const connection = await connectVectorDb();
  if (!(await tableExists())) {
    await createEmbeddingsTable([record]);
    return;
  }
  const table = await connection.openTable(TABLE_NAME);
  await table.add([record as any]);
  logger.info(`Added new record for "${record.skillName}" to vector store.`);
}

/**
 * Check if the vector database is ready (connected + table exists).
 */
export async function isVectorDbReady(): Promise<boolean> {
  try {
    await connectVectorDb();
    return await tableExists();
  } catch {
    return false;
  }
}
