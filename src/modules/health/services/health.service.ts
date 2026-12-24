import { logger } from "../../../logger/logger.js";
import { fail } from "../../../utils/fail.js";
import { HTTP_STATUS } from "../../../utils/http.status.js";
import {
  toDatabaseCheckResponse,
  type DatabaseCheckResponse,
  type HealthResponse,
} from "../dtos/health.response.dto.js";
import type { IHealthRepository } from "../repositories/health.repository.interface.js";

export class HealthService {
  constructor(private readonly healthRepository: IHealthRepository) {}

  /** Never touches the database, so a database outage does not restart healthy servers. */
  live(): HealthResponse {
    return { status: "ok" };
  }

  async ready(): Promise<HealthResponse> {
    await this.healthRepository.ping().catch(this.failUnreachable);

    return { status: "ok" };
  }

  /** Reads a real row, which also proves the migrations have been applied. */
  async databaseCheck(): Promise<DatabaseCheckResponse> {
    const row = await this.healthRepository
      .findDatabaseCheck()
      .catch(this.failUnreachable);

    if (!row) {
      return fail({
        statusCode: HTTP_STATUS.NOT_FOUND,
        message: "Database check row not found",
      });
    }

    return toDatabaseCheckResponse(row);
  }

  private failUnreachable = (error: unknown): never => {
    logger.error(`Database check failed: ${String(error)}`);

    return fail({
      statusCode: HTTP_STATUS.SERVICE_UNAVAILABLE,
      message: "Database is not working",
    });
  };
}
