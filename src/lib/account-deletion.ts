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
  "The reason you gave with your request, if you gave one.",
  "Our notes about emails to you that were held back or could not be sent, and the once-only sending records.",
];

export const KEPT_ITEMS = [
  "Invoices and verified payment records, without your contact details, for as long as accounting and tax law require.",
  "Booking records we need for contracts with suppliers or to resolve a dispute, for the applicable limitation period.",
  "Journeys you shared with other travellers, and their documents, for those travellers.",
  "Where we must keep your invoices, your profile without your name and contact details. Nothing else stays attached to it apart from those invoices and payment records.",
  "Itineraries of your journeys, as booking records without a link to your profile.",
  "A record that you asked for deletion and when it was completed.",
];

/** What an account deletion cannot remove straight away. Periods come from the hosting provider's documentation only. */
export const NOT_REMOVED_AT_ONCE = [
  "Backups. Our hosting provider takes a daily backup of the database. Details we have deleted can remain in a backup until that backup expires, which the provider's documentation gives as about 14 days.",
  "Security logs. The hosting provider's logs of sign-ins and requests hold IP addresses, browser or device descriptions and account numbers. We cannot erase them for one person. The provider has told us that it keeps these logs for as long as it needs them to run and secure its service, and longer while it investigates an incident, and then deletes or anonymises them on a rolling basis; it has given us no fixed period, so we cannot state one. According to its documentation, records of requests to the website's server can be read back for up to 180 days; that is not a date of erasure.",
  "Email records. Our hosting provider keeps a record of each email we sent you (your address, the kind of email, the time and whether the mail service accepted it, which does not show that it reached your inbox), including the confirmation of your deletion. Deleting your account does not automatically remove these provider-held records. Our team can look back 14 days in this history; that is only how far we can see. The provider does not publish how long it keeps its own copy, so we cannot state a period.",
  "Emails and WhatsApp conversations with your concierge. They are held outside the app and are not removed by an account deletion. Write to us if you have a question about them.",
];

/** The only reasons for which private documents of a client's own journey may be kept after deletion. */
export const KEEP_REASONS = {
  supplier_contract: "Booking record needed for a contract with a supplier",
  dispute: "Open dispute, claim or refund",
  legal: "Accounting, tax or other legal requirement",
} as const;
export type KeepReason = keyof typeof KEEP_REASONS;

export function isKeepReason(v: unknown): v is KeepReason {
  return typeof v === "string" && Object.hasOwn(KEEP_REASONS, v);
}

/** Documents are deleted unless a legitimate reason to keep them is stated. */
export function canCompleteDeletion(deleteDocuments: boolean, keepReason: unknown): boolean {
  return deleteDocuments || isKeepReason(keepReason);
}

/** The confirmation sent to the client's own address once the deletion is completed. */
export function deletionConfirmationEmail(completedOn: string, keptReason: KeepReason | null) {
  const kept = keptReason
    ? `\n\nSome booking documents of your journey are kept for the following reason: ${KEEP_REASONS[keptReason].toLowerCase()}. Golden Key Concierge reviews them and deletes them by hand when the documented reason for retention no longer applies; deletion is not automatic.`
    : "";
  return {
    subject: "Your Golden Key Privé account has been deleted",
    body:
      `Hello,\n\nWe confirm that your Golden Key Privé account was deleted on ${completedOn}, as you requested. ` +
      "Your sign-in, profile, journey assignments and experience requests have been removed.\n\n" +
      "As our privacy policy explains, invoices and verified payment records are kept without your contact details for as long as accounting and tax law require." +
      kept +
      `\n\nThis is the last message we send to this address about your account. Questions: ${PRIVACY_EMAIL}.\n\n${LEGAL_NAME}`,
  };
}

export type DeletionStatus = "pending" | "withdrawn" | "declined" | "completed";

/** A new request is possible only when no request is waiting. */
export function canRequestDeletion(latest: DeletionStatus | null, isAdmin: boolean): boolean {
  if (isAdmin) return false;
  return latest !== "pending" && latest !== "completed";
}

/** Minutes after confirming the password within which the database accepts a deletion request. */
export const PASSWORD_CONFIRM_MINUTES = 5;

/** What the client is told when a deletion request is not recorded. */
export function deletionRequestError(error: { message?: string; code?: string } | null | undefined): string {
  if (error?.message?.includes("password_confirmation_required")) return "Please enter your password again to confirm it is you.";
  if (error?.code === "23505") return "A deletion request is already waiting.";
  return "Your request could not be recorded. Please try again or contact your concierge.";
}
