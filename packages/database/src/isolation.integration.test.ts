import { afterAll, describe, expect, it } from "vitest";
import { enterTenant } from "./context";
import { disconnectPrisma, getPrisma } from "./client";

const databaseUrl = process.env.DATABASE_APP_URL;
const describeWithDatabase = databaseUrl ? describe : describe.skip;

describeWithDatabase("application tenant isolation", () => {
  const stamp = `iso-${Date.now()}`;
  const userId = crypto.randomUUID();
  const orgA = crypto.randomUUID();
  const orgB = crypto.randomUUID();
  let contactA = "";
  let contactB = "";
  let conversationB = "";
  let messageB = "";

  function asOrg(organizationId: string) {
    enterTenant({ userId, organizationId });
  }

  afterAll(async () => {
    if (!databaseUrl) {
      return;
    }
    const prisma = getPrisma();
    for (const organizationId of [orgA, orgB]) {
      asOrg(organizationId);
      await prisma.organization.deleteMany({ where: { id: organizationId } });
    }
    enterTenant({ userId, organizationId: null });
    await prisma.userProfile.deleteMany({ where: { id: userId } });
    enterTenant({ userId: "", organizationId: null });
    await disconnectPrisma();
  });

  it("uses the restricted role and hides another organisation's records", async () => {
    const prisma = getPrisma();
    const who = await prisma.$queryRaw<Array<{ current_user: string }>>`SELECT current_user`;
    expect(who[0]?.current_user).toBe("chatflow_app");

    enterTenant({ userId, organizationId: null });
    await prisma.userProfile.create({
      data: { id: userId, email: `${stamp}@example.com`, fullName: "Isolation" },
    });

    for (const [organizationId, slug, phone] of [
      [orgA, `${stamp}-a`, "+254711000001"],
      [orgB, `${stamp}-b`, "+254711000002"],
    ] as const) {
      asOrg(organizationId);
      await prisma.organization.create({
        data: {
          id: organizationId,
          name: slug,
          slug,
          country: "KE",
          timezone: "Africa/Nairobi",
          currency: "KES",
          members: { create: { userId, role: "OWNER" } },
        },
      });
      const contact = await prisma.contact.create({
        data: { organizationId, phoneE164: phone, optInStatus: "UNKNOWN" },
      });
      if (organizationId === orgA) {
        contactA = contact.id;
      } else {
        contactB = contact.id;
      }
    }

    asOrg(orgB);
    const conversation = await prisma.conversation.create({
      data: { organizationId: orgB, contactId: contactB },
    });
    conversationB = conversation.id;
    const message = await prisma.message.create({
      data: {
        organizationId: orgB,
        conversationId: conversation.id,
        direction: "INBOUND",
        body: "private",
      },
    });
    messageB = message.id;

    asOrg(orgA);
    expect(await prisma.contact.findFirst({ where: { id: contactB } })).toBeNull();
    expect((await prisma.contact.updateMany({ where: { id: contactB }, data: { firstName: "leaked" } })).count).toBe(0);
    expect((await prisma.contact.deleteMany({ where: { id: contactB } })).count).toBe(0);
    expect(await prisma.conversation.findFirst({ where: { id: conversationB } })).toBeNull();
    expect(await prisma.message.findFirst({ where: { id: messageB } })).toBeNull();
    expect((await prisma.message.updateMany({ where: { id: messageB }, data: { body: "leaked" } })).count).toBe(0);
    expect((await prisma.message.deleteMany({ where: { id: messageB } })).count).toBe(0);

    asOrg(orgB);
    expect((await prisma.contact.findFirst({ where: { id: contactB } }))?.firstName).toBeNull();
    expect((await prisma.message.findFirst({ where: { id: messageB } }))?.body).toBe("private");

    enterTenant({ userId: "", organizationId: null });
    expect(await prisma.contact.findMany({ where: { id: { in: [contactA, contactB] } } })).toEqual([]);
    expect((await prisma.contact.deleteMany({ where: { id: contactA } })).count).toBe(0);
    expect(await prisma.conversation.findMany({ where: { id: conversationB } })).toEqual([]);
    expect(await prisma.message.findMany({ where: { id: messageB } })).toEqual([]);
  }, 60_000);
});
