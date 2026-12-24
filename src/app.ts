import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { envConfig } from "./config/env.config.js";
import { errorHandler } from "./middleware/error.middleware.js";
import healthRouter from "./modules/health/routes/health.route.js";
import router from "./routes/route.js";
import { ApiError } from "./utils/api.error.js";
import { HTTP_STATUS } from "./utils/http.status.js";

/** The configured express app. It does not listen, so tests can import it directly. */
export const app = express();

app.use(helmet());
app.use(cors({ origin: envConfig.CORS_ORIGIN, credentials: true }));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());

app.use("/health", healthRouter);
app.use("/api", router);

app.use(() => {
  throw new ApiError({
    statusCode: HTTP_STATUS.NOT_FOUND,
    message: "Api Not Found",
  });
});

// Must stay last.
app.use(errorHandler);
