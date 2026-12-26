/** Addresses an invitation email may lead to. Anything else falls back to the primary address. */
export const PRIMARY_ORIGIN = "https://goldenkeyjourney.com";
export const APPROVED_ORIGINS: readonly string[] = [
  PRIMARY_ORIGIN,
  "https://www.goldenkeyjourney.com",
  "https://golden-key-journey-companion.lovable.app",
  "https://id-preview--bde72190-29d3-4238-9bfc-6f3c04aa8de5.lovable.app",
];

export function approvedOrigin(candidate: string | undefined | null): string {
  if (!candidate) return PRIMARY_ORIGIN;
  try {
    const origin = new URL(candidate).origin;
    return APPROVED_ORIGINS.includes(origin) ? origin : PRIMARY_ORIGIN;
  } catch {
    return PRIMARY_ORIGIN;
  }
}
