# Multi-tenancy

An organisation has a name, a unique slug, a country, a timezone, a currency, and a JSON settings object. The creator becomes `OWNER` and receives the Free subscription.

A person can belong to several organisations. The active one is the `chatflow_org` httpOnly cookie. Switching organisation checks that the signed-in profile has a membership before the cookie is written. If the cookie points at an organisation the person has left, the first remaining membership is used.

## Roles

`OWNER`, `ADMIN`, `MANAGER`, `AGENT`, `DEVELOPER`, and `VIEWER`.

Permissions live in `packages/shared/src/permissions.ts`. `OWNER` has every permission. `ADMIN` has every permission except deleting the organisation. Managers operate contacts, campaigns, inbox, and automations. Agents work the inbox. Developers manage keys and webhooks. Viewers read.

`authorized(permission)` loads the membership from Postgres and throws before a mutation if the role does not include that permission. Navigation hides links the role cannot use. Hiding a link is not the access check.

## Isolation

Tenant services take `organizationId` from that membership. Contact reads go through `readContactForOrg`, which drops a row whose organisation does not match, and through `contactLookupWhere`, which puts the organisation id in the database filter. Updates use `updateMany` with both the record id and the organisation id, so a foreign id changes zero rows.

API handlers call `tenantIdFromAuth`. The Zod contact schema strips an `organizationId` field if a client sends one.

The automated test `packages/database/src/isolation.integration.test.ts` creates two organisations and asserts:

- a lookup scoped to organisation A does not return organisation B's contact
- an update scoped to A does not modify B's contact
- under row-level security as `chatflow_app`, organisation A sees only its own row

Invitations store a hash of the token. The raw link is shown once because email delivery is not configured. Accepting the invitation requires a session whose email matches the invitation.

Seat and contact limits come from the plan catalog and the live row counts.
