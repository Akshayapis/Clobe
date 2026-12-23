import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      status: 'error',
      message: err.issues.map((i) => `${i.path.join('.') || 'field'}: ${i.message}`).join('; '),
      issues: err.issues,
    });
    return;
  }

  const message = err instanceof Error ? err.message : 'Internal server error';
  console.error('[api-error]', message);
  res.status(500).json({ status: 'error', message: 'Internal server error' });
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
