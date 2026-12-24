import type { Request, Response } from "express";
import ApiResponse from "../../../utils/api.response.js";
import { asyncHandler } from "../../../utils/async.handler.js";
import { HealthRepository } from "../repositories/health.repository.js";
import { HealthService } from "../services/health.service.js";

const healthRepository = new HealthRepository();
const healthService = new HealthService(healthRepository);

export class HealthController {
  live = asyncHandler((_req: Request, res: Response) => {
    ApiResponse.success({
      res,
      message: "API is running",
      data: healthService.live(),
    });
  });

  ready = asyncHandler(async (_req: Request, res: Response) => {
    const data = await healthService.ready();

    ApiResponse.success({ res, message: "API is ready", data });
  });

  databaseCheck = asyncHandler(async (_req: Request, res: Response) => {
    const data = await healthService.databaseCheck();

    ApiResponse.success({ res, message: "Database is working", data });
  });
}
