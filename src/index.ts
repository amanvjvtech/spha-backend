import { app } from "./app.js";
import { envConfig } from "./config/env.config.js";
import { connectDB, prisma } from "./lib/prisma.js";
import { logger } from "./logger/logger.js";

const startServer = async (): Promise<void> => {
  await connectDB();

  const server = app.listen(envConfig.PORT, (error?: Error) => {
    // Express 5 reports listen failures, such as a port already in use, here.
    if (error) throw error;

    logger.info(`API listening on ${envConfig.BASE_URL}`);
  });

  // Finish in-flight requests before exiting, so a deploy does not drop them.
  const shutdown = (signal: string) => {
    logger.info(`${signal} received, shutting down`);
    server.close(() => {
      void prisma.$disconnect().finally(() => process.exit(0));
    });
  };

  process.once("SIGTERM", () => shutdown("SIGTERM"));
  process.once("SIGINT", () => shutdown("SIGINT"));
};

startServer().catch((error: unknown) => {
  logger.error(
    `Failed to start: ${error instanceof Error ? error.stack : String(error)}`,
  );
  process.exitCode = 1;
});
