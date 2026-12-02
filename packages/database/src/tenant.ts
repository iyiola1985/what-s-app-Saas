import type { Prisma, PrismaClient } from "./generated/prisma/client";
import { getPrisma } from "./client";

export type TenantTransaction = Prisma.TransactionClient;

export async function withTenant<T>(
  organizationId: string,
  userId: string,
  run: (tx: TenantTransaction) => Promise<T>,
): Promise<T> {
  const prisma = getPrisma();
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('app.current_org_id', ${organizationId}, true)`;
    await tx.$executeRaw`SELECT set_config('app.current_user_id', ${userId}, true)`;
    return run(tx);
  });
}

export type { PrismaClient };
