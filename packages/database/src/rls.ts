import type { Prisma } from "./generated/prisma/client";

export async function bindTenant(
  tx: object,
  organizationId: string,
  userId: string,
): Promise<void> {
  const client = tx as Prisma.TransactionClient;
  await client.$executeRaw`SELECT set_config('app.current_org_id', ${organizationId}, true)`;
  await client.$executeRaw`SELECT set_config('app.current_user_id', ${userId}, true)`;
}
