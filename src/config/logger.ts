import * as winston from 'winston';
import * as DailyRotateFile from 'winston-daily-rotate-file';
import * as path from 'path';
import { EmailTransport } from './email-transport';
import { EmailServiceConfig } from '../services/email/interfaces';

// Determinar el entorno
const isDevelopment = process.env.NODE_ENV !== 'production';
const isProduction = process.env.NODE_ENV === 'production';

// Niveles de logging personalizados con colores
const logLevels = {
  fatal: 0,
  error: 1,
  warn: 2,
  info: 3,
  http: 4,
  verbose: 5,
  debug: 6
};

const logColors = {
  fatal: 'magenta',
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  verbose: 'cyan',
  debug: 'blue'
};

// Configurar colores
winston.addColors(logColors);

// Formato para desarrollo (legible con emojis)
const developmentFormat = winston.format.combine(
  winston.format.timestamp({ format: 'HH:mm:ss' }),
  winston.format.colorize({ all: true }),
  winston.format.printf(({ timestamp, level, message, emoji, module, action, ...meta }) => {
    const emojiStr = emoji ? `${emoji} ` : '';
    const moduleStr = module ? `[${module}] ` : '';
    const actionStr = action ? `(${action}) ` : '';
    const metaStr = Object.keys(meta).length > 0 ? `\n${JSON.stringify(meta, null, 2)}` : '';
    
    return `${timestamp} ${level}: ${emojiStr}${moduleStr}${actionStr}${message}${metaStr}`;
  })
);

// Formato para producción (JSON estructurado)
const productionFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

// Crear directorio de logs si no existe
const logsDir = path.join(process.cwd(), 'logs');

// Configuración de rotación diaria
const fileRotateTransport = (filename: string, level?: string) => new (DailyRotateFile as any)({
  filename: path.join(logsDir, `${filename}-%DATE%.log`),
  datePattern: 'YYYY-MM-DD',
  maxSize: '10m', // 10 MB por archivo
  maxFiles: '7d', // Mantener 7 días
  level: level,
  format: isProduction ? productionFormat : winston.format.combine(
    winston.format.timestamp(),
    winston.format.uncolorize(),
    winston.format.printf(({ timestamp, level, message, emoji, module, action, ...meta }) => {
      const emojiStr = emoji ? `${emoji} ` : '';
      const moduleStr = module ? `[${module}] ` : '';
      const actionStr = action ? `(${action}) ` : '';
      const metaStr = Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : '';
      
      return `${timestamp} ${level.toUpperCase()}: ${emojiStr}${moduleStr}${actionStr}${message}${metaStr}`;
    })
  )
});

// Configurar transports
const transports: winston.transport[] = [
  // Console (siempre activo - Railway captura estos logs)
  new winston.transports.Console({
    level: isDevelopment ? 'debug' : 'info', // Más logs en console para Railway
    format: isDevelopment ? developmentFormat : productionFormat
  })
];

// Solo agregar archivos de log en desarrollo (no en Railway)
if (isDevelopment) {
  transports.push(
    // Archivo para todos los logs (solo desarrollo)
    fileRotateTransport('combined'),
    // Archivo solo para errores y warnings (solo desarrollo)
    fileRotateTransport('error', 'warn'),
    // Archivo específico para HTTP requests (solo desarrollo)
    fileRotateTransport('http', 'http'),
    // Archivo específico para aplicación general (solo desarrollo)
    fileRotateTransport('app', 'info')
  );
}

// Agregar transporte de email para logs críticos si está configurado (TEMPORALMENTE DESACTIVADO PARA TESTING)
if (false && process.env.RESEND_API_KEY && process.env.NODE_ENV === 'production') {const emailConfig: EmailServiceConfig = {
    provider: 'resend',
    apiKey: process.env.RESEND_API_KEY,
    fromEmail: process.env.FROM_EMAIL || 'no-reply@cezeta.com',
    fromName: process.env.FROM_NAME || 'Cezeta Backend',
    environment: (process.env.NODE_ENV as 'development' | 'production' | 'test') || 'production',
    enableLogging: false // Evitar logging recursivo
  };
  const emailTransport = new EmailTransport({
    emailConfig,
    to: 'juarezmaxi8@gmail.com',
    levels: ['error', 'fatal'], // Errores críticos y fatales
    throttleMs: 5 * 60 * 1000, // 5 minutos entre emails del mismo tipo
    subject: '🚨 Critical Error Alert - Cezeta Backend'
  });

  // Manejar errores del transporte de email para evitar loops
  emailTransport.on('error', (error) => {
    console.error('Email transport error:', error.message);
  });

  transports.push(emailTransport);
}

