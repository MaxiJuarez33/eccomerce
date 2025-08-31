import { Request, Response } from 'express';
import { log } from '../config/logger';

/**
 * Test controller for Winston logging system
 * REMOVE THIS IN PRODUCTION - Only for testing email alerts
 */
export class LogTestController {
    /**
   * Test all log levels
   */
  static async testLogLevels(req: Request, res: Response) {
    try {
      const testId = Date.now().toString();
      
      // Test all standard levels
      log.debug('Debug test message', { testId, level: 'debug' });
      log.verbose('Verbose test message', { testId, level: 'verbose' });
      log.http('HTTP test message', { testId, level: 'http' });
      log.info('Info test message', { testId, level: 'info' });
      log.warn('Warning test message', { testId, level: 'warn' });
      log.error('Error test message', { testId, level: 'error' });
      log.fatal('Fatal test message', { testId, level: 'fatal' });
      
      // Test business methods
      log.success('Success test message', { testId });
      log.auth('Authentication test', { testId, userId: 'test-user' });
      log.payment('Payment test', { testId, amount: 100 });
      log.order('Order test', { testId, orderId: 'test-order' });
      log.email('Email test', { testId, to: 'test@example.com' });
      
      res.json({
        success: true,
        message: 'All log levels tested',
        testId,
        note: 'Check logs files and console output. Error and fatal levels should trigger email alerts in production.'
      });
      
    } catch (error) {
      log.error('Error in log test', error);
      res.status(500).json({
        success: false,
        message: 'Error testing logs',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
    /**
   * Test critical error logging (will send email in production)
   */
  static async testCriticalError(req: Request, res: Response) {
    try {
      const testError = new Error('This is a test critical error for email alerting');
      testError.name = 'TestCriticalError';
      (testError as any).code = 'TEST_CRITICAL';
      (testError as any).status = 500;
        // This should trigger an email alert in production
      log.critical('Critical system failure detected during testing', testError, {
        userId: req.user?.id || 'anonymous',
        requestId: req.requestId,
        operation: 'test-critical-logging',
        context: {
          userAgent: req.get('User-Agent'),
          ip: req.ip,
          method: req.method,
          path: req.path
        }
      });
      
      res.json({
        success: true,
        message: 'Critical error logged successfully',
        note: process.env.NODE_ENV === 'production' 
          ? 'An email alert should be sent to juarezmaxi8@gmail.com' 
          : 'Email alerts only work in production environment'
      });
      
    } catch (error) {
      log.error('Error testing critical logging', error);
      res.status(500).json({
        success: false,
        message: 'Error testing critical logging',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
    /**
   * Test error with custom context
   */
  static async testErrorWithContext(req: Request, res: Response) {
    try {
      // Simulate a database error
      const dbError = new Error('Connection timeout to database');
      dbError.name = 'DatabaseConnectionError';
      (dbError as any).code = 'ECONNRESET';
      (dbError as any).status = 503;
        log.error('Database connection failed', {
        error: dbError,
        operation: 'test-db-connection',
        userId: req.user?.id || 'anonymous',
        requestId: req.requestId,
        database: 'supabase',
        host: 'db.example.com',
        port: 5432,
        timestamp: new Date().toISOString()
      });
      
      res.json({
        success: true,
        message: 'Error with context logged successfully',
        note: 'This should trigger an email alert in production'
      });
      
    } catch (error) {
      log.error('Error in context test', error);
      res.status(500).json({
        success: false,
        message: 'Error testing context logging',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
}
