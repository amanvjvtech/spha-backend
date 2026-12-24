# SPHA Backend

One backend for the web app, mobile app, admin panel and agent panel. Node, Express 5, TypeScript, Prisma and PostgreSQL (AWS RDS in production).

## Start

You need Node 24 or newer, and the RDS credentials from a teammate. Use **npm only**; pnpm and yarn installs are blocked.

```bash
npm install
cp .env.sample .env     # then fill in DATABASE_URL and the two token secrets
npm run dev             # http://localhost:4000
```

- Health: `/health` (process is up), `/health/ready` (database is reachable) and `/health/database-check` (returns a test row from the database)

| Command                           | What it does                                        |
| --------------------------------- | --------------------------------------------------- |
| `npm run dev`                     | Start the API and restart on changes                |
| `npm run build` / `npm start`     | Compile, then run the compiled API                  |
| `npm run check-types`             | Type-check everything                               |
| `npm run lint` / `npm run format` | ESLint / Prettier                                   |
| `npm test`                        | Run tests (no database needed)                      |
| `npm run db:migrate add_user`     | Write a migration file for your schema changes      |
| `npm run db:deploy`               | Apply new migrations to the database in `.env`      |
| `npm run db:generate`             | Regenerate the Prisma client while `dev` is running |

## Structure

```text
prisma/schema/          one .prisma file per module
src/
  modules/              one folder per module: auth, event, health
  routes/route.ts       mounts each module, one line each
  middleware/           requireAuth, requireRole, validate, errorHandler
  utils/                ApiResponse, ApiError, named exceptions, asyncHandler, HTTP_STATUS, getClientInfo
  lib/                  Prisma client, access and refresh tokens, cookie options
  logger/               Winston logger
  config/               validated environment
  types/                roles, token payloads, req.user
  app.ts                Express app and global middleware
  index.ts              connects the database and starts the server
```

## Working on a module

Stay inside the files your module owns, and two developers rarely touch the same file:

| Module | Code                 | Tables                       | URL              |
| ------ | -------------------- | ---------------------------- | ---------------- |
| auth   | `src/modules/auth/`  | `prisma/schema/auth.prisma`  | `/api/v1/auth`   |
| event  | `src/modules/event/` | `prisma/schema/event.prisma` | `/api/v1/events` |

Every module uses the same folders. **Copy the structure of `src/modules/health`**, which is a small working example:

```text
src/modules/event/
  routes/         event.route.ts
  controllers/    event.controller.ts
  services/       event.service.ts, event.service.test.ts
  repositories/   event.repository.ts, event.repository.interface.ts
  schemas/        event.schema.ts
  dtos/           event.response.dto.ts
  models/         event.model.ts
```

| Folder         | Job                                                                                      |
| -------------- | ---------------------------------------------------------------------------------------- |
| `routes`       | URLs, `requireAuth`, `requireRole(...)`, `validate(...)`                                 |
| `controllers`  | Read the request, call the service, send `ApiResponse`. No business rules                |
| `services`     | Business rules. No `req`, `res` or Prisma. Tests sit next to the service                 |
| `repositories` | The only place that calls Prisma. The interface lets tests pass a fake                   |
| `schemas`      | Zod schemas that validate request input, and their types                                 |
| `dtos`         | Response types, and functions that turn a database row into a response                   |
| `models`       | Types for the module's tables. The tables are defined in `prisma/schema/<module>.prisma` |

A request goes route → controller → service → repository. When a module covers several things, add files to the same folders, such as `services/session.service.ts` next to `services/auth.service.ts`. Create a folder only when it has a file: `health` takes no input, so it has no `schemas`.

```ts
// schemas/event.schema.ts
export const CreateEventSchema = z.object({
  title: z.string().trim().min(1).max(200),
});
export type CreateEventInput = z.infer<typeof CreateEventSchema>;

// routes/event.route.ts
router.post(
  "/",
  requireAuth,
  requireRole("ADMIN"),
  validate(CreateEventSchema),
  eventController.create,
);

// controllers/event.controller.ts
create = asyncHandler(async (req: Request, res: Response) => {
  const input = req.body as CreateEventInput;
  const data = await eventService.create(getAuthUser(req).id, input);

  ApiResponse.success({ res, statusCode: 201, message: "Event created", data });
});

// services/event.service.ts
if (!event) throw new NotFoundException("Event not found");
```

Local imports end in `.js` even though the files are `.ts`.

To add a module: create its folder in `src/modules/`, add its `.prisma` file, then add one line to `src/routes/route.ts`.

### Migrations

Everyone shares one RDS database, so a change you apply is live for the whole team.

1. Pull the latest code, then edit your module's `.prisma` file.
2. `npm run db:migrate add_event` writes the SQL file. It does not change the database.
3. Read the SQL, especially any `DROP`.
4. `npm run db:deploy` applies it. Then commit and push the migration straight away: until you do, nobody else can create one.

`db:migrate` stops if the database has a migration you do not have, because the SQL would then delete a teammate's tables. Pull and try again.

Do not run `prisma migrate dev`, `migrate reset` or `db push` on the shared database.

Never edit a migration that has been applied to RDS or merged; add a new one.

### Testing protected routes before login exists

`requireAuth` already works. Run this to get an access token for your local server:

```bash
npx tsx -e 'import("./src/lib/tokens.ts").then(({ accessTokens }) => console.log(accessTokens.sign({ id: crypto.randomUUID(), sessionId: crypto.randomUUID(), email: "dev@example.com", role: "ADMIN" })))'
```

## Responses

```json
{ "success": true, "statusCode": 200, "message": "...", "data": {}, "meta": {} }
```

```json
{
  "success": false,
  "statusCode": 400,
  "message": "Validation error",
  "errors": [{ "field": "email", "message": "..." }]
}
```

`data`, `meta` and `errors` are left out when there is nothing to send. In development, errors also include `stack`.

## Errors

Throw an exception from any layer. The error middleware turns it into the response above, so controllers need no `try`/`catch`.

| Exception from `src/utils/exceptions.ts` | Status |
| ---------------------------------------- | ------ |
| `BadRequestException`                    | 400    |
| `UnauthorizedException`                  | 401    |
| `ForbiddenException`                     | 403    |
| `NotFoundException`                      | 404    |
| `ConflictException`                      | 409    |
| `TooManyRequestsException`               | 429    |
| `ServiceUnavailableException`            | 503    |

- The message goes to the client, so keep internal details out of it.
- For any other status, use `throw new ApiError({ statusCode, message })`.
- Two Prisma errors are handled for you: a duplicate value becomes a 409, and updating or deleting a missing record becomes a 404. Throw your own exception when the client needs a clearer message, such as "Email already registered".
- Any other error becomes a 500. Outside development its real message appears only in the logs.

## Connecting AWS RDS

Set `DATABASE_URL` in `.env`. Get the credentials from a teammate privately, and never commit them:

```text
DATABASE_URL=postgresql://USER:PASSWORD@HOST.rds.amazonaws.com:5432/DBNAME?sslmode=require&uselibpqcompat=true
```

`uselibpqcompat=true` is needed: without it, the Node driver treats `sslmode=require` as "verify the certificate" and refuses to connect. The connection is encrypted, but the server's identity is not checked, which is acceptable for development only.

For production, download the RDS certificate bundle (`global-bundle.pem`) from the AWS documentation and use `?sslmode=verify-full&sslrootcert=/full/path/global-bundle.pem` instead.

URL-encode special characters in the password (`@` becomes `%40`). If the connection times out, the RDS security group is probably not allowing your IP address.
