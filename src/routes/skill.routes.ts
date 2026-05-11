import { Router } from 'express';
import {
  healthCheck,
  getAllSkills,
  getSkillByName,
  getRelatedSkills,
  semanticSearch,
  rebuildEmbeddings,
} from '../controllers/skill.controller';
import {
  validateRelatedSkillsBody,
  validateSemanticSearchBody,
  validateNameParam,
} from '../middleware/validation';

const router = Router();

/**
 * @openapi
 * /health:
 *   get:
 *     summary: Health check
 *     description: Returns the status of the service, vector DB, and embedding model.
 *     responses:
 *       200:
 *         description: Service is healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status: { type: string }
 *                 uptime: { type: number }
 *                 vectorDbReady: { type: boolean }
 *                 embeddingModelReady: { type: boolean }
 *                 skillCount: { type: integer }
 */
router.get('/health', healthCheck);

/**
 * @openapi
 * /api/v1/skills:
 *   get:
 *     summary: Get all skills
 *     description: Returns a list of all skills in the knowledge base.
 *     responses:
 *       200:
 *         description: Success
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Skill'
 */
router.get('/api/v1/skills', getAllSkills);

/**
 * @openapi
 * /api/v1/skills/{name}:
 *   get:
 *     summary: Get skill by name
 *     description: Returns a specific skill by its name or alias.
 *     parameters:
 *       - in: path
 *         name: name
 *         required: true
 *         schema: { type: string }
 *         description: Skill name or alias
 *     responses:
 *       200:
 *         description: Success
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 skill: { $ref: '#/components/schemas/Skill' }
 *       404:
 *         description: Skill not found
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.get('/api/v1/skills/:name', validateNameParam, getSkillByName);

/**
 * @openapi
 * /api/v1/related-skills:
 *   post:
 *     summary: Get related skills
 *     description: Finds related skills using vector similarity, knowledge graph, and fuzzy matching.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [skill]
 *             properties:
 *               skill: { type: string, description: "Name of the skill" }
 *               limit: { type: integer, default: 10 }
 *     responses:
 *       200:
 *         description: Success
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 skill: { type: string }
 *                 relatedSkills:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/ScoredSkill' }
 *       404:
 *         description: Skill not found
 */
router.post('/api/v1/related-skills', validateRelatedSkillsBody, getRelatedSkills);

/**
 * @openapi
 * /api/v1/semantic-search:
 *   post:
 *     summary: Semantic search
 *     description: Search for skills using natural language queries.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [query]
 *             properties:
 *               query: { type: string, description: "Natural language query" }
 *               limit: { type: integer, default: 10 }
 *     responses:
 *       200:
 *         description: Success
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 query: { type: string }
 *                 results:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/ScoredSkill' }
 */
router.post('/api/v1/semantic-search', validateSemanticSearchBody, semanticSearch);

/**
 * @openapi
 * /api/v1/rebuild-embeddings:
 *   post:
 *     summary: Rebuild embeddings (Admin)
 *     description: Triggers a complete rebuild of the vector database from the JSON knowledge base.
 *     responses:
 *       200:
 *         description: Rebuild successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message: { type: string }
 *                 recordCount: { type: integer }
 */
router.post('/api/v1/rebuild-embeddings', rebuildEmbeddings);

export default router;
