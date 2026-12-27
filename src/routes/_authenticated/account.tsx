import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { meQuery } from "@/lib/session";
import { canRequestDeletion, DELETED_ITEMS, DELETION_DAYS, KEPT_ITEMS, PRIVACY_EMAIL } from "@/lib/account-deletion";
import { CONCIERGE_WHATSAPP_LINK } from "@/lib/trip-utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const myDeletionQuery = queryOptions({
  queryKey: ["account", "deletion-request"],
  queryFn: async () => {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return null;
    const { data, error } = await supabase
      .from("account_deletion_requests")
      .select("id, status, requested_at, handled_at, admin_note")
      .eq("user_id", auth.user.id)
      .order("requested_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    return data;
  },
});

export const Route = createFileRoute("/_authenticated/account")({
  head: () => ({
    meta: [
      { title: "Account — Golden Key Privé" },
      { name: "description", content: "Your Golden Key Privé account, privacy and account deletion." },
      { property: "og:title", content: "Account — Golden Key Privé" },
      { property: "og:description", content: "Your account, privacy and account deletion." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(myDeletionQuery),
  component: AccountPage,
});

const day = (iso: string) => format(new Date(iso), "d MMMM yyyy");

function AccountPage() {
  const { data: me } = useSuspenseQuery(meQuery);
  const { data: request } = useSuspenseQuery(myDeletionQuery);
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [reason, setReason] = useState("");

  const refresh = () => qc.invalidateQueries({ queryKey: ["account"] });

  const submit = useMutation({
    mutationFn: async () => {
      if (!me) throw new Error("Please sign in again.");
      const { error: pwErr } = await supabase.auth.signInWithPassword({ email: me.email, password });
      if (pwErr) throw new Error("That password is not correct.");
      const { error } = await supabase.from("account_deletion_requests").insert({ reason: reason.trim() || null });
      if (error) throw new Error("Your request could not be recorded. Please try again or contact your concierge.");
    },
    onSuccess: () => {
      toast.success("Your deletion request has been received.");
      setOpen(false);
      setPassword("");
      setReason("");
      void refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const withdraw = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("withdraw_my_deletion_request");
      if (error || !data) throw new Error("The request could not be withdrawn.");
    },
    onSuccess: () => {
      toast.success("Your deletion request has been withdrawn.");
      void refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const isAdmin = me?.isAdmin ?? false;
  const mayRequest = canRequestDeletion(request?.status ?? null, isAdmin);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 md:px-8 md:py-14">
      <p className="eyebrow text-gold">{isAdmin ? "Administrator" : "Private client"}</p>
      <h1 className="mt-2 text-4xl md:text-5xl">Account</h1>

      <section className="mt-8 rounded-sm border border-border bg-card p-6">
        <h2 className="text-2xl">Your details</h2>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-[8rem_minmax(0,1fr)]">
          <dt className="text-muted-foreground">Name</dt>
          <dd className="min-w-0 break-words">{me?.fullName}</dd>
          <dt className="text-muted-foreground">Email</dt>
          <dd className="min-w-0 break-words">{me?.email}</dd>
        </dl>
        <p className="mt-5 text-sm text-muted-foreground">
          To correct a detail, message your concierge. How we handle your details is explained in our{" "}
          <Link to="/privacy" className="text-foreground underline decoration-gold underline-offset-4">privacy policy</Link>.
        </p>
      </section>

      <section className="mt-6 rounded-sm border border-border bg-card p-6">
        <h2 className="text-2xl">Delete my account</h2>

        {isAdmin && (
          <p className="mt-3 text-sm text-muted-foreground">Administrator accounts are removed by another administrator, not from this screen.</p>
        )}

        {!isAdmin && request?.status === "pending" && (
          <div className="mt-4">
            <p className="rounded-sm bg-champagne px-4 py-3 text-sm text-navy">
              Deletion requested on {day(request.requested_at)}. Your concierge will complete it within {DELETION_DAYS} days. Until then your account stays open and you can withdraw the request. When it is completed, we confirm it by email.
            </p>
            <Button variant="outline" className="mt-4" disabled={withdraw.isPending} onClick={() => withdraw.mutate()}>
              Withdraw my request
            </Button>
          </div>
        )}

        {!isAdmin && request?.status === "declined" && (
          <p className="mt-4 rounded-sm bg-champagne px-4 py-3 text-sm text-navy">
            Your request of {day(request.requested_at)} was not completed{request.admin_note ? `: ${request.admin_note}` : "."} You can ask again or contact your concierge.
          </p>
        )}

        {!isAdmin && mayRequest && (
          <div className="mt-4">
            <p className="text-sm leading-relaxed text-muted-foreground">
              You can ask us to delete your account and the details connected to it. Your concierge completes the request within {DELETION_DAYS} days and contacts you first if a journey is in progress or a balance is open.
            </p>
            <Button variant="outline" className="mt-4 border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground" onClick={() => setOpen(true)}>
              Delete my account
            </Button>
          </div>
        )}

        <p className="mt-5 text-sm text-muted-foreground">
          Questions: <a href={`mailto:${PRIVACY_EMAIL}`} className="text-foreground underline decoration-gold underline-offset-4">{PRIVACY_EMAIL}</a> or{" "}
          <a href={CONCIERGE_WHATSAPP_LINK} target="_blank" rel="noreferrer" className="text-foreground underline decoration-gold underline-offset-4">WhatsApp Golden Key Concierge</a>.
        </p>
      </section>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">Request account deletion</DialogTitle>
            <DialogDescription>Nothing is deleted straight away. Your concierge completes the request within {DELETION_DAYS} days.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 text-sm">
            <div>
              <p className="font-medium">What is deleted</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-muted-foreground">{DELETED_ITEMS.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
            <div>
              <p className="font-medium">What we must keep</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-muted-foreground">{KEPT_ITEMS.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); submit.mutate(); }} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="deletion-reason">Reason (optional)</Label>
              <Textarea id="deletion-reason" maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="deletion-password">Your password, to confirm it is you</Label>
              <Input id="deletion-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
              <p className="text-xs text-muted-foreground">Signed in with Google and never set a password? Use “Forgot password” on the sign-in page first, or contact your concierge.</p>
            </div>
            <Button type="submit" disabled={submit.isPending} className="w-full bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Send deletion request
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
