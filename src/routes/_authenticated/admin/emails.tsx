import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { meQuery } from "@/lib/session";
import { format } from "date-fns";
import { listClientEmails } from "@/lib/client-emails.functions";
import { EMAIL_KIND_LABEL, EMAIL_LIVE, EMAIL_SWITCH_LABEL, EMAIL_TEST_ALLOWLIST, NOTICE_REASON, type EmailKind, type EmailSwitch } from "@/lib/client-emails";
import { AdminHeader } from "@/components/gk/AdminHeader";
import { Button } from "@/components/ui/button";

const emailsQuery = queryOptions({ queryKey: ["admin", "emails"], queryFn: () => listClientEmails(), staleTime: 0 });
const noticesQuery = queryOptions({
  queryKey: ["admin", "email-notices"],
  staleTime: 0,
  queryFn: async () => {
    const { data, error } = await supabase
      .from("client_email_notices")
      .select("id, kind, outcome, created_at, clients(full_name), trips(title)")
      .is("handled_at", null)
      .order("created_at", { ascending: false })
      .order("id")
      .limit(200);
    if (error) throw error;
    return data;
  },
});

export const Route = createFileRoute("/_authenticated/admin/emails")({
  head: () => ({ meta: [{ title: "Email activity — Golden Key Privé" }, { name: "description", content: "Delivery activity of automated client emails." }, { property: "og:title", content: "Email activity — Golden Key Privé" }, { property: "og:description", content: "Delivery activity of automated client emails." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(emailsQuery), context.queryClient.ensureQueryData(noticesQuery)]),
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
  const { data: notices } = useSuspenseQuery(noticesQuery);
  const { data: me } = useSuspenseQuery(meQuery);
  const qc = useQueryClient();
  const router = useRouter();
  const handled = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("client_email_notices").update({ handled_at: new Date().toISOString(), handled_by: me?.userId ?? null }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Marked as handled."); void qc.invalidateQueries({ queryKey: ["admin", "email-notices"] }); },
    onError: () => toast.error("Could not mark this as handled."),
  });
  const problems = data.events.filter((e) => TYPE_LABEL[e.type]?.problem).length;
  return (
    <div>
      <AdminHeader eyebrow="Accounts" title="Email activity" action={<Button variant="outline" disabled={isFetching} onClick={() => { void refetch(); void qc.invalidateQueries({ queryKey: ["admin", "email-notices"] }); void router.invalidate(); }}>Refresh</Button>} />
      <p className="-mt-3 mb-6 text-sm"><Link to="/admin/clients" className="underline decoration-gold underline-offset-4">Back to clients</Link></p>
      <section className="mb-10" data-testid="email-switches">
        <h2 className="text-2xl">Automated emails</h2>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Each email has its own switch. While it is off, it is sent only to the approved test addresses ({EMAIL_TEST_ALLOWLIST.join(", ")}) and every other client is skipped and listed below. A switch is turned on only after the owner approves it; it cannot be changed from this screen. Invitation and password emails are not affected.
        </p>
        <ul className="mt-4 divide-y divide-border rounded-sm border border-border bg-card">
          {(Object.keys(EMAIL_SWITCH_LABEL) as EmailSwitch[]).map((k) => (
            <li key={k} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 p-4">
              <span className="min-w-0 truncate font-medium">{EMAIL_SWITCH_LABEL[k]}</span>
              <span className={`shrink-0 rounded-sm px-2 py-1 text-xs ${EMAIL_LIVE[k] ? "bg-navy text-ivory" : "border border-gold text-navy"}`}>{EMAIL_LIVE[k] ? "On for all clients" : "Off — test addresses only"}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="mb-10">
        <h2 className="text-2xl">Not sent — for you to follow up</h2>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Every automated email that was held back or could not be sent is listed here, so no client is missed silently. Nothing here is sent later by itself: tell the client personally if needed, then mark the entry as handled.
        </p>
        <ul className="mt-4 divide-y divide-border rounded-sm border border-border bg-card">
          {notices.map((n) => (
            <li key={n.id} data-testid={`notice-${n.id}`} className="grid gap-2 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-4">
              <div className="min-w-0">
                <p className="truncate font-medium">{EMAIL_KIND_LABEL[n.kind as EmailKind] ?? n.kind} · {n.clients?.full_name ?? "Client"}</p>
                <p className="text-xs text-muted-foreground">{format(new Date(n.created_at), "d MMM yyyy, HH:mm")}{n.trips?.title ? ` · ${n.trips.title}` : ""} · {NOTICE_REASON[n.outcome] ?? n.outcome}</p>
              </div>
              <Button size="sm" variant="outline" disabled={handled.isPending} onClick={() => handled.mutate(n.id)}>Mark as handled</Button>
            </li>
          ))}
          {!notices.length && <li className="p-4 text-sm text-muted-foreground">Nothing is waiting.</li>}
        </ul>
      </section>
      <h2 className="mb-2 text-2xl">Sent and recorded by the email service</h2>
      <p className="mb-6 max-w-2xl text-sm text-muted-foreground">
        What the email service recorded for every email this portal sent, newest first{data.historyStartsAt ? `, since ${format(new Date(data.historyStartsAt), "d MMM yyyy")}` : ""}. It shows whether an email was sent, rejected, bounced or blocked; it cannot show whether it was opened. Emails held back while a switch is off never reach the service; they are in the list above.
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
