import "server-only";
import { missingEnv } from "@/lib/env";

export type PaymentProviderId = "MPESA" | "STRIPE";

export type ProviderReadiness =
  | { id: PaymentProviderId; configured: false; missing: string[]; message: string }
  | { id: PaymentProviderId; configured: true; implemented: false; message: string };

const MPESA_ENV = ["MPESA_CONSUMER_KEY", "MPESA_CONSUMER_SECRET", "MPESA_SHORTCODE", "MPESA_PASSKEY"] as const;
const STRIPE_ENV = ["STRIPE_SECRET_KEY"] as const;

export function providerReadiness(id: PaymentProviderId): ProviderReadiness {
  if (id === "MPESA") {
    const missing = missingEnv(MPESA_ENV);
    if (missing.length > 0) {
      return {
        id,
        configured: false,
        missing,
        message: "M-Pesa is not configured. Chatflow will not create a payment.",
      };
    }
    return {
      id,
      configured: true,
      implemented: false,
      message: "M-Pesa credentials are present, but checkout is not implemented in this stage. No payment was created.",
    };
  }
  const missing = missingEnv(STRIPE_ENV);
  if (missing.length > 0) {
    return {
      id,
      configured: false,
      missing,
      message: "The international payment provider is not configured. Chatflow will not create a payment.",
    };
  }
  return {
    id,
    configured: true,
    implemented: false,
    message: "Stripe credentials are present, but checkout is not implemented in this stage. No payment was created.",
  };
}

export function anyPaidProviderConfigured(): boolean {
  return providerReadiness("MPESA").configured || providerReadiness("STRIPE").configured;
}
