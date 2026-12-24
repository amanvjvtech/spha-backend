import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import express, { type Express } from "express";
import { z } from "zod";
import { app } from "./app.js";
import { accessTokens, refreshTokens } from "./lib/tokens.js";
import {
  getAuthUser,
  requireAuth,
  requireRole,
} from "./middleware/auth.middleware.js";
import { Prisma } from "./generated/prisma/client.js";
import { errorHandler } from "./middleware/error.middleware.js";
import { validate } from "./middleware/validate.middleware.js";
import ApiResponse from "./utils/api.response.js";
import { asyncHandler } from "./utils/async.handler.js";
import { ConflictException } from "./utils/exceptions.js";

/** A small app using the real middleware, for behaviour no real route exercises yet. */
const probe = express();
probe.use(express.json());
probe.get(
  "/list",
  validate(z.object({ page: z.coerce.number().int().min(1) }), "query"),
  (req, res) => {
    ApiResponse.success({ res, message: "ok", data: req.query });
  },
);
probe.get(
  "/crash",
  asyncHandler(async () => {
    throw new Error("secret_table does not exist");
  }),
);
probe.get("/conflict", () => {
  throw new ConflictException("Email already registered");
});
probe.get("/prisma/:code", (req) => {
  throw new Prisma.PrismaClientKnownRequestError("column secret_column", {
    code: req.params.code,
    clientVersion: "test",
  });
});
probe.get("/me", requireAuth, (req, res) => {
  ApiResponse.success({ res, message: "ok", data: getAuthUser(req) });
});
probe.get("/admin", requireAuth, requireRole("ADMIN"), (_req, res) => {
  ApiResponse.success({ res, message: "ok" });
});
probe.use(errorHandler);

const closers: (() => void)[] = [];
let api = "";
let probeUrl = "";

const listen = (target: Express) =>
  new Promise<string>((resolve) => {
    const server = target.listen(0, "127.0.0.1", () => {
      const { port } = server.address() as AddressInfo;
      resolve(`http://127.0.0.1:${port}`);
    });
    closers.push(() => {
      server.close();
      server.closeAllConnections();
    });
  });

type Body = {
  success: boolean;
  statusCode: number;
  message: string;
  data?: unknown;
  errors?: { field: string; message: string }[];
};

const get = async (url: string, headers: Record<string, string> = {}) => {
  const res = await fetch(url, { headers });
  const body = (await res.json()) as Body;
  return { status: res.status, headers: res.headers, body };
};

const user = {
  id: randomUUID(),
  email: "user@example.com",
  role: "USER" as const,
  sessionId: randomUUID(),
};
const bearer = { authorization: `Bearer ${accessTokens.sign(user)}` };

before(async () => {
  [api, probeUrl] = await Promise.all([listen(app), listen(probe)]);
});
after(() => closers.forEach((close) => close()));

test("GET /health returns the success envelope", async () => {
  const { status, body } = await get(`${api}/health`);
  assert.equal(status, 200);
  assert.deepEqual(body, {
    success: true,
    statusCode: 200,
    message: "API is running",
    data: { status: "ok" },
  });
});

test("GET /health/ready is 503 when the database is unreachable", async () => {
  const { status, body } = await get(`${api}/health/ready`);
  assert.equal(status, 503);
  assert.equal(body.success, false);
});

test("an unknown route returns the error envelope", async () => {
  const { status, body } = await get(`${api}/api/v1/nope`);
  assert.equal(status, 404);
  assert.deepEqual(body, {
    success: false,
    statusCode: 404,
    message: "Api Not Found",
  });
});

test("CORS allows only configured origins", async () => {
  const allowed = await get(`${api}/health`, {
    origin: "http://localhost:3000",
  });
  const denied = await get(`${api}/health`, { origin: "http://evil.example" });
  const header = "access-control-allow-origin";
  assert.equal(allowed.headers.get(header), "http://localhost:3000");
  assert.equal(denied.headers.get(header), null);
});

test("validate() coerces the query and reports bad fields", async () => {
  const good = await get(`${probeUrl}/list?page=2`);
  assert.deepEqual(good.body.data, { page: 2 });

  const bad = await get(`${probeUrl}/list?page=0`);
  assert.equal(bad.status, 400);
  assert.equal(bad.body.errors?.[0]?.field, "page");
});

test("an unexpected error does not leak its message", async () => {
  const { status, body } = await get(`${probeUrl}/crash`);
  assert.equal(status, 500);
  assert.equal(body.message, "Internal server error");
});

test("a named exception sets the status and message", async () => {
  const { status, body } = await get(`${probeUrl}/conflict`);
  assert.equal(status, 409);
  assert.equal(body.message, "Email already registered");
});

test("Prisma errors become safe responses", async () => {
  const duplicate = await get(`${probeUrl}/prisma/P2002`);
  assert.equal(duplicate.status, 409);
  assert.equal(duplicate.body.message, "Record already exists");

  const missing = await get(`${probeUrl}/prisma/P2025`);
  assert.equal(missing.status, 404);
  assert.equal(missing.body.message, "Record not found");

  const other = await get(`${probeUrl}/prisma/P2022`);
  assert.equal(other.status, 500);
  assert.equal(other.body.message, "Internal server error");
});

test("requireAuth and requireRole guard routes", async () => {
  assert.equal((await get(`${probeUrl}/me`)).status, 401);
  assert.deepEqual((await get(`${probeUrl}/me`, bearer)).body.data, user);
  assert.equal((await get(`${probeUrl}/admin`, bearer)).status, 403);
});

test("a refresh token round-trips and is not accepted as an access token", async () => {
  const claims = { userId: user.id, sessionId: user.sessionId, jti: "one" };
  const token = refreshTokens.sign(claims);

  assert.deepEqual(refreshTokens.verify(token), {
    id: user.id,
    sid: user.sessionId,
    jti: "one",
  });
  const headers = { authorization: `Bearer ${token}` };
  assert.equal((await get(`${probeUrl}/me`, headers)).status, 401);
});
