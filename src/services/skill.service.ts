import {
  Skill,
  ScoredSkill,
  RelatedSkillsResponse,
  SemanticSearchResponse,
  HealthResponse,
  SkillCategory,
} from '../types';
import { generateEmbedding } from '../embeddings/embeddingManager';
import { vectorSearch, isVectorDbReady, getRecordCount } from '../vector/vectorStore';
import { getGraphRelated } from './graph.service';
import { fuzzySearch, findSkillByName, getAllSkills } from './fuzzy.service';
import { buildAllEmbeddings } from './embedding.service';
import { isModelReady } from '../embeddings/embeddingManager';
import { mergeAndRankSkills } from '../utils/scoring';
import { cache } from '../utils/cache';
import { logger } from '../utils/logger';
import { discoveryService } from './discovery.service';
import { buildGraph } from './graph.service';
import { canonicalize } from '../utils/canonicalizer';

const EXACT_WEIGHTS = { vector: 0.15, graph: 0.75, fuzzy: 0.1 };
const SEMANTIC_WEIGHTS = { vector: 0.6, graph: 0.2, fuzzy: 0.2 };

/**
 * Core skill intelligence service — orchestrates vector, graph, and fuzzy search.
 */
export class SkillService {
  /**
   * Get all skills from the dataset.
   */
  getAll(): Skill[] {
    return getAllSkills();
  }

  /**
   * Find a skill by name or alias.
   */
  getByName(name: string): Skill | undefined {
    return findSkillByName(name);
  }

  /**
   * Find related skills using combined ranking (vector + graph + fuzzy).
   */
  async getRelatedSkills(skillName: string, limit: number = 10): Promise<RelatedSkillsResponse> {
    const canonicalName = canonicalize(skillName);
    const cacheKey = `related:${canonicalName.toLowerCase()}:${limit}`;
    const cached = cache.get<RelatedSkillsResponse>(cacheKey);
    if (cached) return cached;

    let skill = findSkillByName(canonicalName);
    if (!skill) {
      // 🚀 ATTEMPT AI DISCOVERY
      skill = (await discoveryService.discoverSkill(canonicalName)) || undefined;
      if (!skill) {
        throw new DiscoveryFailedError(skillName);
      }
    }

    // 1) Graph-based related skills
    const graphResults = getGraphRelated(skill.name, limit * 2);

    // 2) Vector similarity
    let vectorResults: ScoredSkill[] = [];
    try {
      const queryVector = await generateEmbedding(`${skill.name}: ${skill.description}`);
      const vResults = await vectorSearch(queryVector, limit * 2);
      vectorResults = vResults
        .filter((r) => r.skillName.toLowerCase() !== skill.name.toLowerCase())
        .map((r) => ({
          name: r.skillName,
          score: r.score,
          category: r.category,
          logo: r.logo,
          matchType: 'vector' as const,
        }));
    } catch (error) {
      logger.warn('Vector search unavailable, falling back to graph + fuzzy');
    }

    // 3) Fuzzy matching
    const fuzzyResults = fuzzySearch(skill.name, limit * 2).filter(
      (r) => r.name.toLowerCase() !== skill.name.toLowerCase()
    );

    // Merge and rank using EXACT_WEIGHTS (Graph priority)
    const combined = mergeAndRankSkills(vectorResults, graphResults, fuzzyResults, EXACT_WEIGHTS).slice(0, limit);

    const response: RelatedSkillsResponse = {
      skill: skill.name,
      category: skill.category,
      logo: skill.logo,
      aliases: skill.aliases,
      description: skill.description,
      relatedSkills: combined,
      ecosystem: skill.ecosystem,
      trending: skill.trending,
      isDiscovered: skill.isDiscovered,
      timestamp: new Date().toISOString(),
    };

    cache.set(cacheKey, response);
    return response;
  }

