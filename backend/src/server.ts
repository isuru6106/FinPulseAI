
import "dotenv/config";

import express from "express";
import cors from "cors";
import helmet from "helmet";

import { prisma } from "./config/database.js";

// Authentication
import authRouter from "./modules/auth/auth.routes.js";
import { AuthError } from "./modules/auth/services/auth.service.js";

// Portfolio
import portfolioRouter from "./modules/portfolio/portfolio.routes.js";
import { PortfolioError } from "./modules/portfolio/services/portfolio.service.js";

// ==========================================
// APPLICATION CONFIGURATION
// ==========================================

const app = express();

const PORT = Number(process.env.PORT) || 5000;

// ==========================================
// GLOBAL MIDDLEWARE
// ==========================================

app.use(helmet());

app.use(cors());

app.use(express.json({ limit: "1mb" }));

// ==========================================
// ROOT ROUTE
// ==========================================

app.get("/", (_req, res) => {
  return res.status(200).json({
    success: true,
    message: "Welcome to FinPulse AI API",
    version: "1.0.0",
    environment: process.env.NODE_ENV || "development",
  });
});

// ==========================================
// AUTHENTICATION ROUTES
// ==========================================

app.use("/api/v1/auth", authRouter);

// ==========================================
// PORTFOLIO ROUTES
// ==========================================

app.use("/api/v1/portfolios", portfolioRouter);

// ==========================================
// SERVER HEALTH CHECK
// ==========================================

app.get("/health", (_req, res) => {
  return res.status(200).json({
    success: true,
    status: "healthy",
    service: "FinPulse AI Backend",
    timestamp: new Date().toISOString(),
  });
});

// ==========================================
// DATABASE HEALTH CHECK
// ==========================================

app.get("/health/db", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    return res.status(200).json({
      success: true,
      status: "connected",
      database: "PostgreSQL",
      message: "Database connection successful",
    });
  } catch (error) {
    console.error("Database health check failed:", error);

    return res.status(503).json({
      success: false,
      status: "disconnected",
      message: "Database connection failed",
    });
  }
});

// ==========================================
// NOT FOUND HANDLER
// ==========================================

app.use((_req, res) => {
  return res.status(404).json({
    success: false,
    message: "The requested API endpoint was not found.",
  });
});

// ==========================================
// CENTRAL ERROR HANDLER
// ==========================================

app.use(
  (
    error: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error("API error:", error);

    // Authentication errors
    if (error instanceof AuthError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    // Portfolio errors
    if (error instanceof PortfolioError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    // Malformed JSON request
    if (
      error instanceof SyntaxError &&
      "status" in error &&
      error.status === 400
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid JSON request body.",
      });
    }

    // Unexpected errors
    return res.status(500).json({
      success: false,
      message: "An unexpected server error occurred.",
    });
  }
);

// ==========================================
// START SERVER
// ==========================================

const server = app.listen(PORT, () => {
  console.log("--------------------------------------");
  console.log("       FINPULSE AI BACKEND");
  console.log("--------------------------------------");
  console.log(`Server running at http://localhost:${PORT}`);
  console.log(`API base URL: http://localhost:${PORT}/api/v1`);
  console.log(`Authentication: http://localhost:${PORT}/api/v1/auth`);
  console.log(`Portfolios: http://localhost:${PORT}/api/v1/portfolios`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Database check: http://localhost:${PORT}/health/db`);
  console.log("--------------------------------------");
});

// ==========================================
// GRACEFUL SHUTDOWN
// ==========================================

let isShuttingDown = false;

async function shutdown() {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;

  console.log("Shutting down FinPulse AI backend...");

  server.close(async (error) => {
    if (error) {
      console.error("Error while closing HTTP server:", error);
      process.exitCode = 1;
    }

    try {
      await prisma.$disconnect();
      console.log("Database disconnected.");
    } catch (disconnectError) {
      console.error("Database disconnection failed:", disconnectError);
      process.exitCode = 1;
    }

    process.exit();
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
