
import { z } from "zod";

// ==========================================
// SHARED VALIDATION
// ==========================================

const portfolioNameSchema = z
  .string()
  .trim()
  .min(2, "Portfolio name must contain at least 2 characters.")
  .max(80, "Portfolio name cannot exceed 80 characters.");

const descriptionSchema = z
  .string()
  .trim()
  .max(500, "Description cannot exceed 500 characters.")
  .nullable();

const currencySchema = z
  .string()
  .trim()
  .length(3, "Currency must be a valid three-letter currency code.")
  .regex(/^[A-Za-z]{3}$/, "Currency must contain only letters.")
  .transform((value) => value.toUpperCase());

// ==========================================
// CREATE PORTFOLIO
// POST /api/v1/portfolios
// ==========================================

export const createPortfolioSchema = z.object({
  name: portfolioNameSchema.optional(),

  description: descriptionSchema.optional(),

  baseCurrency: currencySchema.optional(),

  isDefault: z.boolean().optional(),
});

// ==========================================
// UPDATE PORTFOLIO
// PATCH /api/v1/portfolios/:id
// ==========================================

export const updatePortfolioSchema = z
  .object({
    name: portfolioNameSchema.optional(),

    description: descriptionSchema.optional(),

    baseCurrency: currencySchema.optional(),

    isDefault: z.boolean().optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "At least one field must be provided.",
    }
  );

// ==========================================
// PORTFOLIO ID VALIDATION
// ==========================================

export const portfolioIdSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1, "Portfolio ID is required.")
    .max(128, "Invalid portfolio ID."),
});

// ==========================================
// TYPESCRIPT TYPES
// ==========================================

export type CreatePortfolioInput = z.infer<
  typeof createPortfolioSchema
>;

export type UpdatePortfolioInput = z.infer<
  typeof updatePortfolioSchema
>;
