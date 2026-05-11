/**
 * Enrich Skills Script
 *
 * Uses Ollama (if available) to generate additional metadata for skills.
 * This is an OFFLINE operation — results can be merged into skills.json manually.
 *
 * Run: npm run enrich
 * Prerequisites: Ollama running locally with a model pulled.
 */
import { ollamaService } from '../services/ollama.service';
import { logger } from '../utils/logger';
import skillsData from '../data/skills.json';
import { Skill } from '../types';
import * as fs from 'fs';
import * as path from 'path';

async function main() {
  logger.info('=== AI Skill Enrichment (Ollama) ===');

  const available = await ollamaService.isAvailable();
  if (!available) {
    logger.error('❌ Ollama is not running. Start Ollama first:');
    logger.error('   1. Install: https://ollama.ai');
    logger.error('   2. Pull a model: ollama pull llama3');
    logger.error('   3. Run this script again: npm run enrich');
    process.exit(1);
  }

  const skills = skillsData as Skill[];
  logger.info(`Enriching ${skills.length} skills...`);

  const results = await ollamaService.enrichSkills(skills.map((s) => s.name));

  // Save enrichment results
  const outputPath = path.join(__dirname, '..', 'data', 'enrichment-results.json');
  fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));
  logger.info(`✅ Enrichment results saved to ${outputPath}`);
  logger.info('Review the results and merge into skills.json manually.');
}

main();
