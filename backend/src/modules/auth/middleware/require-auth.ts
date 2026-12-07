
import type { Request, Response, NextFunction } from "express";
import { jwtVerify, errors as joseErrors } from "jose";

import { prisma } from "../../../config/database.js";

// ==========================================
// JWT CONFIGURATION
// ==========================================

const JWT_SECRET = process.env.AUTH_ACCESS_TOKEN_SECRET;

if (!JWT_SECRET || JWT_SECRET.length < 40) {
  throw new Error("A valid AUTH_ACCESS_TOKEN_SECRET is required.");
}

const JWT_KEY = new TextEncoder().encode(JWT_SECRET);

const JWT_ISSUER = process.env.AUTH_ISSUER || "finpulse-ai";

const JWT_AUDIENCE =
  process.env.AUTH_AUDIENCE || "finpulse-ai-users";

// ==========================================
// AUTHENTICATED USER CONTEXT
// ==========================================

export interface AuthContext {
  userId: string;
  sessionId: string;
}

// ==========================================
// AUTHENTICATION MIDDLEWARE
// ==========================================

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const authorization = req.headers.authorization;

  if (!authorization || !authorization.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Authentication is required.",
    });
  }

  const accessToken = authorization.slice(7).trim();

  if (!accessToken) {
    return res.status(401).json({
      success: false,
      message: "Invalid authentication token.",
    });
  }

  // ========================================
  // VERIFY JWT
  // ========================================

  let userId: string;
  let sessionId: string;

  try {
    const { payload } = await jwtVerify(accessToken, JWT_KEY, {
      algorithms: ["HS256"],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });

    if (
      typeof payload.sub !== "string" ||
      typeof payload.sid !== "string"
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
    }

    userId = payload.sub;
    sessionId = payload.sid;
  } catch (error) {
    // Invalid, expired or incorrectly signed JWT.
    if (error instanceof joseErrors.JOSEError) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired authentication token.",
      });
    }

    // Unexpected errors should reach the central error handler.
    return next(error);
  }

  // ========================================
  // VERIFY DATABASE SESSION
  // ========================================

  try {
    const session = await prisma.session.findUnique({
      where: {
        id: sessionId,
      },
      select: {
        id: true,
        userId: true,
        expiresAt: true,
        revokedAt: true,
        user: {
          select: {
            isActive: true,
          },
        },
      },
    });

    if (
      !session ||
      session.userId !== userId ||
      session.revokedAt !== null ||
      session.expiresAt <= new Date() ||
      !session.user.isActive
    ) {
      return res.status(401).json({
        success: false,
        message: "Your session is invalid or expired. Please log in again.",
      });
    }

    res.locals.auth = {
      userId,
      sessionId,
    } satisfies AuthContext;

    return next();
  } catch (error) {
    // Database and unexpected server errors must not be
    // incorrectly reported as invalid authentication.
    return next(error);
  }
}
