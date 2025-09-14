import { Router } from 'express';

import { LogTestController } from '../controllers/log-test.controller';
import { addRequestContext } from '../middleware/winston.middleware';

const router = Router();

// IMPORTANT: These routes should be REMOVED in production
// They are only for testing the Winston logging system and email alerts

// Apply request context middleware
router.use(addRequestContext);

/**
 * GET /api/test/logs/levels
 * Test all log levels
 */
router.get('/levels', (req, res) => LogTestController.testLogLevels(req, res));

/**
 * POST /api/test/logs/critical
 * Test critical error logging (triggers email in production)
 */
router.post('/critical', (req, res) => LogTestController.testCriticalError(req, res));

/**
 * POST /api/test/logs/error-context
 * Test error logging with detailed context
 */
router.post('/error-context', (req, res) => LogTestController.testErrorWithContext(req, res));

export default router;
