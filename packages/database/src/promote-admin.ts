import { disconnectPrisma, getAdminPrisma } from "./client";

const email = process.argv[2]?.trim().toLowerCase();

if (!email) {
  console.error("Usage: npm run admin:promote -- person@example.com");
  process.exit(1);
}

const prisma = getAdminPrisma();
const profile = await prisma.userProfile.findUnique({ where: { email } });

if (!profile) {
  console.error(`No Chatflow profile exists for ${email}. The person must register first.`);
  await disconnectPrisma();
  process.exit(1);
}

await prisma.userProfile.update({
  where: { id: profile.id },
  data: { platformRole: "PLATFORM_ADMIN" },
});
await prisma.auditLog.create({
  data: {
    actorId: profile.id,
    action: "platform.admin_promoted",
    entityType: "user_profile",
    entityId: profile.id,
    metadata: { email },
  },
});

console.log(`Platform administrator access granted to ${email}.`);
await disconnectPrisma();
