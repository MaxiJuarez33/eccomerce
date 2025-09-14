import 'reflect-metadata';

// Third-party libs
import dotenv from 'dotenv';
import express, { json, urlencoded } from 'express';
import compression, { filter as compressionFilter } from 'compression';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';

import { config, log, featureFlags } from './config';
import openapiSpec from './docs/openapi';
import { metricsMiddleware, metrics, registerPrometheusRoute } from './metrics/metrics';
import { 
  requestIdMiddleware,
  addRequestContext,
  httpLogger,
  errorLogger,
  cacheInfoMiddleware,
  performanceLogger,
  errorHandler,
  notFound,
  mercadopagoWebhookMiddleware,
  asyncHandler
} from './middleware';
import { handleMercadoPagoWebhook } from './controllers/payment/webhook.controller';

// Winston logging now via barrel

// Import routes
import addressRoutes from './routes/address.routes';
import adminRoutes from './routes/admin.routes';
import authRoutes from './routes/auth.routes';
import cartRoutes from './routes/cart.routes';
import categoryRoutes from './routes/category.routes';
import contactRoutes from './routes/contact.routes';
import imageManagementRoutes from './routes/image-management.routes';
import orderRoutes from './routes/order.routes';
import paymentRoutes from './routes/payment.routes';
import paymentAbstractRoutes from './routes/payment-abstract.routes';
import productRoutes from './routes/product.routes';
import shippingRoutes from './routes/shipping.routes';
import wishlistRoutes from './routes/wishlist.routes';

// Import middleware

// Load environment variables (already loaded in env.ts, kept for legacy compatibility)
dotenv.config();

// Create Express app
const app = express();
app.disable('x-powered-by');

// ===============================================
// OPTIMIZACIONES ANTI-429 Y PERFORMANCE
// ===============================================

// 0. Request ID & Performance monitoring middleware (debe ir temprano)
app.use(requestIdMiddleware);
app.use(metricsMiddleware);
// 0b. Performance
app.use(performanceLogger);

// 1. Compresión GZIP para reducir tamaño de respuestas
app.use(compression({
  filter: (req: express.Request, res: express.Response) => {
    if (req.headers['x-no-compression']) return false;
    return compressionFilter(req, res);
  },
  level: 6,
  threshold: 1024
}));

// 2. Rate Limiting especializado
const commonRateOptions = { standardHeaders: true, legacyHeaders: false } as const;
const apiLimiter = rateLimit({
  windowMs: 60_000,
  max: 100,
  message: { error: 'Too many requests. Try again in 60s', retryAfter: 60 },
  skip: req => req.path.includes('/health') || req.path.includes('/status'),
  ...commonRateOptions
});
const productsLimiter = rateLimit({
  windowMs: 60_000,
  max: 40,
  message: { error: 'Too many product requests. Slow down.', retryAfter: 60 },
  ...commonRateOptions
});
const authLimiter = rateLimit({
  windowMs: 15 * 60_000,
  max: 20,
  message: { error: 'Too many auth attempts. Try later.', retryAfter: 900 },
  ...commonRateOptions
});
const authStrictLimiter = rateLimit({
  windowMs: 60_000,
  max: 5,
  message: { error: 'Too many rapid auth attempts. Wait 1 minute.', retryAfter: 60 },
  ...commonRateOptions
});
const webhookLimiter = rateLimit({
  windowMs: 60_000,
  max: 60,
  message: { error: 'Webhook rate exceeded', retryAfter: 60 },
  ...commonRateOptions
});
// Newly added configurable limiters
const contactLimiter = rateLimit({
  windowMs: config.rateLimits.contact.windowMs,
  max: config.rateLimits.contact.max,
  message: { error: 'Too many contact requests. Please slow down.' },
  ...commonRateOptions
});
const cartLimiter = rateLimit({
  windowMs: config.rateLimits.cart.windowMs,
  max: config.rateLimits.cart.max,
  message: { error: 'Too many cart operations. Try again later.' },
  ...commonRateOptions
});

