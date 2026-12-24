import dotenv from "dotenv";
import { z } from "zod";
import { parseZodError } from "../utils/parse.zod.error.js";

dotenv.config({ quiet: true });

/** Turns `http://a.com, http://b.com` into a list, ignoring spaces and empty entries. */
const commaSeparatedList = z
  .string()
  .transform((value) =>
    value
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean),
  )
  .refine((entries) => entries.length > 0, {
    message: "Expected at least one value",
  });

/** Every environment variable the project uses. Add new ones here and to `.env.sample`. */
const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "testing", "production"])
    .default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(8000),
  /** Shown on every log line. */
  SERVICE_NAME: z.string().min(1).default("spha-backend"),
  LOG_DIR: z.string().min(1).default("logs"),

  BASE_URL: z.string().min(1, "Base url is required"),
  DATABASE_URL: z.string().min(1, "Database url is required"),

  CORS_ORIGIN: commaSeparatedList,

  ACCESS_TOKEN_SECRET: z
    .string()
    .min(32, "ACCESS_TOKEN_SECRET must be at least 32 characters"),
  REFRESH_TOKEN_SECRET: z
    .string()
    .min(32, "REFRESH_TOKEN_SECRET must be at least 32 characters"),

  ACCESS_TOKEN_EXPIRES_IN: z
    .string()
    .regex(/^\d+[smhd]$/i)
    .default("15m"),
  REFRESH_TOKEN_EXPIRES_IN: z
    .string()
    .regex(/^\d+[smhd]$/i)
    .default("7d"),
});

const parsed = envSchema.safeParse(process.env);

// Stop here rather than start half-configured. Uses console because the logger needs this
// config, and prints only names and messages because the values are secrets.
if (!parsed.success) {
  console.error("Invalid environment configuration:");
  for (const { field, message } of parseZodError(parsed.error)) {
    console.error(`  ${field}: ${message}`);
  }
  process.exit(1);
}

/** The validated environment. Use this instead of `process.env`. */
export const envConfig = parsed.data;
