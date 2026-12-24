import { PrismaPg } from "@prisma/adapter-pg";
import { envConfig } from "../config/env.config.js";
import { PrismaClient } from "../generated/prisma/client.js";
import { logger } from "../logger/logger.js";

const adapter = new PrismaPg({ connectionString: envConfig.DATABASE_URL });

/** The one Prisma client, and so the one connection pool. Only repositories should use it. */
export const prisma = new PrismaClient({ adapter });

/**
 * @description Proves the database is reachable before the server accepts traffic.
 *
 * Runs a real query because `$connect()` with a driver adapter does not open a connection.
 */
export const connectDB = async (): Promise<void> => {
  await prisma.$queryRaw`SELECT 1`;
  logger.info("Connected to the database");
};
