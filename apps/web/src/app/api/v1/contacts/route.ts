import { apiFailure, apiSuccess, contactInputSchema, fieldErrors, tenantIdFromAuth } from "@chatflow/shared";
import { NextResponse } from "next/server";
import { AppError } from "@/lib/action";
import { createContact, listContacts } from "@/modules/contacts/service";
import { authenticateApiKey } from "@/modules/developers/service";

export const dynamic = "force-dynamic";

function unauthorized() {
  return NextResponse.json(apiFailure("UNAUTHORIZED", "A valid API key is required."), { status: 401 });
}

export async function GET(request: Request) {
  const auth = await authenticateApiKey(request, "contacts:read");
  if (!auth) {
    return unauthorized();
  }
  const url = new URL(request.url);
  const organizationId = tenantIdFromAuth(auth.organizationId);
  const page = Number(url.searchParams.get("page") ?? "1");
  const result = await listContacts({
    organizationId,
    q: url.searchParams.get("q") ?? undefined,
    optIn: url.searchParams.get("optIn") ?? undefined,
    tag: url.searchParams.get("tag") ?? undefined,
    page: Number.isInteger(page) && page > 0 ? page : 1,
  });
  return NextResponse.json(
    apiSuccess({
      items: result.items.map((contact) => ({
        id: contact.id,
        phoneE164: contact.phoneE164,
        countryCode: contact.countryCode,
        firstName: contact.firstName,
        lastName: contact.lastName,
        email: contact.email,
        tags: contact.tags,
        optInStatus: contact.optInStatus,
        consentSource: contact.consentSource,
        consentAt: contact.consentAt,
      })),
      total: result.total,
      page: Number.isInteger(page) && page > 0 ? page : 1,
    }),
  );
}

export async function POST(request: Request) {
  const auth = await authenticateApiKey(request, "contacts:write");
  if (!auth) {
    return NextResponse.json(apiFailure("UNAUTHORIZED", "A valid API key with contacts:write is required."), {
      status: 401,
    });
  }
  const body: unknown = await request.json().catch(() => null);
  const parsed = contactInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(apiFailure("VALIDATION", "Contact payload is invalid.", fieldErrors(parsed.error)), {
      status: 422,
    });
  }
  const organizationId = tenantIdFromAuth(auth.organizationId);
  try {
    const contact = await createContact(organizationId, auth.actorId, parsed.data);
    return NextResponse.json(apiSuccess({ id: contact?.id, optInStatus: contact?.optInStatus }), { status: 201 });
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json(apiFailure(error.code, error.message), { status: 400 });
    }
    console.error(error);
    return NextResponse.json(apiFailure("CONTACT_CREATE_FAILED", "Contact was not created."), { status: 400 });
  }
}
