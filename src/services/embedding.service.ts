import { Skill, SkillEmbeddingRecord } from '../types';
import { generateEmbedding } from '../embeddings/embeddingManager';
import { createEmbeddingsTable } from '../vector/vectorStore';
import { logger } from '../utils/logger';
import skillsData from '../data/skills.json';

/**
 * Build embeddings for all skills and store in LanceDB.
 * Generates embeddings from skill name + description + aliases.
 */
export async function buildAllEmbeddings(): Promise<number> {
  const skills = skillsData as Skill[];
  const records: SkillEmbeddingRecord[] = [];
  let processed = 0;

  logger.info(`Building embeddings for ${skills.length} skills...`);

  for (const skill of skills) {
    try {
      // Create rich text representation for embedding
      const texts = [
        `${skill.name}: ${skill.description}`,
        ...skill.aliases.map((a) => `${a} (${skill.category})`),
      ];

      for (let i = 0; i < texts.length; i++) {
        const text = texts[i];
        const vector = await generateEmbedding(text);

        records.push({
          id: `${skill.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${i}`,
          skillName: skill.name,
          text,
          vector,
          category: skill.category,
          logo: skill.logo,
        });
      }

      processed++;
      if (processed % 10 === 0) {
        logger.info(`Processed ${processed}/${skills.length} skills`);
      }
    } catch (error) {
      logger.error(`Failed to generate embedding for ${skill.name}`, error);
    }
  }

  // Store all embeddings in LanceDB
  await createEmbeddingsTable(records);
  logger.info(`Stored ${records.length} embedding records for ${processed} skills`);
  return records.length;
}
