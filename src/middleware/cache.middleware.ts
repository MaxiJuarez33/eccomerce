import { Request, Response, NextFunction } from 'express';

import { log } from '../config';
import { CacheService } from '../services';

// Middleware para agregar headers de cache info
export const cacheInfoMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const originalJson = res.json;
  
  res.json = function(body: any) {
    // Agregar headers informativos sobre cache
    res.setHeader('X-Cache-Stats', JSON.stringify(CacheService.getStats()));
    res.setHeader('X-Cache-Hit', res.locals.cacheHit ? 'true' : 'false');
    
    return originalJson.call(this, body);
  };
  
  next();
};

// Middleware para logging de performance
export const performanceLogger = (req: Request, res: Response, next: NextFunction) => {
  const startTime = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - startTime;
  log.info(`request ${req.method} ${req.originalUrl} status=${res.statusCode} duration=${duration}ms`);
    
    // Log requests lentas (>1000ms)
    if (duration > 1000) {
      log.warn(`slow request ${req.method} ${req.originalUrl} duration=${duration}ms`);
    }
  });
  
  next();
};
