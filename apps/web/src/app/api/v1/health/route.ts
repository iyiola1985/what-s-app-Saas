import { getPrisma } from "@chatflow/database";
import { apiSuccess } from "@chatflow/shared";
import { NextResponse } from "next/server";
import { databaseUrl, isSupabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET() {
  let database: "ok" | "missing" | "error" = databaseUrl() ? "error" : "missing";
  if (databaseUrl()) {
    try {
      await getPrisma().$queryRaw`SELECT 1`;
      database = "ok";
    } catch {
      database = "error";
    }
  }
  return NextResponse.json(
    apiSuccess({
      service: "chatflow",
      database,
      supabase: isSupabaseConfigured() ? "configured" : "missing",
    }),
  );
}
