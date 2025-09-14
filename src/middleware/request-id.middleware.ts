import { randomUUID } from 'crypto';

import { Request, Response, NextFunction } from 'express';

export const requestIdMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const id = randomUUID();
  (req as any).requestId = id;
  res.setHeader('X-Request-Id', id);
  next();
};
