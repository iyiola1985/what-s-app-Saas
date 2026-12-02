import "server-only";
import { missingEnv } from "@/lib/env";

const REQUIRED = ["META_APP_ID", "META_APP_SECRET", "META_EMBEDDED_SIGNUP_CONFIG_ID", "CREDENTIAL_ENCRYPTION_KEY"] as const;

export type EmbeddedSignupReadiness = {
  ready: boolean;
  missing: string[];
  appId: string | null;
  configId: string | null;
  message: string;
};

export function getEmbeddedSignupReadiness(): EmbeddedSignupReadiness {
  const missing = missingEnv(REQUIRED);
  return {
    ready: missing.length === 0,
    missing,
    appId: process.env.META_APP_ID?.trim() || null,
    configId: process.env.META_EMBEDDED_SIGNUP_CONFIG_ID?.trim() || null,
    message:
      missing.length === 0
        ? "Meta app settings are present. The Embedded Signup callback and token exchange are not implemented in this stage, so Chatflow will not mark an account as connected."
        : "WhatsApp Cloud API credentials are missing. Chatflow will not start Embedded Signup or store a connection.",
  };
}

export async function exchangeEmbeddedSignupCode(): Promise<never> {
  throw new Error("Meta Embedded Signup token exchange is not implemented in Stage 1.");
}
