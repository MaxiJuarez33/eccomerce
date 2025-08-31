import "reflect-metadata";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import compression from "compression";
import dotenv from "dotenv";
import { config, log, featureFlags } from './config';
import { requestIdMiddleware, addRequestContext, httpLogger, errorLogger, cacheInfoMiddleware, performanceLogger } from './middleware';
import path from "path";
import { metricsMiddleware, metrics, registerPrometheusRoute } from './metrics/metrics';
import swaggerUi from 'swagger-ui-express';
import openapiSpec from './docs/openapi';

// Winston logging now via barrel

// Import routes
import authRoutes from "./routes/auth.routes";
import productRoutes from "./routes/product.routes";
import categoryRoutes from "./routes/category.routes";
import cartRoutes from "./routes/cart.routes";
import wishlistRoutes from "./routes/wishlist.routes";
import orderRoutes from "./routes/order.routes";
import addressRoutes from "./routes/address.routes";
import paymentRoutes from "./routes/payment.routes";
import imageManagementRoutes from "./routes/image-management.routes";
import contactRoutes from "./routes/contact.routes";
import adminRoutes from "./routes/admin.routes";
import shippingRoutes from "./routes/shipping.routes";
import logTestRoutes from "./routes/log-test.routes";

// Import middleware
import { errorHandler, notFound } from "./middleware";
import { CacheService } from "./services";

// Load environment variables (already loaded in env.ts, kept for legacy compatibility)
dotenv.config();

// Create Express app
const app = express();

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
    if (req.headers['x-no-compression']) {
      return false;
    }
    return compression.filter(req, res);
  },
  level: 6, // Buen balance entre compresión y CPU
  threshold: 1024 // Solo comprimir respuestas > 1KB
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

app.use('/api/', apiLimiter);
app.use('/api/products', productsLimiter);
app.use('/api/auth/login', authStrictLimiter);
app.use('/api/auth/register', authStrictLimiter);
app.use('/api/auth', authLimiter);
app.use('/api/payments/webhook', webhookLimiter);

// Deshabilitar ETag para evitar problemas de cache 304
app.set('etag', false);

// Trust proxy for rate limiting
app.set("trust proxy", 1);

// Health check endpoint para Railway (moved to after cors configuration)

// PRIMERO: Body parsing middleware (mover arriba antes de cualquier ruta o middleware que use req.body)
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Winston logging middleware (reemplaza Morgan)
app.use(addRequestContext);
app.use(httpLogger);

// Logging adicional en desarrollo
if (process.env.NODE_ENV === "development") {
  // Mantener diagnóstico adicional solo en desarrollo
  app.use((req, res, next) => {
    log.debug("Request details", {
      module: "app",
      method: req.method,
      path: req.path,
      headers: req.headers,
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
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
    }
  },
  crossOriginOpenerPolicy: { policy: 'same-origin' },
  crossOriginResourcePolicy: { policy: 'same-origin' }
}));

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

// Serve static files (images)
app.use('/images', express.static(path.join(__dirname, '../public/images')));

// Serve admin tools directory
app.use('/admin-tools', express.static(path.join(__dirname, '../public/admin-tools')));

if (featureFlags.adminPanels) {
  // Serve admin panels
  app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/admin.html'));
  });
  app.get('/admin/legacy', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/admin-tools/admin-legacy.html'));
  });
  app.get('/admin/images', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/image-manager.html'));
  });
  app.get('/admin/test-products', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/admin-tools/test-product-stock-management-api.html'));
  });
  app.get('/admin/test-images', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/admin-tools/test-image-management-api-v2.html'));
  });
}

// Health check endpoint para Railway
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    message: "Server is running",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// Status endpoint avanzado
app.get('/status', (req, res) => {
  res.status(200).json(metrics.snapshot());
});

// Prometheus metrics endpoint (plain text) - lightweight and safe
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

// Handle MercadoPago webhook
import { mercadopagoWebhookMiddleware } from "./middleware/mercadopago-webhook.middleware";
import { handleMercadoPagoWebhook } from "./controllers/payment/webhook.controller";
import { asyncHandler } from "./middleware/error.middleware";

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
app.use("/api/products", productRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/addresses", addressRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/images", imageManagementRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/admin/shipping", shippingRoutes);
app.use("/api/test/logs", logTestRoutes); // TEST ROUTES - REMOVE IN PRODUCTION

// 404 handler
app.use(notFound);

// Winston error logging (before error handler)
app.use(errorLogger);

// Error handling middleware (should be last)
app.use(errorHandler);

export { app };
export default app;
