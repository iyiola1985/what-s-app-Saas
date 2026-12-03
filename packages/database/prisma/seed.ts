import { PLANS } from "@chatflow/shared";
import { getAdminPrisma, disconnectPrisma } from "../src/client";

async function main(): Promise<void> {
  const prisma = getAdminPrisma();
  for (const plan of PLANS) {
    await prisma.plan.upsert({
      where: { code: plan.code },
      update: {
        name: plan.name,
        description: plan.description,
        monthlyPriceCents: plan.monthlyPriceCents,
        currency: plan.currency,
        limits: plan.limits,
        active: true,
      },
      create: {
        code: plan.code,
        name: plan.name,
        description: plan.description,
        monthlyPriceCents: plan.monthlyPriceCents,
        currency: plan.currency,
        limits: plan.limits,
        active: true,
      },
    });
  }
}

main()
  .then(async () => {
    await disconnectPrisma();
  })
  .catch(async (error: unknown) => {
    console.error(error);
    await disconnectPrisma();
    process.exit(1);
  });
