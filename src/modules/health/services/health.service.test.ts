import assert from "node:assert/strict";
import { test } from "node:test";
import type { IHealthRepository } from "../repositories/health.repository.interface.js";
import { HealthService } from "./health.service.js";

const row = { id: 1, message: "It works", createdAt: new Date() };

const down = async () => {
  throw new Error("connection refused");
};

const createService = (overrides: Partial<IHealthRepository> = {}) =>
  new HealthService({
    ping: async () => {},
    findDatabaseCheck: async () => row,
    ...overrides,
  });

test("ready() succeeds when the database answers", async () => {
  assert.deepEqual(await createService().ready(), { status: "ok" });
});

test("ready() fails with 503 when the database is down", async () => {
  await assert.rejects(createService({ ping: down }).ready(), {
    statusCode: 503,
  });
});

test("databaseCheck() returns the row", async () => {
  assert.deepEqual(await createService().databaseCheck(), row);
});

test("databaseCheck() fails with 404 when the row is missing", async () => {
  const service = createService({ findDatabaseCheck: async () => null });

  await assert.rejects(service.databaseCheck(), { statusCode: 404 });
});

test("databaseCheck() fails with 503 when the database is down", async () => {
  const service = createService({ findDatabaseCheck: down });

  await assert.rejects(service.databaseCheck(), { statusCode: 503 });
});
