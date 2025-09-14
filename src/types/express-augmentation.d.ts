import type { log } from '../config';

// Express Request augmentation kept in a dedicated ambient declaration file
// to avoid triggering @typescript-eslint/no-namespace via inline declare block.
declare global {
  namespace Express {
    interface Request {
      requestId?: string;
      startTime?: number;
      logger?: typeof log;
    }
  }
}

export {};