
import { prisma } from "../../../config/database.js";

import type {
  CreatePortfolioInput,
  UpdatePortfolioInput,
} from "../schemas/portfolio.schema.js";

// ==========================================
// PORTFOLIO ERROR
// ==========================================

export class PortfolioError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number
  ) {
    super(message);
    this.name = "PortfolioError";
  }
}

// ==========================================
// SHARED RESPONSE SELECTION
// ==========================================

const portfolioCountSelection = {
  _count: {
    select: {
      holdings: true,
    },
  },
};

// ==========================================
// LOCK USER PORTFOLIO CHANGES
// ==========================================

// Serialize portfolio changes for the same user.
// PostgreSQL releases this row lock when the transaction ends.

async function lockUserPortfolioChanges(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  userId: string
) {
  await tx.$queryRaw`
    SELECT "id"
    FROM "User"
    WHERE "id" = ${userId}
    FOR UPDATE
  `;
}

// ==========================================
// CREATE PORTFOLIO
// ==========================================

export async function createPortfolio(
  userId: string,
  input: CreatePortfolioInput
) {
  return prisma.$transaction(async (tx) => {
    await lockUserPortfolioChanges(tx, userId);

    const existingCount = await tx.portfolio.count({
      where: { userId },
    });

    // The first portfolio must always be the default.
    const shouldBeDefault =
      existingCount === 0 || input.isDefault === true;

    if (shouldBeDefault) {
      await tx.portfolio.updateMany({
        where: { userId },
        data: { isDefault: false },
      });
    }

    return tx.portfolio.create({
      data: {
        userId,
        name: input.name ?? "My Portfolio",
        description: input.description,
        baseCurrency: input.baseCurrency ?? "USD",
        isDefault: shouldBeDefault,
      },
      include: portfolioCountSelection,
    });
  });
}

// ==========================================
// GET ALL USER PORTFOLIOS
// ==========================================

export async function getUserPortfolios(userId: string) {
  return prisma.portfolio.findMany({
    where: { userId },
    orderBy: [
      { isDefault: "desc" },
      { createdAt: "desc" },
    ],
    include: portfolioCountSelection,
  });
}

// ==========================================
// GET PORTFOLIO DETAILS
// ==========================================

export async function getPortfolioById(
  userId: string,
  portfolioId: string
) {
  const portfolio = await prisma.portfolio.findFirst({
    where: {
      id: portfolioId,
      userId,
    },
    include: {
      holdings: {
        orderBy: {
          createdAt: "desc",
        },
        include: {
          asset: true,
          valuations: {
            orderBy: {
              valuedAt: "desc",
            },
            take: 1,
          },
        },
      },
      _count: {
        select: {
          holdings: true,
        },
      },
    },
  });

  if (!portfolio) {
    throw new PortfolioError("Portfolio not found.", 404);
  }

  return portfolio;
}

// ==========================================
// UPDATE PORTFOLIO
// ==========================================

export async function updatePortfolio(
  userId: string,
  portfolioId: string,
  input: UpdatePortfolioInput
) {
  return prisma.$transaction(async (tx) => {
    await lockUserPortfolioChanges(tx, userId);

    const existingPortfolio = await tx.portfolio.findFirst({
      where: {
        id: portfolioId,
        userId,
      },
      select: {
        id: true,
        isDefault: true,
      },
    });

    if (!existingPortfolio) {
      throw new PortfolioError("Portfolio not found.", 404);
    }

    // Do not allow a user to remove the only default portfolio.
    if (
      input.isDefault === false &&
      existingPortfolio.isDefault
    ) {
      throw new PortfolioError(
        "Select another default portfolio before removing the current default status.",
        400
      );
    }

    // A user can designate another portfolio as default.
    if (input.isDefault === true) {
      await tx.portfolio.updateMany({
        where: { userId },
        data: { isDefault: false },
      });
    }

    return tx.portfolio.update({
      where: {
        id: portfolioId,
      },
      data: {
        name: input.name,
        description: input.description,
        baseCurrency: input.baseCurrency,
        isDefault: input.isDefault,
      },
      include: portfolioCountSelection,
    });
  });
}
