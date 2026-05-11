import { Request, Response, NextFunction } from 'express';
import { skillService, SkillNotFoundError, DiscoveryFailedError } from '../services/skill.service';
import { logger } from '../utils/logger';

/**
 * GET /health — System health check
 */
export async function healthCheck(_req: Request, res: Response, next: NextFunction) {
  try {
    const health = await skillService.getHealth();
    const statusCode = health.status === 'healthy' ? 200 : health.status === 'degraded' ? 200 : 503;
    res.status(statusCode).json(health);
  } catch (error: any) {
    next(error);
  }
}

/**
 * GET /api/v1/skills — List all skills
 */
export function getAllSkills(_req: Request, res: Response) {
  const skills = skillService.getAll();
  res.json({
    skills,
    total: skills.length,
    timestamp: new Date().toISOString(),
  });
}

/**
 * GET /api/v1/skills/:name — Get skill by name
 */
export function getSkillByName(req: Request, res: Response, next: NextFunction) {
  try {
    const skill = skillService.getByName(req.params.name);
    if (!skill) {
      throw new SkillNotFoundError(req.params.name);
    }
    res.json({ skill, timestamp: new Date().toISOString() });
  } catch (error: any) {
    next(error);
  }
}

/**
 * POST /api/v1/related-skills — Find related skills with smart ranking
 */
export async function getRelatedSkills(req: Request, res: Response, next: NextFunction) {
  try {
    const { skill, limit } = req.body;
    const result = await skillService.getRelatedSkills(skill, limit || 10);
    res.json(result);
  } catch (error: any) {
    if (error instanceof SkillNotFoundError || error instanceof DiscoveryFailedError) {
      res.status(error.statusCode).json({
        error: error instanceof SkillNotFoundError ? 'Skill Not Found' : 'Discovery Failed',
        message: error.message,
        statusCode: error.statusCode,
        timestamp: new Date().toISOString(),
      });
      return;
    }
    next(error);
  }
}

/**
 * POST /api/v1/semantic-search — Vector similarity search
 */
export async function semanticSearch(req: Request, res: Response, next: NextFunction) {
  try {
    const { query, limit, category } = req.body;
    const result = await skillService.semanticSearch(query, limit || 10, category);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/v1/rebuild-embeddings — Rebuild the vector index (admin)
 */
export async function rebuildEmbeddings(_req: Request, res: Response, next: NextFunction) {
  try {
    logger.info('Rebuild embeddings requested');
    const result = await skillService.rebuildEmbeddings();
    res.json({
      message: 'Embeddings rebuilt successfully',
      recordCount: result.recordCount,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
}
