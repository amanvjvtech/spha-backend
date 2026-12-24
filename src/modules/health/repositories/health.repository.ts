import { prisma } from "../../../lib/prisma.js";
import type { DatabaseCheck } from "../models/health.model.js";
import type { IHealthRepository } from "./health.repository.interface.js";

export class HealthRepository implements IHealthRepository {
  async ping(): Promise<void> {
    await prisma.$queryRaw`SELECT 1`;
  }

  async findDatabaseCheck(): Promise<DatabaseCheck | null> {
    return prisma.databaseCheck.findFirst({ orderBy: { id: "asc" } });
  }
}
