import dotenv from 'dotenv';

import app from './app';
import { initializeDatabases, testDatabaseConnection, closeDatabases, log } from './config';
import { metrics } from './metrics/metrics';

// Load environment variables
dotenv.config();

const PORT = process.env.PORT || 3000;

async function startServer() {
  try {
    const skipDb = process.env.SKIP_DB_INIT === 'true';
    if (skipDb) {
      log.warn('Skipping database initialization (SKIP_DB_INIT=true)', { module: 'server' });
    } else {
      // Initialize database connections
      log.info('Initializing database connections', { module: 'server' });
      await initializeDatabases();
      // Test database connectivity
      const isHealthy = await testDatabaseConnection();
      if (!isHealthy) {
        log.warn('Database health check failed, continuing', { module: 'server' });
      } else {
        log.success('Database connection successful', { module: 'server' });
      }
    }

    // Start the server
    const server = app.listen(PORT, () => {
      log.info('Server started', { module: 'server', port: PORT, env: process.env.NODE_ENV || 'development' });
      log.info('Health endpoint available', { module: 'server', url: `/health` });
      if (process.env.NODE_ENV === 'development') {
        log.info('API Base URL', { module: 'server', url: `/api` });
      }
    });
    // Graceful shutdown helper
    const shutdown = async (signal: string) => {
      log.info('Shutdown initiated', { module: 'server', signal });
      const timeout = setTimeout(() => {
        log.error('Forced shutdown after timeout', { module: 'server' });
        process.exit(1);
      }, 10_000).unref();
      server.close(async err => {
        if (err) {
          log.error('Error closing HTTP server', { error: err, module: 'server' });
        }
        log.info('Waiting for in-flight requests to drain', { inFlight: (metrics as any)._requestsInFlight });
        await closeDatabases();
        clearTimeout(timeout);
        log.info('Shutdown complete', { module: 'server' });
        process.exit(0);
      });
    };
    process.once('SIGTERM', () => shutdown('SIGTERM'));
    process.once('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    if (process.env.SKIP_DB_INIT === 'true') {
      log.error('Startup encountered error but continuing due to SKIP_DB_INIT', { error, module: 'server' });
      // Start server without DB (already attempted above). If failure occurred before listen, try listening now.
      const server = app.listen(PORT, () => {
        log.info('Server started (DB skipped)', { module: 'server', port: PORT, env: process.env.NODE_ENV || 'development' });
      });
      const shutdown = async (signal: string) => {
        log.info('Shutdown initiated', { module: 'server', signal });
        const timeout = setTimeout(() => {
          log.error('Forced shutdown after timeout', { module: 'server' });
          process.exit(1);
        }, 10_000).unref();
        server.close(async err => {
          if (err) {
            log.error('Error closing HTTP server', { error: err, module: 'server' });
          }
          clearTimeout(timeout);
          log.info('Shutdown complete', { module: 'server' });
          process.exit(0);
        });
      };
      process.once('SIGTERM', () => shutdown('SIGTERM'));
      process.once('SIGINT', () => shutdown('SIGINT'));
    } else {
      log.error('Failed to start server', { error, module: 'server' });
      process.exit(1);
    }
  }
}

// Handle unhandled promise rejections
process.on('unhandledRejection', (err: Error) => {
  log.error('Unhandled Promise Rejection', { error: err, module: 'process' });
  process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (err: Error) => {
  log.error('Uncaught Exception', { error: err, module: 'process' });
  process.exit(1);
});

// Graceful shutdown
// Signal handlers moved into startServer for proper server reference

// Start the server
startServer();