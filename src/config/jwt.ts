import * as jwt from "jsonwebtoken";
import { config } from './env';

export interface JWTPayload {
  id: number;
  email: string;
  isAdmin: boolean;
}

export const JWT_SECRET = config.jwt.secret; // Fail-fast validated in env.ts
export const JWT_EXPIRE = config.jwt.expiresIn;

// Generate JWT token
export function generateToken(payload: JWTPayload): string {
  const secret = JWT_SECRET as string;
  return jwt.sign(payload, secret, {
    expiresIn: JWT_EXPIRE,
  });
}

// Verify JWT token
export function verifyToken(token: string): JWTPayload {
  try {
  const secret = JWT_SECRET as string;
  const decoded = jwt.verify(token, secret) as JWTPayload;
    return decoded;
  } catch (error) {
  // Re-throw preserving original name for middleware mapping
  throw error;
  }
}

// Extract token from Authorization header
export function extractTokenFromHeader(
  authHeader: string | undefined
): string | null {
  if (!authHeader) return null;

  const parts = authHeader.split(" ");

  if (parts.length !== 2 || parts[0] !== "Bearer") {
    return null;
  }

  return parts[1];
}

export default {
  generateToken,
  verifyToken,
  extractTokenFromHeader,
  JWT_SECRET,
  JWT_EXPIRE,
};
