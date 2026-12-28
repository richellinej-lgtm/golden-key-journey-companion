/** Marks an image value stored as a private file path rather than a public address. */
export const PRIVATE_PREFIX = "private:";

/** The stored file path of an uploaded journey photo, or null for anything else (public images, documents). */
export function photoPath(value: string | null | undefined): string | null {
  if (!value || !value.startsWith(PRIVATE_PREFIX)) return null;
  const path = value.slice(PRIVATE_PREFIX.length);
  return /^[0-9a-f-]{36}\/photos\/[^/]+$/i.test(path) ? path : null;
}

/** File paths of the candidate photos that no reservation or journey cover uses any more. */
export function unusedPhotoPaths(candidates: (string | null | undefined)[], stillUsed: (string | null | undefined)[]): string[] {
  const used = new Set(stillUsed.filter(Boolean));
  const paths = candidates.filter((v) => !used.has(v)).map(photoPath).filter((p): p is string => p !== null);
  return [...new Set(paths)];
}
