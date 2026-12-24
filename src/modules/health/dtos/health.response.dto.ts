import type { DatabaseCheck } from "../models/health.model.js";

export type HealthResponse = {
  status: "ok";
};

export type DatabaseCheckResponse = {
  id: number;
  message: string;
  createdAt: Date;
};

/** Fields are picked one by one, so a column added later cannot leak into the response. */
export const toDatabaseCheckResponse = (
  row: DatabaseCheck,
): DatabaseCheckResponse => ({
  id: row.id,
  message: row.message,
  createdAt: row.createdAt,
});
