import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { completeAccountDeletion } from "@/lib/account-deletion.functions";
import { canCompleteDeletion, deletionConfirmationEmail, DELETION_DAYS, isKeepReason, KEEP_REASONS, type KeepReason } from "@/lib/account-deletion";
import { businessDay, type EmailOutcome } from "@/lib/client-emails";
import { AdminHeader } from "@/components/gk/AdminHeader";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const deletionsQuery = queryOptions({
  queryKey: ["admin", "deletions"],
  queryFn: async () => {
    const [r, c, p] = await Promise.all([
      supabase.from("account_deletion_requests").select("*").order("requested_at", { ascending: false }),
      supabase.from("clients").select("id, user_id, full_name, email, trip_clients(trip_id)"),
      supabase.from("payments").select("client_id").not("client_id", "is", null),
    ]);
    if (r.error) throw r.error;
    const byUser = new Map((c.data ?? []).filter((x) => x.user_id).map((x) => [x.user_id, x]));
    const invoiced = new Set((p.data ?? []).map((x) => x.client_id));
    return r.data.map((x) => {
      const client = byUser.get(x.user_id);
      return {
        ...x,
        name: client?.full_name ?? null,
        email: client?.email ?? null,
        journeys: client?.trip_clients.length ?? 0,
        hasInvoices: client ? invoiced.has(client.id) : false,
      };
    });
  },
});

