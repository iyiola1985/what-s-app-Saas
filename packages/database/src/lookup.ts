import { getPrisma } from "./client";

export async function slugIsTaken(slug: string): Promise<boolean> {
  const rows = await getPrisma().$queryRaw<Array<{ taken: boolean }>>`
    SELECT public.chatflow_slug_taken(${slug}) AS taken
  `;
  return Boolean(rows[0]?.taken);
}

export async function profileIdForEmail(email: string): Promise<string | null> {
  const rows = await getPrisma().$queryRaw<Array<{ id: string | null }>>`
    SELECT public.chatflow_profile_id_for_email(${email}) AS id
  `;
  return rows[0]?.id ?? null;
}

export type ApiKeyLookup = {
  id: string;
  organization_id: string;
  scopes: string[];
  revoked_at: Date | null;
  created_by_id: string;
};

export async function apiKeyByHash(hash: string): Promise<ApiKeyLookup | null> {
  const rows = await getPrisma().$queryRaw<ApiKeyLookup[]>`
    SELECT id, organization_id, scopes, revoked_at, created_by_id
    FROM public.chatflow_api_key_by_hash(${hash})
  `;
  return rows[0] ?? null;
}

export type InvitationLookup = {
  id: string;
  organization_id: string;
  email: string;
  role: "OWNER" | "ADMIN" | "MANAGER" | "AGENT" | "DEVELOPER" | "VIEWER";
  status: "PENDING" | "ACCEPTED" | "REVOKED" | "EXPIRED";
  expires_at: Date;
};

export async function invitationByTokenHash(hash: string): Promise<InvitationLookup | null> {
  const rows = await getPrisma().$queryRaw<InvitationLookup[]>`
    SELECT id, organization_id, email, role, status, expires_at
    FROM public.chatflow_invitation_by_token(${hash})
  `;
  return rows[0] ?? null;
}

export type PhoneRoute = {
  organization_id: string;
  phone_row_id: string;
};

export async function phoneRoute(phoneNumberId: string): Promise<PhoneRoute | null> {
  const rows = await getPrisma().$queryRaw<PhoneRoute[]>`
    SELECT organization_id, phone_row_id
    FROM public.chatflow_phone_route(${phoneNumberId})
  `;
  return rows[0] ?? null;
}
