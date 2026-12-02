# Architecture

Chatflow is an npm workspace. The web app, the worker, and the shared packages run as separate processes and share types through package exports.

```
apps/web        Next.js App Router
apps/worker     BullMQ consumers
packages/database   Prisma schema, client, encryption, tenant transaction helper
packages/shared     Zod schemas, roles, plans, consent, CSV, phone parsing
```

## Versions selected

These are the versions installed for Stage 1. Node.js 22.23.5 was used because Prisma ORM 7 requires Node 20.19+ or Node 22.18+.

| Package | Version |
| --- | --- |
| next | 16.4.6 |
| react / react-dom | 19.2.4 |
| typescript | 5.9.3 |
| tailwindcss | 4.1.18 |
| prisma / @prisma/client / @prisma/adapter-pg | 7.10.1 |
| @supabase/ssr | 0.12.7 |
| @supabase/supabase-js | 2.120.0 |
| zod | 4.1.12 |
| bullmq | 5.66.4 |
| vitest | 4.0.15 |
| @playwright/test | 1.57.0 |
| PostgreSQL image | 16-alpine |
| Redis image | 7-alpine |

The interface is built from Radix primitives, `class-variance-authority`, and Tailwind, in the same shape as shadcn/ui. `components.json` records that setup.

## Request path

1. `src/proxy.ts` refreshes the Supabase session and sends anonymous visitors away from `/dashboard`, `/admin`, and `/invite`.
2. Server layouts load the profile from Postgres using the verified Supabase user id.
3. Feature code calls `authorized(permission)` before a mutation. The organisation id comes from a membership row, not from a form field.
4. Mutations that touch tenant data run inside `withTenant`, which sets `app.current_org_id` for row-level security.
5. API routes under `/api/v1` authenticate `cf_live_` keys by hash and ignore any organisation id in the body.

Page components render data returned by services. They do not own queries or permission rules.

## Background work

The worker registers `message.send`, `webhook.deliver`, and `campaign.schedule`. A job that arrives is marked failed with an explicit Stage 1 message. The web app does not enqueue sends.

## API shape

```json
{ "ok": true, "data": {} }
{ "ok": false, "error": { "code": "UNAUTHORIZED", "message": "..." } }
```

Server actions return `{ status, message, fieldErrors, secret, link }`. A secret is returned only in that response and is not written back to the database.
