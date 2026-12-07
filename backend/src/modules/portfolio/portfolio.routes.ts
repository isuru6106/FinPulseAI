
import { Router } from "express";

import { requireAuth } from "../auth/middleware/require-auth.js";

import {
  createPortfolioSchema,
  updatePortfolioSchema,
  portfolioIdSchema,
} from "./schemas/portfolio.schema.js";

import {
  createPortfolio,
  getUserPortfolios,
  getPortfolioById,
  updatePortfolio,
  PortfolioError,
} from "./services/portfolio.service.js";

const portfolioRouter = Router();

// All portfolio routes require authentication.
portfolioRouter.use(requireAuth);

// ==========================================
// CREATE PORTFOLIO
// POST /api/v1/portfolios
// ==========================================

portfolioRouter.post("/", async (req, res, next) => {
  try {
    const validation = createPortfolioSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid portfolio details.",
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const portfolio = await createPortfolio(
      res.locals.auth.userId,
      validation.data
    );

    return res.status(201).json({
      success: true,
      message: "Portfolio created successfully.",
      data: portfolio,
    });
  } catch (error) {
    next(error);
  }
});

// ==========================================
// GET USER PORTFOLIOS
// GET /api/v1/portfolios
// ==========================================

portfolioRouter.get("/", async (_req, res, next) => {
  try {
    const portfolios = await getUserPortfolios(
      res.locals.auth.userId
    );

    return res.status(200).json({
      success: true,
      data: portfolios,
    });
  } catch (error) {
    next(error);
  }
});

// ==========================================
// GET PORTFOLIO DETAILS
// GET /api/v1/portfolios/:id
// ==========================================

portfolioRouter.get("/:id", async (req, res, next) => {
  try {
    const validation = portfolioIdSchema.safeParse(req.params);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid portfolio ID.",
      });
    }

    const portfolio = await getPortfolioById(
      res.locals.auth.userId,
      validation.data.id
    );

    return res.status(200).json({
      success: true,
      data: portfolio,
    });
  } catch (error) {
    next(error);
  }
});

// ==========================================
// UPDATE PORTFOLIO
// PATCH /api/v1/portfolios/:id
// ==========================================

portfolioRouter.patch("/:id", async (req, res, next) => {
  try {
    const idValidation = portfolioIdSchema.safeParse(req.params);

    if (!idValidation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid portfolio ID.",
      });
    }

    const bodyValidation = updatePortfolioSchema.safeParse(req.body);

    if (!bodyValidation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid portfolio update details.",
        errors: bodyValidation.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const portfolio = await updatePortfolio(
      res.locals.auth.userId,
      idValidation.data.id,
      bodyValidation.data
    );

    return res.status(200).json({
      success: true,
      message: "Portfolio updated successfully.",
      data: portfolio,
    });
  } catch (error) {
    next(error);
  }
});

export default portfolioRouter;