// Crear el logger principal
const logger = winston.createLogger({
  levels: logLevels,
  level: isDevelopment ? 'debug' : 'info',
  transports,
  // No salir del proceso en errores
  exitOnError: false,  // Manejar excepciones no capturadas
  exceptionHandlers: isDevelopment ? [
    new winston.transports.File({ 
      filename: path.join(logsDir, 'exceptions.log') 
    })
  ] : [
    new winston.transports.Console({ format: productionFormat })
  ],
  // Manejar promesas rechazadas  
  rejectionHandlers: isDevelopment ? [
    new winston.transports.File({ 
      filename: path.join(logsDir, 'rejections.log') 
    })
  ] : [
    new winston.transports.Console({ format: productionFormat })
  ]
});

// Logger específico para webhooks (MercadoPago)
const webhookLogger = winston.createLogger({
  levels: logLevels,
  level: 'info',
  transports: isDevelopment ? [
    fileRotateTransport('webhook'),
    new winston.transports.Console({
      level: 'debug',
      format: developmentFormat
    })
  ] : [
    new winston.transports.Console({
      level: 'info',
      format: productionFormat
    })
  ]
});

// Métodos de conveniencia que mantienen la sintaxis actual con emojis
const createLoggerMethod = (level: string, defaultEmoji?: string) => 
  (message: string, meta: any = {}) => {
    // Si meta es un Error, extraer información útil
    if (meta instanceof Error) {
      meta = {
        error: meta.message,
        stack: meta.stack,
        name: meta.name
      };
    }

    // Agregar emoji por defecto si no se proporciona
    if (defaultEmoji && !meta.emoji) {
      meta.emoji = defaultEmoji;
    }

    logger.log(level, message, meta);
  };

// Exportar logger con métodos de conveniencia
export const log = {
  // Métodos estándar
  fatal: createLoggerMethod('fatal', '💀'),
  error: createLoggerMethod('error', '❌'),
  warn: createLoggerMethod('warn', '⚠️'),
  info: createLoggerMethod('info', '📋'),
  http: createLoggerMethod('http', '🌐'),
  verbose: createLoggerMethod('verbose', '📝'),
  debug: createLoggerMethod('debug', '🐛'),

  // Métodos específicos del negocio
  success: (message: string, meta: any = {}) => 
    logger.info(message, { ...meta, emoji: '✅' }),
  
  webhook: (message: string, meta: any = {}) => 
    webhookLogger.info(message, { ...meta, emoji: '🔔', module: 'webhook' }),
  
  auth: (message: string, meta: any = {}) => 
    logger.info(message, { ...meta, emoji: '🔐', module: 'auth' }),
  
  payment: (message: string, meta: any = {}) => 
    logger.info(message, { ...meta, emoji: '💳', module: 'payment' }),
  
  order: (message: string, meta: any = {}) => 
    logger.info(message, { ...meta, emoji: '🛍️', module: 'order' }),

  email: (message: string, meta: any = {}) => 
    logger.info(message, { ...meta, emoji: '📧', module: 'email' }),
  // Método para errores críticos que requieren atención inmediata
  critical: (message: string, error?: Error, meta: any = {}) => {
    const logData = {
      ...meta,
      emoji: '🚨',
      operation: meta.operation || 'critical',
      error: error ? {
        name: error.name,
        message: error.message,
        stack: error.stack,
        ...((error as any).code && { code: (error as any).code }),
        ...((error as any).status && { status: (error as any).status })
      } : undefined
    };
    logger.log('fatal', message, logData);
  },

  // Logger raw para casos especiales
  raw: logger,
  webhookRaw: webhookLogger
};

// Configurar nivel de log desde variables de entorno
if (process.env.LOG_LEVEL) {
  logger.level = process.env.LOG_LEVEL;
}

// Log de inicialización
logger.info('Winston logger initialized', {
  emoji: '🚀',
  module: 'logger',
  environment: process.env.NODE_ENV || 'development',
  level: logger.level,
  transports: transports.length
});

export default log;
