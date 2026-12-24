import { Router } from "express";
import authRouter from "../modules/auth/routes/auth.route.js";
import eventRouter from "../modules/event/routes/event.route.js";

const router = Router();

// One line per module. Everything else about a module lives in its own folder.
router.use("/v1/auth", authRouter);
router.use("/v1/events", eventRouter);

export default router;
