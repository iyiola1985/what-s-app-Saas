const ALLOWED_PREFIXES = ["/dashboard", "/admin", "/invite"] as const;

export function safeNextPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\") || value.includes("://")) {
    return "/dashboard";
  }
  const allowed = ALLOWED_PREFIXES.some((prefix) => value === prefix || value.startsWith(`${prefix}/`));
  return allowed ? value : "/dashboard";
}
