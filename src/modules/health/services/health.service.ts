import { logger } from "../../../logger/logger.js";
import {
  NotFoundException,
  ServiceUnavailableException,
} from "../../../utils/exceptions.js";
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
    await this.healthRepository.ping().catch(this.throwUnreachable);

    return { status: "ok" };
  }

  /** Reads a real row, which also proves the migrations have been applied. */
  async databaseCheck(): Promise<DatabaseCheckResponse> {
    const row = await this.healthRepository
      .findDatabaseCheck()
      .catch(this.throwUnreachable);

    if (!row) {
      throw new NotFoundException("Database check row not found");
    }

    return toDatabaseCheckResponse(row);
  }

  private throwUnreachable = (error: unknown): never => {
    logger.error(`Database check failed: ${String(error)}`);

    throw new ServiceUnavailableException("Database is not working");
  };
}
