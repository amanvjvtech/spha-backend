import type { DatabaseCheck } from "../models/health.model.js";

export interface IHealthRepository {
  /** Rejects when the database cannot answer a query. */
  ping(): Promise<void>;

  /** Reads the row the migration added, or null if it is missing. */
  findDatabaseCheck(): Promise<DatabaseCheck | null>;
}
