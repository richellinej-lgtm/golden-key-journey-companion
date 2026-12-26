/** Pure payment arithmetic; values are stored as decimal(12,2) in the existing database. */
export type PaymentAmounts = {
  amount: number;
  amount_paid: number;
  currency: string;
};

const cents = (amount: number): number | null => {
  const scaled = Math.round(amount * 100);
  return Number.isFinite(amount) &&
    amount >= 0 &&
    Number.isSafeInteger(scaled) &&
    Math.abs(amount - scaled / 100) < 0.000001
    ? scaled
    : null;
};

export function paymentBalance(amount: number, received: number): number {
  const total = cents(amount);
  const paid = cents(received);
  return total === null || paid === null ? NaN : Math.max(0, total - paid) / 100;
}

export function summarizePayments(payments: readonly PaymentAmounts[]) {
  const byCurrency = new Map<string, { total: number; received: number; credited: number }>();
  let valid = true;
  for (const payment of payments) {
    const currency = payment.currency.trim().toUpperCase();
    const total = cents(Number(payment.amount));
    const received = cents(Number(payment.amount_paid));
    if (!/^[A-Z]{3}$/.test(currency) || total === null || received === null) {
      valid = false;
      continue;
    }
    const entry = byCurrency.get(currency) ?? { total: 0, received: 0, credited: 0 };
    entry.total += total;
    entry.received += received;
    // Any excess against a single instalment must be allocated manually, not silently applied to another.
    entry.credited += Math.min(total, received);
    byCurrency.set(currency, entry);
  }
  const currencies = [...byCurrency.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([currency, value]) => ({
      currency,
      total: value.total / 100,
      received: value.received / 100,
      outstanding: (value.total - value.credited) / 100,
      depositRequired: Math.ceil(value.total / 2) / 100,
      depositMet: value.total > 0 && value.credited >= Math.ceil(value.total / 2),
    }));
  return {
    valid,
    currencies,
    depositMet: valid && currencies.length > 0 && currencies.every((c) => c.depositMet),
  };
}

export function receiptStatus(
  amount: number,
  received: number,
  overdue: boolean,
): "pending" | "partial" | "paid" | "overdue" {
  const total = cents(amount);
  const paid = cents(received);
  if (total === null || total <= 0 || paid === null || paid > total)
    throw new Error("Enter a valid received amount between zero and the scheduled total.");
  if (paid === total) return "paid";
  if (paid > 0) return "partial";
  return overdue ? "overdue" : "pending";
}

export function isExternalHttpsLink(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}
