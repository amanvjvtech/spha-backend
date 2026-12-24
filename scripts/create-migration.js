// Usage: npm run db:migrate add_user
//
// Writes the SQL that takes the database in `.env` to the current schema files, and changes
// nothing in the database. `prisma migrate dev` cannot be used: it needs permission to create
// a second database, and it can offer to reset the shared one.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import "dotenv/config";
import pg from "pg";

const MIGRATIONS = path.join("prisma", "migrations");

const stop = (message) => {
  console.error(`\n${message}`);
  process.exit(1);
};

const prisma = (...args) =>
  spawnSync("npx", ["prisma", ...args], { encoding: "utf8" });

const name = process.argv[2];
if (!name || !/^[a-z0-9_]+$/.test(name)) {
  stop("Give the migration a name, e.g. npm run db:migrate add_user");
}

// The SQL is a comparison with the live database. If a teammate's migration is there but not
// in this folder, the comparison would say to drop their tables, so stop first. Compared by
// hand because `prisma migrate status` can still succeed in that case.
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
const { rows: tables } = await client.query(
  `SELECT to_regclass('"_prisma_migrations"') IS NOT NULL AS exists`,
);
const { rows } = tables[0].exists
  ? await client.query(
      'SELECT migration_name AS name FROM "_prisma_migrations" WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL',
    )
  : { rows: [] };
await client.end();

const applied = new Set(rows.map((row) => row.name));
const local = new Set(
  existsSync(MIGRATIONS)
    ? readdirSync(MIGRATIONS, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
    : [],
);
const notHere = [...applied].filter((entry) => !local.has(entry));
const notApplied = [...local].filter((entry) => !applied.has(entry));

if (notHere.length) {
  stop(
    `The database has migrations you do not have: ${notHere.join(", ")}\nPull the latest code, then try again.`,
  );
}
if (notApplied.length) {
  stop(
    `These migrations are not applied yet: ${notApplied.join(", ")}\nRun \`npm run db:deploy\`, or delete them if they are your own drafts, then try again.`,
  );
}

const diff = prisma(
  "migrate",
  "diff",
  "--from-config-datasource",
  "--to-schema=prisma/schema",
  "--script",
  "--exit-code",
);

// With --exit-code: 0 means no difference, 2 means there is one, anything else is an error.
if (diff.status === 0) stop("No schema changes found.");
if (diff.status !== 2) stop(diff.stdout + diff.stderr);

const timestamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
const folder = path.join(MIGRATIONS, `${timestamp}_${name}`);
mkdirSync(folder, { recursive: true });
writeFileSync(path.join(folder, "migration.sql"), diff.stdout);

console.log(diff.stdout);
console.log(`Created ${folder}/migration.sql. Nothing has been applied yet.`);
if (/\bDROP\b/.test(diff.stdout)) {
  console.log("WARNING: this deletes something. Read the SQL before applying.");
}
console.log("Check the SQL, then run: npm run db:deploy");
