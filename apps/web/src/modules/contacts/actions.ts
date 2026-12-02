"use server";

import { fieldErrors } from "@chatflow/shared";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { errorState, idleState, runAction, type ActionState } from "@/lib/action";
import { authorized } from "@/modules/organizations/context";
import {
  addContactToList,
  createContact,
  createContactList,
  deleteContact,
  importContacts,
  parseContactForm,
  updateContact,
} from "@/modules/contacts/service";

export async function createContactAction(_prev: ActionState = idleState, formData: FormData): Promise<ActionState> {
  return runAction(async () => {
    const ctx = await authorized("contacts:write");
    const parsed = parseContactForm(formData);
    if (!parsed.success) {
      return errorState("Check the contact.", fieldErrors(parsed.error));
    }
    await createContact(ctx.organizationId, ctx.userId, parsed.data);
    redirect("/dashboard/contacts");
  });
}

export async function updateContactAction(_prev: ActionState = idleState, formData: FormData): Promise<ActionState> {
  return runAction(async () => {
    const ctx = await authorized("contacts:write");
    const id = String(formData.get("id") ?? "");
    const parsed = parseContactForm(formData);
    if (!parsed.success) {
      return errorState("Check the contact.", fieldErrors(parsed.error));
    }
    await updateContact(ctx.organizationId, ctx.userId, id, parsed.data);
    redirect("/dashboard/contacts");
  });
}

export async function deleteContactAction(formData: FormData): Promise<void> {
  const ctx = await authorized("contacts:write");
  await deleteContact(ctx.organizationId, ctx.userId, String(formData.get("id") ?? ""));
  revalidatePath("/dashboard/contacts");
  redirect("/dashboard/contacts");
}

export async function createListAction(_prev: ActionState = idleState, formData: FormData): Promise<ActionState> {
  return runAction(async () => {
    const ctx = await authorized("contacts:write");
    await createContactList(ctx.organizationId, ctx.userId, formData);
    revalidatePath("/dashboard/contacts");
    return { status: "success", message: "Group created." };
  });
}

export async function addToListAction(formData: FormData): Promise<void> {
  const ctx = await authorized("contacts:write");
  await addContactToList(ctx.organizationId, String(formData.get("contactId") ?? ""), String(formData.get("listId") ?? ""));
  revalidatePath("/dashboard/contacts");
}

export async function importContactsAction(_prev: ActionState = idleState, formData: FormData): Promise<ActionState> {
  return runAction(async () => {
    const ctx = await authorized("contacts:write");
    const csv = String(formData.get("csv") ?? "");
    const results = await importContacts(ctx.organizationId, ctx.userId, csv);
    const saved = results.filter((row) => row.status === "saved").length;
    const rejected = results.length - saved;
    return {
      status: rejected > 0 ? "error" : "success",
      message: `${saved} row(s) saved. ${rejected} row(s) rejected. A phone number alone is stored as unknown consent.`,
    };
  });
}
