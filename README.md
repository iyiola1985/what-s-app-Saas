# Chatflow

Chatflow is a multi-tenant WhatsApp Business messaging platform. Stage 1 is the production foundation: organisations, roles, contacts, campaign records, hashed API keys, billing state, and a platform administration area. It uses the official WhatsApp Cloud API boundary. It does not pair WhatsApp by QR code, send bulk messages, or mark payments as successful.

## Requirements

- Node.js 22.18 or newer. Prisma ORM 7 does not support the older Node 20.16 line.
- npm 10
- PostgreSQL 14 or newer
- Redis, for the background worker

The pinned dependency versions are listed in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Local setup

```bash
nvm use
cp .env.example .env
docker compose up -d
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Docker Compose publishes PostgreSQL on host port **54329** and Redis on **63799**, so they do not collide with services already bound to 5432 and 6379. Point `DATABASE_URL` and `REDIS_URL` at those ports, as in `.env.example`.

The web app reads the repository-root `.env`. Prisma does too.

```bash
npm run dev          # Next.js on http://127.0.0.1:3000
npm run dev:worker   # BullMQ worker; exits if REDIS_URL is missing
```

Useful checks:

```bash
npm run typecheck
npm run lint
npm test
npm run db:validate
```

Playwright covers the public pages:

```bash
npx playwright install chromium
npm run test:e2e
```

## What works in Stage 1

- Marketing, authentication, application, and administration routes
- Email and password auth through Supabase, when the project URL and publishable key are set
- Organisation creation, membership, invitations, and server-side role checks
- Contact records, groups, consent, search, and CSV import
- Campaign drafts, schedules, cancellation, and recipients, without sending
- API keys shown once and stored as SHA-256 hashes
- Webhook endpoint records, without deliveries
- Free-plan subscription on organisation creation, and a blocked paid upgrade when a provider is not implemented
- Platform administration for users whose profile `platformRole` is `PLATFORM_ADMIN`
- PostgreSQL row-level security for a non-owner role, plus organisation filters on every tenant query

## What needs external credentials

Leave these blank until the accounts exist. The application shows a configuration message instead of inventing a connection.

| Capability | Variables |
| --- | --- |
| Sign-in | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` |
| Server-side Supabase admin | `SUPABASE_SERVICE_ROLE_KEY` |
| Encrypted Meta tokens | `CREDENTIAL_ENCRYPTION_KEY` |
| Embedded Signup | `META_APP_ID`, `META_APP_SECRET`, `META_EMBEDDED_SIGNUP_CONFIG_ID` |
| M-Pesa | `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_SHORTCODE`, `MPESA_PASSKEY` |
| Card payments | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` |

Passwords are not stored in Chatflow. Promote a platform administrator only after that person has registered:

```bash
npm run admin:promote -- person@example.com
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Database and encryption](docs/DATABASE.md)
- [Authentication](docs/AUTHENTICATION.md)
- [Multi-tenancy](docs/MULTI-TENANCY.md)
- [WhatsApp integration](docs/WHATSAPP-INTEGRATION.md)
- [Roadmap](docs/DEVELOPMENT-ROADMAP.md)