app.use('/api/', apiLimiter);
app.use('/api/products', productsLimiter);
app.use('/api/auth/login', authStrictLimiter);
app.use('/api/auth/register', authStrictLimiter);
app.use('/api/auth', authLimiter);
app.use('/api/payments/webhook', webhookLimiter);
app.use('/api/contact', contactLimiter);
app.use('/api/cart', cartLimiter);

// Deshabilitar ETag para evitar problemas de cache 304
app.set('etag', false);

// Trust proxy for rate limiting
app.set("trust proxy", 1);

// Health check endpoint para Railway (moved to after cors configuration)

// PRIMERO: Body parsing middleware (mover arriba antes de cualquier ruta o middleware que use req.body)
app.use(json({ limit: '10mb' }));
app.use(urlencoded({ extended: true, limit: '10mb' }));

// Payload sanitizer (prototype pollution / dangerous keys)
const stripDangerousKeys = (value: any): any => {
  if (Array.isArray(value)) return value.map(stripDangerousKeys);
  if (value && typeof value === 'object') {
    const dangerous = ['__proto__', 'prototype', 'constructor'];
    for (const k of dangerous) {
      if (Object.prototype.hasOwnProperty.call(value, k)) delete (value as any)[k];
    }
    for (const key of Object.keys(value)) {
      (value as any)[key] = stripDangerousKeys((value as any)[key]);
    }
  }
  return value;
};
app.use((req, _res, next) => {
  if (req.body) req.body = stripDangerousKeys(req.body);
  if (req.query) {
    // Express 5 request.query is a getter-only property; mutate object in-place
    stripDangerousKeys(req.query as any);
  }
  next();
});

// Winston logging middleware (reemplaza Morgan)
app.use(addRequestContext);
app.use(httpLogger);

// Logging adicional en desarrollo
if (process.env.NODE_ENV === "development") {
  // Mantener diagnóstico adicional solo en desarrollo
  app.use((req, res, next) => {
    const authHeader = req.headers["authorization"];
    const redactToken = (raw: string) => {
      if (raw.length < 10) return '<token:redacted>';
      return `${raw.slice(0,4)}...${raw.slice(-4)}`;
    };
    const redactedAuth = authHeader && typeof authHeader === 'string'
      ? authHeader.split(' ').map((p,i)=> i===1 ? redactToken(p) : p).join(' ')
      : undefined;
    log.debug("Request details", {
      module: "app",
      method: req.method,
      path: req.path,
      headers: req.headers,
      authorization: redactedAuth,
      contentType: req.headers["content-type"],
      body: req.body
    });
    next();
  });
}

// Security middleware - CSP adjustable via feature flag
const relaxed = featureFlags.relaxedCsp;
  app.use(helmet({
  contentSecurityPolicy: relaxed ? undefined : {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
      fontSrc: ["'self'", 'data:'],
      connectSrc: ["'self'"],
      frameAncestors: ["'none'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      upgradeInsecureRequests: [],
    }
  },
  referrerPolicy: { policy: 'same-origin' },
  crossOriginOpenerPolicy: { policy: 'same-origin' },
  crossOriginResourcePolicy: { policy: 'same-origin' }
}));

// Permissions-Policy header (restrictive by default)
if (!config.permissionsPolicy.disabled) {
  app.use((_, res, next) => {
    res.setHeader('Permissions-Policy', [
      'camera=()',
      'microphone=()',
      'geolocation=()',
      'payment=()',
      'usb=()'
    ].join(', '));
    next();
  });
}

// Optional JSON Content-Type enforcement
if (config.enforcement.jsonContentType) {
  const enforceJson: express.RequestHandler = (req, res, next) => {
    const methods = ['POST','PUT','PATCH'];
    if (methods.includes(req.method) && req.path.startsWith('/api/') && !req.is('application/json')) {
      res.status(415).json({ success: false, error: { code: 'UNSUPPORTED_MEDIA_TYPE', message: 'Content-Type must be application/json' } });
      return;
    }
    next();
  };
  app.use(enforceJson);
}

