# Database

Prisma ORM 7 owns the schema in `packages/database/prisma/schema.prisma`. The client is generated to `packages/database/src/generated/prisma` and is not committed. `npm install` runs `prisma generate`.

Primary keys are UUIDs. Tenant tables carry `organization_id`, indexes, and `created_at` / `updated_at`. Contacts, campaigns, templates, lists, automations, WhatsApp accounts, and webhook endpoints use `deleted_at` for soft deletion. API keys use `revoked_at`.

Money is stored as integer cents.

## Credentials

Meta and other OAuth access tokens do not have a plaintext column. `oauth_connections` stores AES-256-GCM fields:

- `access_token_ciphertext`, `access_token_iv`, `access_token_tag`
- the same trio for a refresh token, when one exists
- `key_version`

`CREDENTIAL_ENCRYPTION_KEY` is 32 bytes, base64 or hex. Generate one with `openssl rand -base64 32`. The key stays in the server environment or a secret manager. It is not stored in Postgres and is not sent to the browser.

Rotation, when it is needed: read each row, decrypt with the old key, encrypt with the new key, and increment `key_version`. Stage 1 does not automate that pass.

API keys and webhook signing secrets are stored as SHA-256 hashes. The raw value is shown once. A random key has enough entropy that a slow password hash is not required. Comparison uses the hash, not the raw secret.

## Row-level security

Migration `20261202151000_row_level_security` enables and forces row-level security on tenant tables. Policies compare `organization_id` with `app.current_org_id`, set inside `withTenant`.

The database owner bypasses row-level security. That is true of the local superuser and of a typical single-role `DATABASE_URL`. The application therefore also puts `organizationId` in every query. A second role, `chatflow_app`, is `NOLOGIN` and `NOBYPASSRLS`. Tests switch to that role and confirm one organisation cannot read another organisation's contact.

Production should either keep the application-level filters, or connect as a non-owner role and review the organisation insert policy. That insert policy currently allows the restricted role to insert an organisation so workspace creation is possible. Tighten it with a security-definer function before using `chatflow_app` as the only runtime role.

`user_profiles.platform_role` cannot be changed by `chatflow_app`. Promotion is a server command that uses the owner connection:

```bash
npm run admin:promote -- person@example.com
```

## Plans

`packages/shared/src/plans.ts` is the catalog. `npm run db:seed` upserts those four plans. Creating an organisation also upserts them and attaches the Free plan. A Free subscription is `ACTIVE` because it does not require a charge.