export const Route = createFileRoute("/_authenticated/admin/deletions")({
  head: () => ({ meta: [{ title: "Deletion requests — Golden Key Privé" }, { name: "description", content: "Client account deletion requests." }, { property: "og:title", content: "Deletion requests — Golden Key Privé" }, { property: "og:description", content: "Client account deletion requests." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(deletionsQuery),
  component: Deletions,
});

const day = (iso: string) => format(new Date(iso), "d MMM yyyy");
const STATUS_LABEL = { pending: "Waiting", withdrawn: "Withdrawn by client", declined: "Declined", completed: "Completed" } as const;

function Deletions() {
  const { data } = useSuspenseQuery(deletionsQuery);
  const qc = useQueryClient();
  const complete = useServerFn(completeAccountDeletion);
  const [target, setTarget] = useState<{ id: string; name: string; mode: "complete" | "decline" } | null>(null);
  const [withDocs, setWithDocs] = useState(true);
  const [note, setNote] = useState("");
  const [keepReason, setKeepReason] = useState<KeepReason | null>(null);
  const [confirm, setConfirm] = useState<{ id: string; email: string; keptReason: KeepReason | null; why: EmailOutcome; reason: string } | null>(null);

  const done = () => { setTarget(null); setNote(""); setWithDocs(true); setKeepReason(null); void qc.invalidateQueries({ queryKey: ["admin"] }); };

  const run = useMutation({
    mutationFn: (v: { requestId: string; deleteDocuments: boolean; keepReason?: KeepReason }) => complete({ data: v }),
    onSuccess: (r, v) => {
      (r.ok ? toast.success : toast.error)(r.message);
      done();
      if (!r.ok) return;
      if (r.confirmation === "sent") toast.success("The confirmation email was sent to the client automatically.");
      else if (r.confirmEmail) setConfirm({ id: v.requestId, email: r.confirmEmail, keptReason: v.keepReason ?? null, why: r.confirmation, reason: r.confirmationReason });
      else if (r.confirmation !== "already") toast.error("No confirmation email was sent and the address could not be read. Please tell the client yourself.");
    },
    onError: () => toast.error("The deletion could not be completed."),
  });
  const markSent = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("account_deletion_requests").update({ confirmation_sent_at: new Date().toISOString() }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Confirmation recorded."); setConfirm(null); void qc.invalidateQueries({ queryKey: ["admin"] }); },
    onError: () => toast.error("The confirmation could not be recorded."),
  });
  const mail = confirm ? deletionConfirmationEmail(businessDay(Date.now()), confirm.keptReason) : null;
  const decline = useMutation({
    mutationFn: async (v: { id: string; note: string }) => {
      const { error } = await supabase.from("account_deletion_requests").update({ status: "declined", admin_note: v.note.trim() || null }).eq("id", v.id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Request declined. The client sees your note on their Account screen."); done(); },
    onError: () => toast.error("The request could not be declined."),
  });

  return (
    <div>
      <AdminHeader eyebrow="Accounts" title="Deletion requests" action={<Link to="/admin/clients" className="text-sm underline decoration-gold underline-offset-4">Back to clients</Link>} />
      <p className="mb-6 max-w-2xl text-sm text-muted-foreground">
        Clients ask for deletion from their Account screen. Complete each request within {DELETION_DAYS} days. Completing removes the sign-in, profile, assignments and experience requests; invoices and verified payments are always kept. Private documents of a journey only that client was on are deleted unless you state a reason to keep them, and the client is sent a confirmation by email when the deletion is completed. If the automatic email cannot be sent, you are asked to send it yourself.
      </p>
      <ul className="space-y-3">
        {data.map((r) => {
          const name = r.name ?? (r.status === "completed" ? "Deleted account" : "Account without a client record");
          return (
            <li key={r.id} className="grid gap-4 rounded-sm border border-border bg-card p-5 sm:grid-cols-[minmax(0,1fr)_auto]">
              <div className="min-w-0">
                <p className="truncate font-serif text-xl">{name}</p>
                {r.email && <p className="truncate text-sm text-muted-foreground">{r.email}</p>}
                <p className="mt-1 text-sm">
                  Requested {day(r.requested_at)} · <span className="font-medium">{STATUS_LABEL[r.status]}</span>
                  {r.handled_at && r.status !== "pending" ? ` ${day(r.handled_at)}` : ""}
                </p>
                {r.status === "pending" && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {r.journeys} assigned {r.journeys === 1 ? "journey" : "journeys"} · {r.hasInvoices ? "has invoices of their own: the profile will be stripped of name and contact details and the invoices kept" : "no invoices of their own: the profile will be removed"}
                  </p>
                )}
                {r.reason && <p className="mt-2 text-sm italic">“{r.reason}”</p>}
                {r.admin_note && <p className="mt-2 text-sm">Note: {r.admin_note}</p>}
                {r.status === "completed" && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {r.outcome === "anonymised" ? "Invoices kept without contact details." : "Profile removed."} {r.login_removed_at ? "Sign-in removed." : "Sign-in not removed yet."}
                    {isKeepReason(r.documents_kept_reason) ? ` Private documents kept: ${KEEP_REASONS[r.documents_kept_reason].toLowerCase()}.` : ""}
                    {r.confirmation_sent_at ? ` Confirmation sent to the client ${day(r.confirmation_sent_at)}.` : " Confirmation to the client not recorded."}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-start gap-2">
                {r.status === "pending" && (
                  <>
                    <Button size="sm" className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => setTarget({ id: r.id, name, mode: "complete" })}>Complete deletion</Button>
                    <Button size="sm" variant="outline" onClick={() => setTarget({ id: r.id, name, mode: "decline" })}>Decline</Button>
                  </>
                )}
                {r.status === "completed" && !r.login_removed_at && (
                  <Button size="sm" variant="outline" disabled={run.isPending} onClick={() => run.mutate({ requestId: r.id, deleteDocuments: false, ...(isKeepReason(r.documents_kept_reason) ? { keepReason: r.documents_kept_reason } : {}) })}>Remove sign-in</Button>
                )}
              </div>
            </li>
          );
        })}
        {!data.length && <li className="text-muted-foreground">No deletion requests.</li>}
      </ul>

      <Dialog open={target !== null} onOpenChange={(o) => { if (!o) setTarget(null); }}>
        <DialogContent>
          {target?.mode === "complete" && (
            <>
              <DialogHeader>
                <DialogTitle className="font-serif text-2xl">Delete {target.name}?</DialogTitle>
                <DialogDescription>This cannot be undone. The client will no longer be able to sign in. Invoices and verified payment records are kept.</DialogDescription>
              </DialogHeader>
              <div className="flex items-start gap-3">
                <Checkbox id="with-docs" checked={withDocs} onCheckedChange={(v) => setWithDocs(v === true)} className="mt-0.5" />
                <Label htmlFor="with-docs" className="text-sm font-normal leading-relaxed">Also delete the private documents of journeys only this client was on. Untick only when they must be kept for one of the reasons below.</Label>
              </div>
              {!withDocs && (
                <div className="space-y-2">
                  <p className="text-sm font-medium">Reason for keeping the documents</p>
                  <RadioGroup value={keepReason ?? ""} onValueChange={(v) => setKeepReason(isKeepReason(v) ? v : null)}>
                    {Object.entries(KEEP_REASONS).map(([key, label]) => (
                      <div key={key} className="flex items-center gap-3">
                        <RadioGroupItem id={`keep-${key}`} value={key} />
                        <Label htmlFor={`keep-${key}`} className="text-sm font-normal">{label}</Label>
                      </div>
                    ))}
                  </RadioGroup>
                  <p className="text-sm text-muted-foreground">The reason is recorded and named in the client's confirmation. Delete the documents once it no longer applies.</p>
                </div>
              )}
              <Button disabled={run.isPending || !canCompleteDeletion(withDocs, keepReason)} className="w-full bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => run.mutate({ requestId: target.id, deleteDocuments: withDocs, ...(!withDocs && keepReason ? { keepReason } : {}) })}>
                Delete this account permanently
              </Button>
            </>
          )}
          {target?.mode === "decline" && (
            <>
              <DialogHeader>
                <DialogTitle className="font-serif text-2xl">Decline this request?</DialogTitle>
                <DialogDescription>The account stays as it is. The client sees your note and can ask again.</DialogDescription>
              </DialogHeader>
              <div className="space-y-1.5">
                <Label htmlFor="decline-note">Note for the client</Label>
                <Textarea id="decline-note" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
              </div>
              <Button disabled={decline.isPending} className="w-full bg-navy text-ivory" onClick={() => decline.mutate({ id: target.id, note })}>Decline request</Button>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={confirm !== null} onOpenChange={(o) => { if (!o) setConfirm(null); }}>
        <DialogContent>
          {confirm && mail && (
            <>
              <DialogHeader>
                <DialogTitle className="font-serif text-2xl">Send the confirmation</DialogTitle>
                <DialogDescription>
                  <span className="font-medium text-foreground">No confirmation email has been sent yet.</span>{" "}
                  {confirm.why === "test_mode" ? "Deletion confirmations are not switched on yet and this address is not on the approved test list. " : confirm.why === "suppressed" ? "This address has unsubscribed or bounced. " : "The automatic email could not be sent. "}
                  The account is deleted. Confirm it to the client at <span className="break-all font-medium text-foreground">{confirm.email}</span>. This address is not stored: once you close this window it is no longer shown.
                </DialogDescription>
              </DialogHeader>
              <a
                href={`mailto:${confirm.email}?subject=${encodeURIComponent(mail.subject)}&body=${encodeURIComponent(mail.body)}`}
                className="block rounded-sm bg-navy px-4 py-2.5 text-center text-sm text-ivory hover:bg-navy-deep"
              >
                Open the confirmation email
              </a>
              <Button variant="outline" disabled={markSent.isPending} className="w-full" onClick={() => markSent.mutate(confirm.id)}>I have sent it myself</Button>
              <p className="text-xs text-muted-foreground">Press this only after your own email has left; it records the confirmation as sent. Reason noted: {confirm.reason || confirm.why}.</p>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
