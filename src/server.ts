import app from './app';
import { initializeDatabases, testDatabaseConnection, closeDatabases } from './config/database-new';
import dotenv from 'dotenv';
import { log } from './config/logger';

// Load environment variables
dotenv.config();

const PORT = process.env.PORT || 3000;

async function startServer() {
  try {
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

    // Start the server
    app.listen(PORT, () => {
      log.info('Server started', { module: 'server', port: PORT, env: process.env.NODE_ENV || 'development' });
      log.info('Health endpoint available', { module: 'server', url: `/health` });
      if (process.env.NODE_ENV === 'development') {
        log.info('API Base URL', { module: 'server', url: `/api` });
      }
    });
  } catch (error) {
    log.error('Failed to start server', { error, module: 'server' });
    process.exit(1);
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
process.on('SIGTERM', async () => {
  log.info('SIGTERM signal received: closing HTTP server', { module: 'process' });
  await closeDatabases();
  process.exit(0);
});

process.on('SIGINT', async () => {
  log.info('SIGINT signal received: closing HTTP server', { module: 'process' });
  await closeDatabases();
  process.exit(0);
});

// Start the server
startServer();