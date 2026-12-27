// Public wording comes from the published Golden Key Privé deletion page.
export const PRIVACY_URL = "https://goldenkeyjourney.com/privacy";
export const DELETION_URL = "https://goldenkeyjourney.com/delete-account";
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
export type DeletionRequest = {
  id: string;
  status: DeletionStatus;
  requested_at: string;
  handled_at: string | null;
  admin_note: string | null;
};
export function canRequestDeletion(status: DeletionStatus | null): boolean {
  return status !== "pending" && status !== "completed";
}
export function isDuplicateDeletion(code: string | undefined, httpStatus: number): boolean {
  return code === "23505" || httpStatus === 409;
}
export function isAuthenticatedApiFailure(path: string, status: number, bearer: string | null) {
  return status === 401 && !!bearer && /^\/(rest|storage|functions)\/v1(?:\/|$)/.test(path);
}
