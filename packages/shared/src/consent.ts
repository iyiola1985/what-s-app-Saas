export const optInStatuses = ["UNKNOWN", "OPTED_IN", "OPTED_OUT"] as const;

export type OptInStatus = (typeof optInStatuses)[number];

export type ResolvedConsent = {
  status: OptInStatus;
  source: string | null;
  at: Date | null;
};

export type ConsentResult =
  | { ok: true; consent: ResolvedConsent }
  | { ok: false; message: string };

function clean(value: string | undefined): string {
  return (value ?? "").trim();
}

export function resolveImportConsent(
  row: {
    optInStatus?: string;
    consentSource?: string;
    consentAt?: string;
  },
  importedAt: Date,
): ConsentResult {
  const statusRaw = clean(row.optInStatus).toUpperCase();
  const source = clean(row.consentSource);
  const atRaw = clean(row.consentAt);

  if (!statusRaw) {
    return { ok: true, consent: { status: "UNKNOWN", source: null, at: null } };
  }

  if (statusRaw !== "UNKNOWN" && statusRaw !== "OPTED_IN" && statusRaw !== "OPTED_OUT") {
    return {
      ok: false,
      message: "opt_in_status must be UNKNOWN, OPTED_IN, or OPTED_OUT.",
    };
  }

  if (statusRaw === "UNKNOWN") {
    return { ok: true, consent: { status: "UNKNOWN", source: null, at: null } };
  }

  if (!source) {
    return {
      ok: false,
      message: "consent_source is required when opt_in_status is OPTED_IN or OPTED_OUT.",
    };
  }

  let at = importedAt;
  if (atRaw) {
    const parsed = new Date(atRaw);
    if (Number.isNaN(parsed.getTime())) {
      return { ok: false, message: "consent_at is not a valid date." };
    }
    at = parsed;
  }

  return {
    ok: true,
    consent: { status: statusRaw, source, at },
  };
}
