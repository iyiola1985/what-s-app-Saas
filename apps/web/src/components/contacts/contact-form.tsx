"use client";

import { COUNTRIES } from "@chatflow/shared";
import { BoundForm } from "@/components/forms/bound-form";
import { AreaField, SelectField, TextField } from "@/components/forms/fields";
import { createContactAction, updateContactAction } from "@/modules/contacts/actions";

export function ContactForm({
  mode,
  defaults,
}: {
  mode: "create" | "update";
  defaults?: {
    id?: string;
    phone: string;
    country: string;
    firstName: string;
    lastName: string;
    email: string;
    tags: string;
    notes: string;
    optInStatus: string;
    consentSource: string;
  };
}) {
  const action = mode === "create" ? createContactAction : updateContactAction;
  return (
    <BoundForm action={action} submit={mode === "create" ? "Save contact" : "Update contact"}>
      {defaults?.id ? <input type="hidden" name="id" value={defaults.id} /> : null}
      <TextField label="Phone" name="phone" defaultValue={defaults?.phone} required />
      <SelectField label="Country" name="country" defaultValue={defaults?.country || "KE"}>
        {COUNTRIES.map((country) => (
          <option key={country.code} value={country.code}>
            {country.name}
          </option>
        ))}
      </SelectField>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="First name" name="firstName" defaultValue={defaults?.firstName} />
        <TextField label="Last name" name="lastName" defaultValue={defaults?.lastName} />
      </div>
      <TextField label="Email" name="email" type="email" defaultValue={defaults?.email} />
      <TextField label="Tags" name="tags" defaultValue={defaults?.tags} placeholder="retail, nairobi" />
      <SelectField label="Consent" name="optInStatus" defaultValue={defaults?.optInStatus ?? "UNKNOWN"}>
        <option value="UNKNOWN">Unknown — do not treat as opted in</option>
        <option value="OPTED_IN">Opted in</option>
        <option value="OPTED_OUT">Opted out</option>
      </SelectField>
      <TextField
        label="Consent source"
        name="consentSource"
        defaultValue={defaults?.consentSource}
        placeholder="Required unless consent is unknown"
      />
      <AreaField label="Notes" name="notes" defaultValue={defaults?.notes} />
    </BoundForm>
  );
}
