import "server-only";
import { getPrisma, withTenant, type Prisma } from "@chatflow/database";
import {
  contactInputSchema,
  contactListSchema,
  contactLookupWhere,
  evaluateLimit,
  normalizePhone,
  parseCsv,
  requireTenantRecord,
  resolveImportConsent,
  type OptInStatus,
} from "@chatflow/shared";
import { AppError } from "@/lib/action";
import { recordAudit } from "@/modules/audit/service";
import { currentPlanCode } from "@/modules/billing/service";
import { readContactForOrg } from "@/modules/contacts/access";

const PAGE_SIZE = 20;

export function contactPageSize(): number {
  return PAGE_SIZE;
}

function tagsFrom(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map(String);
  }
  return String(value ?? "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

export function parseContactForm(formData: FormData) {
  return contactInputSchema.safeParse({
    phone: formData.get("phone"),
    country: String(formData.get("country") ?? "") || undefined,
    firstName: String(formData.get("firstName") ?? ""),
    lastName: String(formData.get("lastName") ?? ""),
    email: String(formData.get("email") ?? ""),
    tags: tagsFrom(formData.get("tags")),
    notes: String(formData.get("notes") ?? ""),
    optInStatus: formData.get("optInStatus"),
    consentSource: String(formData.get("consentSource") ?? ""),
  });
}

async function assertContactCapacity(organizationId: string): Promise<void> {
  const plan = await currentPlanCode(organizationId);
  const used = await getPrisma().contact.count({ where: { organizationId, deletedAt: null } });
  const limit = evaluateLimit(plan, "contacts", used);
  if (!limit.allowed) {
    throw new AppError("LIMIT", `The ${plan} plan allows ${limit.limit} contacts.`);
  }
}

export async function listContacts(input: {
  organizationId: string;
  q?: string;
  optIn?: string;
  tag?: string;
  listId?: string;
  page: number;
}) {
  const optInStatus: OptInStatus | undefined =
    input.optIn === "UNKNOWN" || input.optIn === "OPTED_IN" || input.optIn === "OPTED_OUT" ? input.optIn : undefined;
  const where: Prisma.ContactWhereInput = {
    organizationId: input.organizationId,
    deletedAt: null,
    ...(optInStatus ? { optInStatus } : {}),
    ...(input.tag ? { tags: { has: input.tag } } : {}),
    ...(input.listId ? { listMembers: { some: { contactListId: input.listId, organizationId: input.organizationId } } } : {}),
    ...(input.q
      ? {
          OR: [
            { phoneE164: { contains: input.q } },
            { firstName: { contains: input.q, mode: "insensitive" as const } },
            { lastName: { contains: input.q, mode: "insensitive" as const } },
            { email: { contains: input.q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };
  const prisma = getPrisma();
  const [total, items, lists] = await Promise.all([
    prisma.contact.count({ where }),
    prisma.contact.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (input.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.contactList.findMany({
      where: { organizationId: input.organizationId, deletedAt: null },
      include: { _count: { select: { members: true } } },
      orderBy: { name: "asc" },
    }),
  ]);
  return { total, items, lists, pageSize: PAGE_SIZE };
}

export async function getContact(organizationId: string, id: string) {
  const prisma = getPrisma();
  return readContactForOrg(
    {
      findById: (contactId) => prisma.contact.findFirst({ where: contactLookupWhere(organizationId, contactId) }),
    },
    organizationId,
    id,
  );
}

type ContactWrite = {
  phoneE164: string;
  countryCode: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  tags: string[];
  notes?: string;
  optInStatus: OptInStatus;
  consentSource: string | null;
  consentAt: Date | null;
};

function toWrite(input: {
  phone: string;
  country?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  tags: string[];
  notes?: string;
  optInStatus: OptInStatus;
  consentSource?: string;
  consentAt?: Date | null;
}): ContactWrite {
  const phone = normalizePhone(input.phone, input.country);
  if (!phone) {
    throw new AppError("PHONE", "Enter a valid phone number, including the country code when it is not local.");
  }
  const consentAt = input.optInStatus === "UNKNOWN" ? null : (input.consentAt ?? new Date());
  return {
    phoneE164: phone.e164,
    countryCode: phone.countryCallingCode,
    firstName: input.firstName,
    lastName: input.lastName,
    email: input.email || undefined,
    tags: input.tags,
    notes: input.notes,
    optInStatus: input.optInStatus,
    consentSource: input.optInStatus === "UNKNOWN" ? null : (input.consentSource ?? null),
    consentAt,
  };
}

export async function createContact(organizationId: string, userId: string, input: Parameters<typeof toWrite>[0]) {
  const data = toWrite(input);
  return withTenant(organizationId, userId, async (tx) => {
    const existing = await tx.contact.findUnique({
      where: { organizationId_phoneE164: { organizationId, phoneE164: data.phoneE164 } },
    });
    if (existing && !existing.deletedAt) {
      throw new AppError("DUPLICATE", "A contact with this number already exists.");
    }
    await assertContactCapacity(organizationId);
    const contact = existing
      ? await tx.contact.update({
          where: { id: existing.id },
          data: { ...data, deletedAt: null },
        })
      : await tx.contact.create({ data: { organizationId, ...data } });
    await tx.auditLog.create({
      data: {
        organizationId,
        actorId: userId,
        action: existing ? "contact.restored" : "contact.created",
        entityType: "contact",
        entityId: contact.id,
      },
    });
    return requireTenantRecord(contact, organizationId);
  });
}

export async function updateContact(
  organizationId: string,
  userId: string,
  id: string,
  input: Parameters<typeof toWrite>[0],
) {
  const data = toWrite(input);
  return withTenant(organizationId, userId, async (tx) => {
    const current = await tx.contact.findFirst({ where: contactLookupWhere(organizationId, id) });
    if (!requireTenantRecord(current, organizationId)) {
      throw new AppError("NOT_FOUND", "Contact not found.");
    }
    const updated = await tx.contact.updateMany({
      where: contactLookupWhere(organizationId, id),
      data,
    });
    if (updated.count !== 1) {
      throw new AppError("NOT_FOUND", "Contact not found.");
    }
    await tx.auditLog.create({
      data: {
        organizationId,
        actorId: userId,
        action: "contact.updated",
        entityType: "contact",
        entityId: id,
      },
    });
  });
}

export async function deleteContact(organizationId: string, userId: string, id: string) {
  await withTenant(organizationId, userId, async (tx) => {
    const result = await tx.contact.updateMany({
      where: contactLookupWhere(organizationId, id),
      data: { deletedAt: new Date() },
    });
    if (result.count !== 1) {
      throw new AppError("NOT_FOUND", "Contact not found.");
    }
    await tx.auditLog.create({
      data: {
        organizationId,
        actorId: userId,
        action: "contact.deleted",
        entityType: "contact",
        entityId: id,
      },
    });
  });
}

export async function createContactList(organizationId: string, userId: string, formData: FormData) {
  const parsed = contactListSchema.safeParse({
    name: formData.get("name"),
    description: String(formData.get("description") ?? ""),
  });
  if (!parsed.success) {
    throw new AppError("VALIDATION", "Enter a group name.");
  }
  const list = await getPrisma().contactList.create({
    data: { organizationId, name: parsed.data.name, description: parsed.data.description },
  });
  await recordAudit({
    organizationId,
    actorId: userId,
    action: "contact_list.created",
    entityType: "contact_list",
    entityId: list.id,
  });
  return list;
}

export async function addContactToList(organizationId: string, contactId: string, listId: string) {
  const prisma = getPrisma();
  const [contact, list] = await Promise.all([
    prisma.contact.findFirst({ where: contactLookupWhere(organizationId, contactId) }),
    prisma.contactList.findFirst({ where: { id: listId, organizationId, deletedAt: null } }),
  ]);
  if (!requireTenantRecord(contact, organizationId) || !list || list.organizationId !== organizationId) {
    throw new AppError("NOT_FOUND", "The contact and group must belong to this organisation.");
  }
  await prisma.contactListMember.upsert({
    where: { contactListId_contactId: { contactListId: listId, contactId } },
    update: {},
    create: { organizationId, contactListId: listId, contactId },
  });
}

export async function importContacts(organizationId: string, userId: string, csv: string) {
  if (csv.length > 1_000_000) {
    throw new AppError("CSV_TOO_LARGE", "CSV imports are limited to 1 MB in this stage.");
  }
  const rows = parseCsv(csv).slice(0, 500);
  const importedAt = new Date();
  const results: { row: number; status: string; detail: string }[] = [];
  for (const [index, row] of rows.entries()) {
    const consent = resolveImportConsent(
      {
        optInStatus: row.opt_in_status ?? row.optinstatus,
        consentSource: row.consent_source ?? row.consentsource,
        consentAt: row.consent_at ?? row.consentat,
      },
      importedAt,
    );
    if (!consent.ok) {
      results.push({ row: index + 2, status: "rejected", detail: consent.message });
      continue;
    }
    const phone = row.phone ?? row.phone_e164 ?? row.mobile ?? "";
    try {
      await createContact(organizationId, userId, {
        phone,
        country: row.country || undefined,
        firstName: row.first_name || row.firstname || undefined,
        lastName: row.last_name || row.lastname || undefined,
        email: row.email || undefined,
        tags: tagsFrom(row.tags),
        notes: row.notes || undefined,
        optInStatus: consent.consent.status,
        consentSource: consent.consent.source ?? undefined,
        consentAt: consent.consent.at,
      });
      results.push({ row: index + 2, status: "saved", detail: consent.consent.status });
    } catch (error) {
      results.push({
        row: index + 2,
        status: "rejected",
        detail: error instanceof AppError ? error.message : "Could not save this row.",
      });
    }
  }
  return results;
}
