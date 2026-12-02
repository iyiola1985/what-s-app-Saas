# Authentication

People authenticate with Supabase email and password. Chatflow never writes a password column.

The browser receives only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. `SUPABASE_SERVICE_ROLE_KEY` is read in `src/lib/supabase/admin.ts`, which imports `server-only`. The administration settings page reports whether that key is present. It does not print it.

## Session

`src/proxy.ts` is the Next.js 16 proxy. It calls `supabase.auth.getClaims()` so the session cookie is verified rather than trusted as-is, then refreshes cookies. Server components use the same cookie client. `getSession()` is not used for access control.

After a verified sign-up or sign-in, Chatflow upserts `user_profiles` with the Supabase user id, email, and name. If email confirmation is required, the person is sent to `/verify-email`. Password reset emails redirect to `/reset-password`, where the browser client updates the password with the recovery session.

If the Supabase variables are empty, the forms explain that and do not pretend the account was created.

## Protected routes

The proxy redirects anonymous requests for `/dashboard`, `/admin`, and `/invite` to `/login`.

`/admin` then loads `user_profiles.platform_role` for that verified user id. A missing or `NONE` role is sent back to the workspace. The role is not accepted from the browser.

Organisation permissions are a second check, described in [MULTI-TENANCY.md](MULTI-TENANCY.md).
