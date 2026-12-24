import path from "node:path";
import winston from "winston";
import { envConfig } from "../config/env.config.js";

const levels = { error: 0, warn: 1, info: 2, debug: 3 };

winston.addColors({
  error: "red",
  warn: "yellow",
  info: "blue",
  debug: "cyan",
});

const timestamp = winston.format.timestamp({
  format: "DD MMM, YYYY - HH:mm:ss:SSS",
});

/** Coloured, one readable line per entry. */
const consoleFormat = winston.format.combine(
  timestamp,
  winston.format.colorize({ all: true }),
  winston.format.printf(({ timestamp, level, message, service, ...meta }) => {
    const rest = Object.keys(meta).length ? JSON.stringify(meta) : "";
    return `[${timestamp}] ${level} [${service}] : ${message} ${rest}`;
  }),
);

/** One JSON object per line. `errors` keeps the stack of a logged Error. */
const fileFormat = winston.format.combine(
  timestamp,
  winston.format.errors({ stack: true }),
  winston.format.json(),
);

/** The project's logger. Import this everywhere instead of using `console`. */
export const logger = winston.createLogger({
  level: envConfig.NODE_ENV === "development" ? "debug" : "info",
  levels,
  defaultMeta: { service: envConfig.SERVICE_NAME },
  transports: [
    new winston.transports.Console({ format: consoleFormat }),
    new winston.transports.File({
      filename: path.join(envConfig.LOG_DIR, "error.log"),
      level: "error",
      format: fileFormat,
    }),
    new winston.transports.File({
      filename: path.join(envConfig.LOG_DIR, "info.log"),
      level: "info",
      format: fileFormat,
    }),
  ],
  exitOnError: false,
});
