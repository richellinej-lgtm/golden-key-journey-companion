/** Journey access rule, mirrored from the database (public.can_view_trip / deposit_met) for display only. */
export type AccessStatus = "auto" | "granted" | "revoked";
export type AccessState = "deactivated" | "revoked" | "granted" | "paid_in_full" | "deposit" | "awaiting";

/** Share of the amount owed that must be verified before a journey opens. */
export const DEPOSIT_SHARE = 0.5;

export type InvoiceLike = { client_id: string | null; amount: number | string; amount_paid: number | string; currency?: string; cancelled_at?: string | null };

/** A traveller with invoices of their own is judged on those; otherwise on the shared booking invoices. Cancelled invoices never count. */
export function applicableInvoices<T extends InvoiceLike>(invoices: T[], clientId: string): T[] {
  const live = invoices.filter((i) => !i.cancelled_at);
  const own = live.filter((i) => i.client_id === clientId);
  return own.length ? own : live.filter((i) => i.client_id === null);
}

export const ACCESS_LABEL: Record<AccessState, string> = {
  deactivated: "Client deactivated",
  revoked: "Revoked",
  granted: "Granted by administrator",
  paid_in_full: "Active · paid in full",
  deposit: "Active · deposit received",
  awaiting: "Awaiting deposit",
};

export function travellerAccess(input: { status: AccessStatus; enabled: boolean; invoices: InvoiceLike[]; clientId: string }) {
  const mine = applicableInvoices(input.invoices, input.clientId);
  const due = mine.reduce((s, i) => s + Number(i.amount), 0);
  const verified = mine.reduce((s, i) => s + Number(i.amount_paid), 0);
  const depositMet = due > 0 && verified >= DEPOSIT_SHARE * due;
  const state: AccessState = !input.enabled
    ? "deactivated"
    : input.status === "revoked"
      ? "revoked"
      : input.status === "granted"
        ? "granted"
        : !depositMet
          ? "awaiting"
          : verified >= due
            ? "paid_in_full"
            : "deposit";
  return {
    state,
    label: ACCESS_LABEL[state],
    canView: state === "granted" || state === "paid_in_full" || state === "deposit",
    due,
    verified,
    depositNeeded: Math.max(0, DEPOSIT_SHARE * due - verified),
    currency: mine[0]?.currency ?? "USD",
    ownInvoices: mine.some((i) => i.client_id === input.clientId),
  };
}

/** A client whose account an administrator switched off sees only the notice and their account page. Administrators are never switched off this way. */
export function portalSwitchedOff(p: { isAdmin: boolean; client: { access_enabled: boolean } | null }): boolean {
  return !p.isAdmin && p.client !== null && !p.client.access_enabled;
}
