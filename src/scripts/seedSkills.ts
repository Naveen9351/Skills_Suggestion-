/**
 * Seed Skills Script
 *
 * Validates and displays the skill dataset.
 * Run: npm run seed
 */
import { logger } from '../utils/logger';
import skillsData from '../data/skills.json';
import { Skill } from '../types';

function main() {
  const skills = skillsData as Skill[];
  logger.info('=== Skill Dataset Summary ===');
  logger.info(`Total skills: ${skills.length}`);

  // Category breakdown
  const categories = new Map<string, number>();
  let trendingCount = 0;
  let withParent = 0;
  let withChildren = 0;
  const allRelated = new Set<string>();

  for (const skill of skills) {
    categories.set(skill.category, (categories.get(skill.category) || 0) + 1);
    if (skill.trending) trendingCount++;
    if (skill.parentSkill) withParent++;
    if (skill.childSkills && skill.childSkills.length > 0) withChildren++;
    skill.relatedSkills.forEach((r) => allRelated.add(r));
  }

  logger.info('\n📊 Categories:');
  for (const [cat, count] of Array.from(categories.entries()).sort((a, b) => b[1] - a[1])) {
    logger.info(`  ${cat}: ${count}`);
  }

  logger.info(`\n🔥 Trending: ${trendingCount}`);
  logger.info(`🌳 With parent: ${withParent}`);
  logger.info(`🌿 With children: ${withChildren}`);
  logger.info(`🔗 Unique related skills referenced: ${allRelated.size}`);

  // Validate - check for orphan references
  const skillNames = new Set(skills.map((s) => s.name));
  const orphans = Array.from(allRelated).filter((r) => !skillNames.has(r));
  if (orphans.length > 0) {
    logger.warn(`\n⚠️  ${orphans.length} related skills not in dataset: ${orphans.join(', ')}`);
  } else {
    logger.info('\n✅ All related skill references are valid');
  }

  logger.info('\n=== Skill List ===');
  for (const skill of skills) {
    const trend = skill.trending ? '🔥' : '  ';
    logger.info(`${trend} [${skill.category.padEnd(10)}] ${skill.name} (${skill.aliases.join(', ')})`);
  }
}

main();
