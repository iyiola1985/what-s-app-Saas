import { apiFailure, apiSuccess } from "@chatflow/shared";
import { NextResponse } from "next/server";
import { apiRequestCount, authenticateApiKey } from "@/modules/developers/service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await authenticateApiKey(request, "contacts:read");
  if (!auth) {
    return NextResponse.json(apiFailure("UNAUTHORIZED", "A valid API key with contacts:read is required."), { status: 401 });
  }
  const requests = await apiRequestCount(auth.organizationId);
  return NextResponse.json(
    apiSuccess({
      organizationId: auth.organizationId,
      scopes: auth.scopes,
      apiRequestsThisMonth: requests,
    }),
  );
}
