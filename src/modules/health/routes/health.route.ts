import { Router } from "express";
import { HealthController } from "../controllers/health.controller.js";

const router = Router();

const healthController = new HealthController();

router.get("/", healthController.live);
router.get("/ready", healthController.ready);
router.get("/database-check", healthController.databaseCheck);

export default router;
