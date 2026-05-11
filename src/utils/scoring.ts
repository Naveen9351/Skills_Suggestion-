import { ScoreWeights, ScoreComponents, ScoredSkill, SkillCategory } from '../types';

const DEFAULT_WEIGHTS: ScoreWeights = {
  vector: 0.5,
  graph: 0.3,
  fuzzy: 0.2,
};

/**
 * Compute combined score from vector, graph, and fuzzy components.
 */
export function computeFinalScore(
  vectorScore: number,
  graphScore: number,
  fuzzyScore: number,
  weights: ScoreWeights = DEFAULT_WEIGHTS
): ScoreComponents {
  const finalScore =
    vectorScore * weights.vector +
    graphScore * weights.graph +
    fuzzyScore * weights.fuzzy;

  return {
    vectorScore: round(vectorScore),
    graphScore: round(graphScore),
    fuzzyScore: round(fuzzyScore),
    finalScore: round(finalScore),
  };
}

/**
 * Merge and deduplicate skill results from multiple sources,
 * keeping the highest score for each skill.
 */
export function mergeAndRankSkills(
  vectorResults: ScoredSkill[],
  graphResults: ScoredSkill[],
  fuzzyResults: ScoredSkill[],
  weights: ScoreWeights = DEFAULT_WEIGHTS
): ScoredSkill[] {
  const skillMap = new Map<string, ScoredSkill>();

  const addResults = (results: ScoredSkill[], source: 'vector' | 'graph' | 'fuzzy') => {
    for (const result of results) {
      const key = result.name.toLowerCase();
      const existing = skillMap.get(key);

      if (!existing) {
        // Compute initial score based on single source weight
        const v = source === 'vector' ? result.score : 0;
        const g = source === 'graph' ? result.score : 0;
        const f = source === 'fuzzy' ? result.score : 0;
        const combined = computeFinalScore(v, g, f, weights);
        
        skillMap.set(key, { ...result, score: combined.finalScore, matchType: 'combined' });
      } else {
        // Keep the higher score and merge
        const existingVector = existing.matchType === 'vector' || existing.matchType === 'combined' ? existing.score : 0;
        const existingGraph = existing.matchType === 'graph' || existing.matchType === 'combined' ? existing.score : 0;
        const existingFuzzy = existing.matchType === 'fuzzy' || existing.matchType === 'combined' ? existing.score : 0;

        let vScore = source === 'vector' ? Math.max(result.score, existingVector) : existingVector;
        let gScore = source === 'graph' ? Math.max(result.score, existingGraph) : existingGraph;
        let fScore = source === 'fuzzy' ? Math.max(result.score, existingFuzzy) : existingFuzzy;

        const combined = computeFinalScore(vScore, gScore, fScore, weights);
        skillMap.set(key, {
          ...existing,
          score: combined.finalScore,
          matchType: 'combined',
          aliases: existing.aliases || result.aliases,
        });
      }
    }
  };

  addResults(vectorResults, 'vector');
  addResults(graphResults, 'graph');
  addResults(fuzzyResults, 'fuzzy');

  // Filter by minimum confidence threshold (0.45)
  // Principle: No Result > Bad Result
  const MIN_THRESHOLD = 0.45;

  return Array.from(skillMap.values())
    .filter((s) => s.score >= MIN_THRESHOLD)
    .sort((a, b) => b.score - a.score);
}

/**
 * Normalize a cosine distance to a 0-1 similarity score.
 * LanceDB returns L2 distance; convert accordingly.
 */
export function normalizeDistance(distance: number): number {
  // For cosine distance: similarity = 1 - distance
  // For L2 distance: similarity = 1 / (1 + distance)
  return round(1 / (1 + distance));
}

function round(n: number, decimals = 4): number {
  return Math.round(n * Math.pow(10, decimals)) / Math.pow(10, decimals);
}
