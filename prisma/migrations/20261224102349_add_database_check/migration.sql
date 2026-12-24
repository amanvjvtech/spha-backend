-- CreateTable
CREATE TABLE "DatabaseCheck" (
    "id" SERIAL NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DatabaseCheck_pkey" PRIMARY KEY ("id")
);

-- The row GET /health/database-check returns.
INSERT INTO "DatabaseCheck" ("message") VALUES ('Database is connected and working');
