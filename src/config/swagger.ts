import swaggerJsdoc from 'swagger-jsdoc';
import { config } from './index';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Skill Intelligence Engine API',
      version: '1.0.0',
      description: 'AI-powered local-first skill graph and recommendation engine API documentation.',
      contact: {
        name: 'API Support',
      },
    },
    servers: [
      {
        url: `http://localhost:${config.port}`,
        description: 'Development server',
      },
    ],
    components: {
      schemas: {
        Skill: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            category: { type: 'string' },
            aliases: { type: 'array', items: { type: 'string' } },
            relatedSkills: { type: 'array', items: { type: 'string' } },
            description: { type: 'string' },
            logo: { type: 'string' },
            ecosystem: { type: 'string' },
            parentSkill: { type: 'string' },
            childSkills: { type: 'array', items: { type: 'string' } },
            trending: { type: 'boolean' },
            difficulty: { type: 'string', enum: ['beginner', 'intermediate', 'advanced'] },
            roles: { type: 'array', items: { type: 'string' } },
          },
        },
        ScoredSkill: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            score: { type: 'number' },
            category: { type: 'string' },
            logo: { type: 'string' },
            matchType: { type: 'string', enum: ['graph', 'vector', 'fuzzy', 'combined'] },
            aliases: { type: 'array', items: { type: 'string' } },
          },
        },
        Error: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            message: { type: 'string' },
            statusCode: { type: 'integer' },
            timestamp: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
  },
  apis: ['./src/routes/*.ts', './src/controllers/*.ts'], // Path to the API docs
};

export const swaggerSpec = swaggerJsdoc(options);
