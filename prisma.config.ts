import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  // A folder, not a file: each module owns its own `<module>.prisma` in here.
  schema: "prisma/schema",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Read directly rather than through envConfig so `prisma generate` works in CI,
    // where no database or token secrets exist.
    url: process.env.DATABASE_URL ?? "",
  },
});
