import * as jwt from "jsonwebtoken";

import { config } from './env';

export interface JWTPayload {
  id: number;
  email: string;
  isAdmin: boolean;
}

export interface RefreshPayload {
  sub: number;
  ver: number; // token_version
  type: 'refresh';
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
  const secret = JWT_SECRET as string;
  const decoded = jwt.verify(token, secret) as JWTPayload;
  return decoded;
}

export function generateRefreshToken(userId: number, version: number, refreshSecret: string, days: number): string {
  const payload: RefreshPayload = { sub: userId, ver: version, type: 'refresh' };
  return jwt.sign(payload, refreshSecret, { expiresIn: `${days}d` });
}

export function verifyRefreshToken(token: string, refreshSecret: string): RefreshPayload {
  const decoded = jwt.verify(token, refreshSecret);
  if (typeof decoded !== 'object' || decoded === null) throw new Error('Invalid refresh token');
  const cast = decoded as any;
  if (cast.type !== 'refresh' || typeof cast.sub !== 'number' || typeof cast.ver !== 'number') {
    throw new Error('Invalid refresh token structure');
  }
  return { sub: cast.sub, ver: cast.ver, type: 'refresh' };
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
  generateRefreshToken,
  verifyRefreshToken,
  extractTokenFromHeader,
  JWT_SECRET,
  JWT_EXPIRE,
};
