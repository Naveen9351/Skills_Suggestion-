import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';
import { ApiError } from '../types';

/**
 * Centralized error handling middleware.
 */
export function errorHandler(
  err: Error & { statusCode?: number; type?: string },
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  // Handle malformed JSON body from express.json()
  if (err instanceof SyntaxError && err.type === 'entity.parse.failed') {
    res.status(400).json({
      error: 'Invalid JSON',
      message: 'The request body contains invalid JSON. Make sure to use double quotes for keys and values.',
      hint: 'Example: {"skill": "React.js", "limit": 5}',
      statusCode: 400,
      timestamp: new Date().toISOString(),
    });
    return;
  }

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  logger.error(`[${statusCode}] ${message}`, err.stack ? { stack: err.stack } : undefined);

  const errorResponse: ApiError = {
    error: err.name || 'Error',
    message,
    statusCode,
    timestamp: new Date().toISOString(),
  };

  res.status(statusCode).json(errorResponse);
}

/**
 * 404 Not Found handler.
 */
export function notFoundHandler(_req: Request, res: Response): void {
  const errorResponse: ApiError = {
    error: 'Not Found',
    message: 'The requested resource was not found',
    statusCode: 404,
    timestamp: new Date().toISOString(),
  };

  res.status(404).json(errorResponse);
}
