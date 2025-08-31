import { Request, Response, NextFunction } from 'express';
import { log } from '../config/logger';

// Extender la interfaz Request para incluir contexto de logging
declare global {
  namespace Express {
    interface Request {
      requestId?: string;
      startTime?: number;
      logger?: typeof log;
    }
  }
}

// Middleware para agregar contexto único a cada request
export const addRequestContext = (req: Request, res: Response, next: NextFunction) => {
  // Generar ID simple para el request (sin uuid)
  req.requestId = `${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
  req.startTime = Date.now();
  
  // Agregar logger con contexto automático
  req.logger = {
    ...log,
    // Override métodos para incluir requestId automáticamente
    error: (message: string, meta: any = {}) => 
      log.error(message, { ...meta, requestId: req.requestId }),
    warn: (message: string, meta: any = {}) => 
      log.warn(message, { ...meta, requestId: req.requestId }),
    info: (message: string, meta: any = {}) => 
      log.info(message, { ...meta, requestId: req.requestId }),
    http: (message: string, meta: any = {}) => 
      log.http(message, { ...meta, requestId: req.requestId }),
    verbose: (message: string, meta: any = {}) => 
      log.verbose(message, { ...meta, requestId: req.requestId }),
    debug: (message: string, meta: any = {}) => 
      log.debug(message, { ...meta, requestId: req.requestId }),
    
    // Métodos específicos del negocio
    success: (message: string, meta: any = {}) => 
      log.success(message, { ...meta, requestId: req.requestId }),
    webhook: (message: string, meta: any = {}) => 
      log.webhook(message, { ...meta, requestId: req.requestId }),
    auth: (message: string, meta: any = {}) => 
      log.auth(message, { ...meta, requestId: req.requestId }),
    payment: (message: string, meta: any = {}) => 
      log.payment(message, { ...meta, requestId: req.requestId }),
    order: (message: string, meta: any = {}) => 
      log.order(message, { ...meta, requestId: req.requestId }),
    email: (message: string, meta: any = {}) => 
      log.email(message, { ...meta, requestId: req.requestId }),
    
    raw: log.raw,
    webhookRaw: log.webhookRaw
  };

  next();
};

// Middleware para logging de HTTP requests (reemplaza Morgan)
export const httpLogger = (req: Request, res: Response, next: NextFunction) => {
  const startTime = Date.now();
  const originalSend = res.send;

  // Override del método send para capturar la respuesta
  res.send = function(body: any) {
    const responseTime = Date.now() - startTime;
    const contentLength = Buffer.byteLength(body || '', 'utf8');
    
    // Determinar el nivel de log basado en el status code
    let logLevel: 'error' | 'warn' | 'info' | 'http' = 'http';
    let emoji = '🌐';
    
    if (res.statusCode >= 500) {
      logLevel = 'error';
      emoji = '🚨';
    } else if (res.statusCode >= 400) {
      logLevel = 'warn'; 
      emoji = '⚠️';
    } else if (res.statusCode >= 300) {
      logLevel = 'info';
      emoji = '🔄';
    } else {
      emoji = '✅';
    }

    // Extraer información del usuario si está disponible
    const user = (req as any).user;
    const userId = user?.id || null;
    const isAdmin = user?.isAdmin || false;

    // Log del request HTTP
    log[logLevel](`${req.method} ${req.originalUrl}`, {
      emoji,
      module: 'http',
      action: 'HTTP_REQUEST',
      requestId: req.requestId,
      method: req.method,
      url: req.originalUrl,
      statusCode: res.statusCode,
      responseTime: `${responseTime}ms`,
      contentLength: `${contentLength}B`,
      userAgent: req.get('User-Agent'),
      ip: req.ip || req.connection.remoteAddress,
      userId,
      isAdmin,
      // Solo incluir query params si existen
      ...(Object.keys(req.query).length > 0 && { queryParams: req.query }),
      // Solo incluir referrer si existe
      ...(req.get('Referer') && { referer: req.get('Referer') })
    });

    // Llamar al método original
    return originalSend.call(this, body);
  };

  next();
};

// Middleware para logging de errores mejorado
export const errorLogger = (error: any, req: Request, res: Response, next: NextFunction) => {
  const responseTime = req.startTime ? Date.now() - req.startTime : 0;
  
  // Extraer información del usuario si está disponible
  const user = (req as any).user;
  
  log.error('Request error occurred', {
    emoji: '💥',
    module: 'error',
    action: 'REQUEST_ERROR',
    requestId: req.requestId,
    error: error.message,
    stack: error.stack,
    statusCode: error.statusCode || 500,
    method: req.method,
    url: req.originalUrl,
    responseTime: `${responseTime}ms`,
    userId: user?.id || null,
    userAgent: req.get('User-Agent'),
    ip: req.ip || req.connection.remoteAddress,
    // Solo incluir body si no es muy grande
    ...(req.body && JSON.stringify(req.body).length < 1000 && { requestBody: req.body })
  });

  next(error);
};

// Middleware específico para webhooks (logging más detallado)
export const webhookLogger = (req: Request, res: Response, next: NextFunction) => {
  const startTime = Date.now();
  
  // Log del webhook entrante
  log.webhook('Webhook received', {
    action: 'WEBHOOK_RECEIVED',
    requestId: req.requestId,
    source: 'mercadopago',
    headers: {
      'x-signature': req.get('x-signature'),
      'content-type': req.get('content-type'),
      'user-agent': req.get('user-agent')
    },
    body: req.body,
    query: req.query
  });

  // Override de res.send para el webhook
  const originalSend = res.send;
  res.send = function(body: any) {
    const responseTime = Date.now() - startTime;
    
    log.webhook('Webhook response sent', {
      action: 'WEBHOOK_RESPONSE',
      requestId: req.requestId,
      statusCode: res.statusCode,
      responseTime: `${responseTime}ms`,
      responseBody: body
    });

    return originalSend.call(this, body);
  };

  next();
};

// Función helper para crear loggers específicos de módulo
export const createModuleLogger = (moduleName: string) => ({
  error: (message: string, meta: any = {}) => 
    log.error(message, { ...meta, module: moduleName }),
  warn: (message: string, meta: any = {}) => 
    log.warn(message, { ...meta, module: moduleName }),
  info: (message: string, meta: any = {}) => 
    log.info(message, { ...meta, module: moduleName }),
  success: (message: string, meta: any = {}) => 
    log.success(message, { ...meta, module: moduleName }),
  debug: (message: string, meta: any = {}) => 
    log.debug(message, { ...meta, module: moduleName })
});

export default {
  addRequestContext,
  httpLogger,
  errorLogger,
  webhookLogger,
  createModuleLogger
};