  /**
   * Semantic search across all skills using the query embedding.
   */
  async semanticSearch(
    query: string,
    limit: number = 10,
    category?: SkillCategory
  ): Promise<SemanticSearchResponse> {
    const canonicalQuery = canonicalize(query);
    const cacheKey = `semantic:${canonicalQuery.toLowerCase()}:${limit}:${category || 'all'}`;
    const cached = cache.get<SemanticSearchResponse>(cacheKey);
    if (cached) return cached;

    // Vector search
    let vectorResults: ScoredSkill[] = [];
    try {
      const queryVector = await generateEmbedding(canonicalQuery);
      const vResults = await vectorSearch(queryVector, limit * 2);
      vectorResults = vResults.map((r) => ({
        name: r.skillName,
        score: r.score,
        category: r.category,
        logo: r.logo,
        matchType: 'vector' as const,
      }));
    } catch (error) {
      logger.warn('Vector search unavailable for semantic search');
    }

    // Fuzzy fallback
    const fuzzyResults = fuzzySearch(query, limit * 2);

    // Merge using SEMANTIC_WEIGHTS (Vector priority)
    let combined = mergeAndRankSkills(vectorResults, [], fuzzyResults, SEMANTIC_WEIGHTS);

    // Intent-based filtering (Hard Filter)
    const intent = this.detectIntent(query);
    if (intent.type || intent.domain) {
      combined = combined.filter(s => {
        // If we have a detected type/domain, boost matches or filter
        const skillData = findSkillByName(s.name);
        if (!skillData) return true;
        
        let keep = true;
        if (intent.type && skillData.type && skillData.type !== intent.type) keep = false;
        // domain filter would go here too
        return keep;
      });
    }

    // Filter by category if provided
    if (category) {
      combined = combined.filter((s) => s.category === category);
    }

    combined = combined.slice(0, limit);

    // Deduplicate by skill name
    const seen = new Set<string>();
    combined = combined.filter((s) => {
      const key = s.name.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    const response: SemanticSearchResponse = {
      query,
      results: combined,
      total: combined.length,
      timestamp: new Date().toISOString(),
    };

    cache.set(cacheKey, response);
    return response;
  }

  /**
   * Detect technical intent from a query (e.g. "framework", "frontend").
   */
  private detectIntent(query: string): { type?: any; domain?: string } {
    const q = query.toLowerCase();
    const intent: { type?: any; domain?: string } = {};

    // Types
    if (q.includes('framework')) intent.type = 'framework';
    if (q.includes('library')) intent.type = 'library';
    if (q.includes('language')) intent.type = 'language';
    if (q.includes('runtime')) intent.type = 'runtime';
    if (q.includes('tool')) intent.type = 'tool';
    if (q.includes('database')) intent.type = 'database';
    if (q.includes('platform')) intent.type = 'platform';

    // Domains
    if (q.includes('frontend')) intent.domain = 'frontend';
    if (q.includes('backend')) intent.domain = 'backend';
    if (q.includes('enterprise') || q.includes('sap') || q.includes('erp')) intent.domain = 'enterprise';
    if (q.includes('devops') || q.includes('cloud')) intent.domain = 'devops';
    
    return intent;
  }

  /**
   * Rebuild all embeddings (admin operation).
   */
  async rebuildEmbeddings(): Promise<{ recordCount: number }> {
    cache.clear();
    const count = await buildAllEmbeddings();
    return { recordCount: count };
  }

  /**
   * Get system health status.
   */
  async getHealth(): Promise<HealthResponse> {
    const vectorReady = await isVectorDbReady();
    const modelReady = isModelReady();
    const skillCount = this.getAll().length;

    let status: HealthResponse['status'] = 'healthy';
    if (!vectorReady && !modelReady) status = 'unhealthy';
    else if (!vectorReady || !modelReady) status = 'degraded';

    return {
      status,
      uptime: process.uptime(),
      vectorDbReady: vectorReady,
      embeddingModelReady: modelReady,
      skillCount,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Initialize or re-initialize internal state (e.g. knowledge graph).
   */
  async init(): Promise<void> {
    logger.info('Initializing SkillService graph...');
    buildGraph();
  }
}

/**
 * Custom error for skill not found.
 */
export class SkillNotFoundError extends Error {
  public statusCode = 404;
  constructor(skillName: string) {
    super(`Skill "${skillName}" not found in local database.`);
    this.name = 'SkillNotFoundError';
  }
}

/**
 * Custom error for when AI discovery fails.
 */
export class DiscoveryFailedError extends Error {
  public statusCode = 422;
  constructor(skillName: string) {
    super(`AI model was not able to work on the data for "${skillName}" or the service is unavailable.`);
    this.name = 'DiscoveryFailedError';
  }
}

export const skillService = new SkillService();
