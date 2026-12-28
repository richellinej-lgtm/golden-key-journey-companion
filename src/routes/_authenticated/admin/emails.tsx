import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { listClientEmails } from "@/lib/client-emails.functions";
import { EMAIL_TEST_ALLOWLIST, EMAIL_TEST_MODE } from "@/lib/client-emails";
import { AdminHeader } from "@/components/gk/AdminHeader";
import { Button } from "@/components/ui/button";

const emailsQuery = queryOptions({ queryKey: ["admin", "emails"], queryFn: () => listClientEmails(), staleTime: 0 });

export const Route = createFileRoute("/_authenticated/admin/emails")({
  head: () => ({ meta: [{ title: "Email activity — Golden Key Privé" }, { name: "description", content: "Delivery activity of automated client emails." }, { property: "og:title", content: "Email activity — Golden Key Privé" }, { property: "og:description", content: "Delivery activity of automated client emails." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(emailsQuery),
  component: Emails,
  errorComponent: ({ error }: ErrorComponentProps) => <p className="p-10">{error instanceof Error ? error.message : "Email activity could not be loaded."}</p>,
  notFoundComponent: () => <p className="p-10">Not found.</p>,
});

const TYPE_LABEL: Record<string, { label: string; problem: boolean }> = {
  sent: { label: "Sent", problem: false },
  rejected: { label: "Rejected", problem: true },
  bounced: { label: "Bounced", problem: true },
  complained: { label: "Marked as spam", problem: true },
  unsubscribed: { label: "Unsubscribed", problem: false },
  suppressed: { label: "Not sent (recipient blocked)", problem: true },
  rate_limited: { label: "Delayed (hourly limit)", problem: true },
};

function Emails() {
  const { data, refetch, isFetching } = useSuspenseQuery(emailsQuery);
  const router = useRouter();
  const problems = data.events.filter((e) => TYPE_LABEL[e.type]?.problem).length;
  return (
    <div>
      <AdminHeader eyebrow="Accounts" title="Email activity" action={<Button variant="outline" disabled={isFetching} onClick={() => { void refetch(); void router.invalidate(); }}>Refresh</Button>} />
      <p className="-mt-3 mb-6 text-sm"><Link to="/admin/clients" className="underline decoration-gold underline-offset-4">Back to clients</Link></p>
      {EMAIL_TEST_MODE && (
        <div className="mb-6 rounded-sm border border-gold bg-champagne px-5 py-4 text-sm text-navy">
          <p className="font-medium">Test mode is on</p>
          <p className="mt-1">Welcome, payment, journey access, itinerary, request and deletion emails are sent only to: {EMAIL_TEST_ALLOWLIST.join(", ")}. Every other client is skipped. Invitation and password emails are not affected.</p>
        </div>
      )}
      <p className="mb-6 max-w-2xl text-sm text-muted-foreground">
        What the email service recorded for every email this portal sent, newest first{data.historyStartsAt ? `, since ${format(new Date(data.historyStartsAt), "d MMM yyyy")}` : ""}. It shows whether an email was sent, rejected, bounced or blocked; it cannot show whether it was opened. Emails skipped in test mode never reach the service, so they are not listed.
      </p>
      {data.error && <p className="mb-4 text-sm text-destructive">{data.error}</p>}
      {problems > 0 && <p className="mb-4 text-sm text-destructive">{problems} {problems === 1 ? "email needs" : "emails need"} attention below.</p>}
      <ul className="divide-y divide-border rounded-sm border border-border bg-card">
        {data.events.map((e, i) => {
          const t = TYPE_LABEL[e.type] ?? { label: e.type, problem: false };
          return (
            <li key={`${e.at}-${i}`} className="grid gap-1 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-4">
              <div className="min-w-0">
                <p className="truncate font-medium">{e.recipient}</p>
                <p className="text-xs text-muted-foreground">{format(new Date(e.at), "d MMM yyyy, HH:mm")}{e.tags.length ? ` · ${e.tags.join(", ")}` : ""}{e.status && e.status !== e.type ? ` · ${e.status}` : ""}</p>
              </div>
              <span className={`w-fit rounded-sm px-2 py-1 text-xs ${t.problem ? "bg-destructive text-destructive-foreground" : "bg-champagne text-navy"}`}>{t.label}</span>
            </li>
          );
        })}
        {!data.events.length && !data.error && <li className="p-4 text-sm text-muted-foreground">No email activity recorded yet.</li>}
      </ul>
    </div>
  );
}
