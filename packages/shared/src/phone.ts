import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js";

export type NormalizedPhone = {
  e164: string;
  countryCallingCode: string;
};

export function normalizePhone(
  input: string,
  country?: string,
): NormalizedPhone | null {
  const region = country && /^[A-Za-z]{2}$/.test(country) ? (country.toUpperCase() as CountryCode) : undefined;
  const parsed = parsePhoneNumberFromString(input.trim(), region);
  if (!parsed || !parsed.isValid()) {
    return null;
  }
  return {
    e164: parsed.number,
    countryCallingCode: parsed.countryCallingCode,
  };
}
