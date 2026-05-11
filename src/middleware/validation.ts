import { Request, Response, NextFunction } from 'express';

/**
 * Validate the body of a related-skills request.
 */
export function validateRelatedSkillsBody(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const { skill } = req.body;

  if (!skill || typeof skill !== 'string' || skill.trim().length === 0) {
    res.status(400).json({
      error: 'Validation Error',
      message: 'Request body must include a non-empty "skill" string',
      statusCode: 400,
      timestamp: new Date().toISOString(),
    });
    return;
  }

  if (req.body.limit !== undefined) {
    const limit = Number(req.body.limit);
    if (isNaN(limit) || limit < 1 || limit > 50) {
      res.status(400).json({
        error: 'Validation Error',
        message: '"limit" must be a number between 1 and 50',
        statusCode: 400,
        timestamp: new Date().toISOString(),
      });
      return;
    }
  }

  next();
}

/**
 * Validate the body of a semantic-search request.
 */
export function validateSemanticSearchBody(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const { query } = req.body;

  if (!query || typeof query !== 'string' || query.trim().length === 0) {
    res.status(400).json({
      error: 'Validation Error',
      message: 'Request body must include a non-empty "query" string',
      statusCode: 400,
      timestamp: new Date().toISOString(),
    });
    return;
  }

  if (req.body.limit !== undefined) {
    const limit = Number(req.body.limit);
    if (isNaN(limit) || limit < 1 || limit > 50) {
      res.status(400).json({
        error: 'Validation Error',
        message: '"limit" must be a number between 1 and 50',
        statusCode: 400,
        timestamp: new Date().toISOString(),
      });
      return;
    }
  }

  next();
}

/**
 * Validate the :name route param is present.
 */
export function validateNameParam(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!req.params.name || req.params.name.trim().length === 0) {
    res.status(400).json({
      error: 'Validation Error',
      message: 'Skill name parameter is required',
      statusCode: 400,
      timestamp: new Date().toISOString(),
    });
    return;
  }

  next();
}
