export const DEFAULT_CONCIERGE_PHONE = "17215840828";

export function conciergeLink(assignedPhone?: string | null) {
  const cleaned = assignedPhone?.replace(/[+\s().-]/g, "") ?? "";
  const phone = /^[1-9]\d{6,14}$/.test(cleaned) ? cleaned : DEFAULT_CONCIERGE_PHONE;
  return `https://wa.me/${phone}`;
}