// CORS configuration - whitelist from env
const allowed = config.security.allowedOrigins;
app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true); // Non-browser or same-origin
    if (config.nodeEnv === 'development' && allowed.length === 0) return callback(null, true);
    if (allowed.includes(origin)) return callback(null, true);
    return callback(new Error('CORS_NOT_ALLOWED'));
  },
  credentials: false,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH", "HEAD"],
  allowedHeaders: ["Content-Type","Authorization","Accept","Origin","X-Requested-With","Access-Control-Request-Method","Access-Control-Request-Headers"],
  exposedHeaders: ["Content-Range", "X-Content-Range"],
  maxAge: 86400,
  optionsSuccessStatus: 200
}));

// Health check endpoint para Railway
app.get("/health", (req, res) => {
// HSTS (solo producción y si habilitado)
if (config.hsts.enabled && config.nodeEnv === 'production') {
  app.use(helmet.hsts({ maxAge: 63072000, includeSubDomains: true, preload: false }));
}
  res.status(200).json({
    status: "OK",
    message: "Server is running",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// Status endpoint avanzado
app.get('/status', (req, res) => {
  const snapshot = metrics.snapshot();
  res.status(200).json({ success: true, ...snapshot });
});

// Prometheus metrics endpoint (plain text) - with optional protection
const metricsLimiter = rateLimit({
  windowMs: config.metrics.limiter.windowMs,
  max: config.metrics.limiter.max,
  standardHeaders: true,
  legacyHeaders: false
});
const metricsAllowlist: express.RequestHandler = (req, res, next) => {
  if (config.metrics.allowedIps.length > 0) {
    const forwarded = (req.headers['x-forwarded-for'] as string) || '';
    const candidate = (forwarded.split(',')[0] || req.ip || '').trim();
    if (!config.metrics.allowedIps.includes(candidate)) {
      res.status(403).send('Forbidden');
      return;
    }
  }
  next();
};
app.use('/metrics', metricsAllowlist, metricsLimiter);
registerPrometheusRoute(app, '/metrics');

// OpenAPI specification JSON
app.get('/docs/openapi.json', (req, res) => {
  res.status(200).json(openapiSpec);
});

// Swagger UI (behind feature flag later if needed)
app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapiSpec, {
  explorer: true,
  customCss: '.swagger-ui .topbar { display: none }'
}));

// Test endpoint para verificar el body parsing
app.post("/test-body", (req, res) => {
  log.debug("Test body endpoint", { headers: req.headers, contentType: req.headers["content-type"], body: req.body });

  res.status(200).json({
    success: true,
    message: "Body received successfully",
    receivedBody: req.body,
    contentType: req.headers["content-type"],
  });
});

// Route for MercadoPago webhook
app.post(
  "/api/payments/webhook",
  mercadopagoWebhookMiddleware,
  asyncHandler(handleMercadoPagoWebhook)
);

// Simple middleware to log Supabase API usage
app.use((req, res, next) => {
  const supabaseRoutes = ['/api/auth/register', '/api/auth/login', '/api/auth/me', '/api/products'];
  const isSupabaseRoute = supabaseRoutes.some(route => req.path.startsWith(route));
  if (isSupabaseRoute) {
  log.debug('Supabase direct route accessed', { path: req.path });
  }
  next();
});

// API routes - Agregar middleware de cache info
app.use(cacheInfoMiddleware);
app.use("/api/auth", authRoutes);
// security.txt (well-known)
app.get('/.well-known/security.txt', (req, res) => {
  const lines: string[] = [];
  if (config.securityTxt.contact) lines.push(`Contact: ${config.securityTxt.contact}`);
  if (config.securityTxt.policyUrl) lines.push(`Policy: ${config.securityTxt.policyUrl}`);
  const expires = new Date(Date.now() + 1000*60*60*24*30).toISOString();
  lines.push(`Expires: ${expires}`);
  res.type('text/plain').send(lines.join('\n'));
});
app.use("/api/products", productRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/addresses", addressRoutes);
// Multi-provider abstraction (new)
app.use('/api/payments', paymentAbstractRoutes);
// Legacy MercadoPago direct controller (kept temporarily)
app.use('/api/payments-legacy', paymentRoutes);
app.use("/api/images", imageManagementRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/admin/shipping", shippingRoutes);
// Removed log test routes (were only for internal diagnostics)

// 404 handler
app.use(notFound);

// Winston error logging (before error handler)
app.use(errorLogger);

// Error handling middleware (should be last)
app.use(errorHandler);

export { app };
export default app;
