/**
 * Core type definitions for the Skill Intelligence Engine.
 */

export type SkillType = 'framework' | 'library' | 'language' | 'platform' | 'tool' | 'database' | 'runtime' | 'other';

export interface Skill {
  name: string;
  category: SkillCategory;
  subcategory?: string;
  type?: SkillType;
  domain?: string;
  aliases: string[];
  relatedSkills: string[];
  description: string;
  logo: string;
  ecosystem?: string;
  parentSkill?: string;
  childSkills?: string[];
  trending?: boolean;
  difficulty?: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  roles?: string[];
  isDiscovered?: boolean;
}

export type SkillCategory =
  | 'language' | 'frontend' | 'backend' | 'database' | 'devops'
  | 'cloud' | 'mobile' | 'testing' | 'ai-ml' | 'data'
  | 'security' | 'tools' | 'design' | 'os' | 'networking' | 'other';

export interface SkillEmbeddingRecord {
  id: string;
  skillName: string;
  text: string;
  vector: number[];
  category: SkillCategory;
  logo: string;
}

export interface VectorSearchResult {
  skillName: string;
  score: number;
  category: SkillCategory;
  logo: string;
  text: string;
}

export interface RelatedSkillsRequest {
  skill: string;
  limit?: number;
}

export interface SemanticSearchRequest {
  query: string;
  limit?: number;
  category?: SkillCategory;
}

export interface ScoredSkill {
  name: string;
  score: number;
  category: SkillCategory;
  logo: string;
  matchType: 'vector' | 'graph' | 'fuzzy' | 'combined';
  aliases?: string[];
}

export interface RelatedSkillsResponse {
  skill: string;
  category: SkillCategory;
  logo: string;
  aliases: string[];
  description: string;
  relatedSkills: ScoredSkill[];
  ecosystem?: string;
  trending?: boolean;
  isDiscovered?: boolean;
  timestamp: string;
}

export interface SemanticSearchResponse {
  query: string;
  results: ScoredSkill[];
  total: number;
  timestamp: string;
}

export interface HealthResponse {
  status: 'healthy' | 'degraded' | 'unhealthy';
  uptime: number;
  vectorDbReady: boolean;
  embeddingModelReady: boolean;
  skillCount: number;
  timestamp: string;
}

export interface ApiError {
  error: string;
  message: string;
  statusCode: number;
  timestamp: string;
}

export interface GraphNode {
  name: string;
  category: SkillCategory;
  edges: GraphEdge[];
}

export interface GraphEdge {
  target: string;
  weight: number;
  relationship: 'related' | 'parent' | 'child' | 'ecosystem' | 'alias';
}

export interface ScoreWeights {
  vector: number;
  graph: number;
  fuzzy: number;
}

export interface ScoreComponents {
  vectorScore: number;
  graphScore: number;
  fuzzyScore: number;
  finalScore: number;
}

export interface OllamaEnrichmentResult {
  skill: string;
  generatedAliases: string[];
  generatedRelated: string[];
  generatedDescription: string;
  confidence: number;
}

export interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

export interface AppConfig {
  port: number;
  nodeEnv: string;
  vectorDbPath: string;
  embeddingModel: string;
  rateLimitWindowMs: number;
  rateLimitMax: number;
  cacheTtl: number;
  ollamaBaseUrl: string;
  ollamaModel: string;
}
