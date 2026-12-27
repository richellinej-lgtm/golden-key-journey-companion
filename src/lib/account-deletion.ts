/** Shared wording and values for the privacy and account deletion pages. */
export const LEGAL_NAME = "Golden Key Concierge LLC";
export const PRIVACY_EMAIL = "support@goldenkeysxm.com";
/** Registered postal address, shown on the privacy and account deletion pages. */
export const REGISTERED_ADDRESS = "30 N Gould St, Ste R, Sheridan WY 82801, United States";
/** Days within which an administrator completes a deletion request. */
export const DELETION_DAYS = 30;

export const DELETED_ITEMS = [
  "Your sign-in: email address, password and any Google or Lovable sign-in link.",
  "Your profile: name, email, phone number, home city and your concierge's notes about you.",
  "Your journey assignments and access settings.",
  "Your experience requests.",
  "Private documents of journeys on which you were the only traveller.",
];

export const KEPT_ITEMS = [
  "Invoices and verified payment records, without your contact details, for as long as accounting and tax law require.",
  "Booking records we need for contracts with suppliers or to resolve a dispute, for the applicable limitation period.",
  "Journeys you shared with other travellers, and their documents, for those travellers.",
  "A record that you asked for deletion and when it was completed.",
];

export type DeletionStatus = "pending" | "withdrawn" | "declined" | "completed";

/** A new request is possible only when no request is waiting. */
export function canRequestDeletion(latest: DeletionStatus | null, isAdmin: boolean): boolean {
  if (isAdmin) return false;
  return latest !== "pending" && latest !== "completed";
}
