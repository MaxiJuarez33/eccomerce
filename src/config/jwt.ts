import * as jwt from "jsonwebtoken";
import * as dotenv from "dotenv";

dotenv.config();

export interface JWTPayload {
  id: number;
  email: string;
  isAdmin: boolean;
}

export const JWT_SECRET =
  process.env.JWT_SECRET ||
  "MDAxZTVhZDQtYzM1NS00YjRjLWE0MjgtZTYyNTQ5OTZlMDk4NjM4ODM3MjE5MTU3MjUzMjY2";
export const JWT_EXPIRE = process.env.JWT_EXPIRE || "7d";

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
    if (error instanceof jwt.JsonWebTokenError) {
      throw new Error(`Invalid token: ${error.message}`);
    }
    if (error instanceof jwt.TokenExpiredError) {
      throw new Error('Token expired');
    }
    if (error instanceof jwt.NotBeforeError) {
      throw new Error('Token not active');
    }
    throw new Error("Invalid token");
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
