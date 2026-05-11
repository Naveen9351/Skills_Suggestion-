import express from 'express';
import path from 'path';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { config } from './config';
import { logger } from './utils/logger';
import skillRoutes from './routes/skill.routes';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { loadEmbeddingModel } from './embeddings/embeddingManager';
import { connectVectorDb } from './vector/vectorStore';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './config/swagger';

const app = express();

// ─── Security & Performance Middleware ──────────────────────────────────────
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        'img-src': ["'self'", 'data:', 'https://cdn.simpleicons.org'],
        'script-src': ["'self'", "'unsafe-inline'"],
        'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        'font-src': ["'self'", 'https://fonts.gstatic.com'],
      },
    },
  })
);
app.use(cors());
app.use(compression());
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  max: config.rateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too Many Requests',
    message: 'Rate limit exceeded. Please try again later.',
    statusCode: 429,
    timestamp: new Date().toISOString(),
  },
});
app.use(limiter);

// ─── Swagger Documentation ───────────────────────────────────────────────────
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// ─── Playground UI ────────────────────────────────────────────────────────────
app.get(['/', '/playground'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'playground.html'));
});

// ─── Routes ─────────────────────────────────────────────────────────────────
app.use(skillRoutes);

// ─── Error Handling ─────────────────────────────────────────────────────────
app.use(notFoundHandler);
app.use(errorHandler);

// ─── Server Startup ─────────────────────────────────────────────────────────
async function bootstrap() {
  try {
    // Pre-warm: connect to vector DB
    logger.info('Connecting to vector database...');
    await connectVectorDb();

    // Pre-warm: load embedding model in background
    logger.info('Loading embedding model in background...');
    loadEmbeddingModel().catch((err) => {
      logger.warn('Embedding model failed to pre-load (will load on first request)', err);
    });

    app.listen(config.port, () => {
      logger.info(`
╔══════════════════════════════════════════════════════════════╗
║                                                              ║
║   ⚡ Skill Intelligence Engine                               ║
║                                                              ║
║   → Server:      http://localhost:${config.port}                  ║
║   → Environment: ${config.nodeEnv.padEnd(12)}                          ║
║   → Vector DB:   ${config.vectorDbPath.padEnd(12)}                         ║
║   → Model:       ${config.embeddingModel.padEnd(30)}   ║
║                                                              ║
║   Endpoints:                                                 ║
║   GET  /health                                               ║
║   GET  /api/v1/skills                                        ║
║   GET  /api/v1/skills/:name                                  ║
║   POST /api/v1/related-skills                                ║
║   POST /api/v1/semantic-search                               ║
║   POST /api/v1/rebuild-embeddings                            ║
║                                                              ║
║   Playground: http://localhost:${config.port}                        ║
║   Swagger:    http://localhost:${config.port}/api-docs               ║
║                                                              ║
╚══════════════════════════════════════════════════════════════╝
      `);
    });
  } catch (error) {
    logger.error('Failed to start server', error);
    process.exit(1);
  }
}

bootstrap();

export default app;
