# Instructions for AI coding agents

SPHA backend: Express 5, TypeScript, Prisma, PostgreSQL. Read `README.md` before changing code.

## Module structure

- Before writing a module, read every file in `src/modules/health` and copy its structure.
- Put files in `routes/`, `controllers/`, `services/`, `repositories/`, `schemas/`, `dtos/` and `models/` inside `src/modules/<module>/`. Name them `<name>.<role>.ts`, e.g. `services/event.service.ts`.
- Calls go route → controller → service → repository. Only repositories use Prisma. Services never see `req` or `res`.
- Validate all input with a Zod schema and `validate()`. Return DTOs, never database rows.
- Work only in your own module and its `prisma/schema/<module>.prisma`. Ask before changing shared code or another module.

## Use what exists

- Responses: `ApiResponse.success`. Errors: `throw new NotFoundException("...")` and the other classes in `src/utils/exceptions.ts`; `ApiError` only for a status not listed there. Async handlers: `asyncHandler`.
- Protected routes: `requireAuth`, `requireRole`, `getAuthUser` from `src/middleware/auth.middleware.ts`.
- Logging: `logger`, never `console`. Settings: `envConfig`, never `process.env`.

## Database

The database in `.env` is shared by the whole team.

- Never run `prisma migrate dev`, `prisma migrate reset` or `prisma db push`.
- Create a migration with `npm run db:migrate <name>`. It only writes SQL.
- Do not run `npm run db:deploy` until the developer has read the SQL and approved it.

## Before finishing

Use npm only. Run `npm run format`, `npm run lint`, `npm run check-types` and `npm test`, and fix any failure.

## Git

Never run a git command that changes anything (init, branch, switch, add, commit, merge, push, reset, stash) without the developer's confirmation, **even when they ask you to commit**.

1. Before starting major work, ask whether to create a new branch. Suggest a name: `feature/<name>`, `core/<name>` or `fix/<name>`.
2. When the work is ready, show the full commit message, the branch and the files. Do not commit yet.
3. Commit only after the developer confirms that exact message. If they ask for changes, show it again and wait again.
4. A confirmation covers one commit. Ask separately before pushing.

Commit message format:

```text
<type>: <short title>

<One or two sentences on what this change is and why.>

- <Each thing implemented, one per point, in detail>
```

Types: `feature` (new functionality), `core` (setup and shared code), `fix` (bug fixes).
