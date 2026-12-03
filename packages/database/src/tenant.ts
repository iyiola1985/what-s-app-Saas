import type { Prisma } from "./generated/prisma/client";
import { getPrisma } from "./client";
import { runBound } from "./context";
import { bindTenant } from "./rls";

export type TenantTransaction = Prisma.TransactionClient;

export async function withTenant<T>(
  organizationId: string,
  userId: string,
  run: (tx: TenantTransaction) => Promise<T>,
): Promise<T> {
  const prisma = getPrisma();
  return runBound(() =>
    prisma.$transaction(async (tx) => {
      await bindTenant(tx, organizationId, userId);
      return run(tx as TenantTransaction);
    }),
  );
}

export { bindTenant };
