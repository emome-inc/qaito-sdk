export type SplitPersonName = { readonly familyName: string; readonly givenName: string };

export function splitPersonName(full: string | null | undefined): SplitPersonName {
  const parts = (full ?? "").trim().split(/[\s　]+/).filter(Boolean);
  if (parts.length === 0) return { familyName: "", givenName: "" };
  return { familyName: parts[0]!, givenName: parts.slice(1).join(" ") };
}

export function normalizePersonName(input: string): string {
  return input.replace(/\s+/g, " ").trim();
}
