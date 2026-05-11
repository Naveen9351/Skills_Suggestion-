import Fuse from 'fuse.js';
import { Skill, ScoredSkill } from '../types';
import skillsData from '../data/skills.json';
import { logger } from '../utils/logger';

const skills = skillsData as Skill[];

const fuseOptions = {
  keys: [
    { name: 'name', weight: 0.4 },
    { name: 'aliases', weight: 0.3 },
    { name: 'description', weight: 0.15 },
    { name: 'category', weight: 0.1 },
    { name: 'relatedSkills', weight: 0.05 },
  ],
  threshold: 0.4,
  includeScore: true,
  minMatchCharLength: 2,
};

const fuse = new Fuse(skills, fuseOptions);

/**
 * Fuzzy search skills by query string.
 */
export function fuzzySearch(query: string, limit: number = 10): ScoredSkill[] {
  const results = fuse.search(query, { limit });

  return results.map((result) => ({
    name: result.item.name,
    score: result.score !== undefined ? 1 - result.score : 0,
    category: result.item.category,
    logo: result.item.logo,
    matchType: 'fuzzy' as const,
    aliases: result.item.aliases,
  }));
}

/**
 * Find an exact skill match (case-insensitive, including aliases).
 */
export function findSkillByName(name: string): Skill | undefined {
  const lower = name.toLowerCase();
  return skills.find(
    (s) =>
      s.name.toLowerCase() === lower ||
      s.aliases.some((a) => a.toLowerCase() === lower)
  );
}

/**
 * Add a new skill to the fuzzy index dynamically.
 */
export function addSkillToIndex(skill: Skill): void {
  skills.push(skill);
  fuse.add(skill);
  logger.info(`Added "${skill.name}" to fuzzy index.`);
}

/**
 * Get all skills.
 */
export function getAllSkills(): Skill[] {
  return skills;
}
