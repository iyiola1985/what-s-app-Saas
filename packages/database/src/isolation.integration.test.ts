import { afterAll, describe, expect, it } from "vitest";
import { contactLookupWhere } from "@chatflow/shared";
import { disconnectPrisma, getPrisma } from "./client";

const databaseUrl = process.env.DATABASE_URL;
const describeWithDatabase = databaseUrl ? describe : describe.skip;

describeWithDatabase("database tenant isolation", () => {
  const stamp = `iso-${Date.now()}`;
  let orgA = "";
  let orgB = "";
  let contactA = "";
  let contactB = "";
  let userId = "";

  afterAll(async () => {
    if (!databaseUrl) {
      return;
    }
    const prisma = getPrisma();
    await prisma.organization.deleteMany({ where: { slug: { in: [`${stamp}-a`, `${stamp}-b`] } } });
    if (userId) {
      await prisma.userProfile.deleteMany({ where: { id: userId } });
    }
    await disconnectPrisma();
  });

  it("does not update or return another organisation's contact", async () => {
    const prisma = getPrisma();
    const user = await prisma.userProfile.create({
      data: { id: crypto.randomUUID(), email: `${stamp}@example.com`, fullName: "Isolation" },
    });
    userId = user.id;
    const organizationA = await prisma.organization.create({
      data: { name: "A", slug: `${stamp}-a`, country: "KE", timezone: "Africa/Nairobi", currency: "KES" },
    });
    const organizationB = await prisma.organization.create({
      data: { name: "B", slug: `${stamp}-b`, country: "KE", timezone: "Africa/Nairobi", currency: "KES" },
    });
    orgA = organizationA.id;
    orgB = organizationB.id;
    const first = await prisma.contact.create({
      data: { organizationId: orgA, phoneE164: "+254700111111", optInStatus: "UNKNOWN" },
    });
    const second = await prisma.contact.create({
      data: { organizationId: orgB, phoneE164: "+254700222222", optInStatus: "UNKNOWN" },
    });
    contactA = first.id;
    contactB = second.id;

    const visible = await prisma.contact.findFirst({ where: contactLookupWhere(orgA, contactB) });
    expect(visible).toBeNull();

    const crossed = await prisma.contact.updateMany({
      where: contactLookupWhere(orgA, contactB),
      data: { firstName: "leaked" },
    });
    expect(crossed.count).toBe(0);

    const untouched = await prisma.contact.findFirst({ where: contactLookupWhere(orgB, contactB) });
    expect(untouched?.firstName).toBeNull();
    expect(contactA).not.toBe(contactB);

    const visibleToRole = await prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe("SET LOCAL ROLE chatflow_app");
      await tx.$executeRaw`SELECT set_config('app.current_org_id', ${orgA}, true)`;
      return tx.$queryRaw<{ id: string }[]>`
        SELECT id::text AS id
        FROM contacts
        WHERE id = ${contactA}::uuid OR id = ${contactB}::uuid
      `;
    });
    expect(visibleToRole.map((row) => row.id)).toEqual([contactA]);
  });
});
