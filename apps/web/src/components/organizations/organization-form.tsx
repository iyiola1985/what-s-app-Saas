"use client";

import { COUNTRIES, CURRENCIES } from "@chatflow/shared";
import { BoundForm } from "@/components/forms/bound-form";
import { SelectField, TextField } from "@/components/forms/fields";
import { createOrganizationAction, updateOrganizationAction } from "@/modules/organizations/actions";

export function OrganizationForm({
  mode,
  defaults,
}: {
  mode: "create" | "update";
  defaults?: { name: string; slug: string; country: string; timezone: string; currency: string };
}) {
  const action = mode === "create" ? createOrganizationAction : updateOrganizationAction;
  return (
    <BoundForm action={action} submit={mode === "create" ? "Create organisation" : "Save settings"}>
      <TextField label="Name" name="name" defaultValue={defaults?.name} required />
      <TextField label="Slug" name="slug" defaultValue={defaults?.slug} placeholder="nairobi-studio" />
      <SelectField label="Country" name="country" defaultValue={defaults?.country ?? "KE"}>
        {COUNTRIES.map((country) => (
          <option key={country.code} value={country.code}>
            {country.name}
          </option>
        ))}
      </SelectField>
      <TextField label="Timezone" name="timezone" defaultValue={defaults?.timezone ?? "Africa/Nairobi"} required />
      <SelectField label="Currency" name="currency" defaultValue={defaults?.currency ?? "KES"}>
        {CURRENCIES.map((currency) => (
          <option key={currency} value={currency}>
            {currency}
          </option>
        ))}
      </SelectField>
    </BoundForm>
  );
}
