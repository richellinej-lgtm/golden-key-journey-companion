import { createFileRoute, Link, notFound, useNavigate, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { BadgeCheck, Eye, Mail, Plus, Trash2, Upload, Pencil, Copy, FileText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { tripDetailQuery, openDocument } from "@/lib/trip-queries";
import { duplicateTrip, removeTripDocument, removeUnusedPhotos, uploadTripFile } from "@/lib/admin-actions";
import { meQuery } from "@/lib/session";
import { fileCount, type RotationCause } from "@/lib/document-rotation";
import { photoPath } from "@/lib/trip-photos";
import { useAccessWatch } from "@/hooks/use-access-watch";
import { travellerAccess, type AccessStatus } from "@/lib/access";
import { EMAIL_LIVE, businessDay, businessToday, outcomeMessage, type EmailResult } from "@/lib/client-emails";
import { getItineraryAudience, notifyItineraryUpdate, sendAccessEmailsForTrip, sendPaymentEmails } from "@/lib/client-emails.functions";
import { CANCEL_BLOCKER_MESSAGE, VOID_DETAIL_LABEL, VOID_REASON_LABEL, actorLabel, businessMoment, cancelBlocker, correctionPatch, isVoidReason, voidReasonPatch } from "@/lib/payment-records";
import type { Tables } from "@/integrations/supabase/types";
import { CATEGORIES, CATEGORY_LABEL, fmtDate, fmtMoney, fmtTime, type Item, type Payment, type Trip } from "@/lib/trip-utils";
import { PRIVATE_PREFIX, PrivateImage } from "@/components/gk/PrivateImage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const clientsLite = queryOptions({
  queryKey: ["admin", "clients-lite"],
  queryFn: async () => (await supabase.from("clients").select("id, full_name, email, access_enabled").order("full_name")).data ?? [],
});
const assignmentsQuery = (tripId: string) =>
  queryOptions({
    queryKey: ["admin", "assign", tripId],
    queryFn: async () => (await supabase.from("trip_clients").select("client_id, access_status").eq("trip_id", tripId)).data ?? [],
  });
type Receipt = Tables<"payment_receipts">;
const receiptChangesQuery = (receiptId: string) =>
  queryOptions({
    queryKey: ["admin", "receipt-changes", receiptId],
    queryFn: async () => {
      const { data, error } = await supabase.from("payment_receipt_changes").select("id, field, old_value, new_value, changed_by, changed_at").eq("receipt_id", receiptId).order("changed_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
const receiptsQuery = (tripId: string) =>
  queryOptions({
    queryKey: ["admin", "receipts", tripId],
    queryFn: async () => {
      const { data, error } = await supabase.from("payment_receipts").select("*, payments!inner(trip_id)").eq("payments.trip_id", tripId).order("verified_at");
      if (error) throw error;
      return data;
    },
  });

export const Route = createFileRoute("/_authenticated/admin/trips/$tripId")({
  head: () => ({ meta: [{ title: "Edit itinerary — Golden Key Privé" }, { name: "description", content: "Edit itinerary." }, { property: "og:title", content: "Edit itinerary" }, { property: "og:description", content: "Edit itinerary." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: async ({ context, params }) => {
    const [d] = await Promise.all([
      context.queryClient.ensureQueryData(tripDetailQuery(params.tripId)),
      context.queryClient.ensureQueryData(clientsLite),
      context.queryClient.ensureQueryData(assignmentsQuery(params.tripId)),
      context.queryClient.ensureQueryData(receiptsQuery(params.tripId)),
    ]);
    if (!d.trip) throw notFound();
  },
  component: Editor,
  notFoundComponent: () => <p className="p-10">Itinerary not found. <Link to="/admin/trips" className="text-gold underline">Back</Link></p>,
  errorComponent: ({ error }: ErrorComponentProps) => <p className="p-10">{error instanceof Error ? error.message : "Something went wrong."}</p>,
});

function useRefresh(tripId: string) {
  const qc = useQueryClient();
  return () => Promise.all([qc.invalidateQueries({ queryKey: ["trip", tripId] }), qc.invalidateQueries({ queryKey: ["admin"] }), qc.invalidateQueries({ queryKey: ["trips"] })]);
}

/** Tells the administrator what happened to each email. An email problem is only reported; it never undoes the action. */
function reportEmails(kind: string, results: EmailResult[]) {
  for (const r of results) {
    const m = outcomeMessage(kind, r);
    if (m) toast[m.tone](m.text);
  }
}

/** After an action that can open a journey, emails the travellers whose access has just opened. */
function useAccessEmails(tripId: string) {
  const send = useServerFn(sendAccessEmailsForTrip);
  return async () => {
    try {
      reportEmails("Journey access", (await send({ data: { tripId } })).access);
    } catch {
      toast.error("The journey access emails could not be checked. Nothing else was affected.");
    }
  };
}

const MOVE_CAUSE: Record<RotationCause | "rollback", string> = {
  revoked: "traveller revoked",
  account_off: "client account switched off",
  unpublished: "journey unpublished",
  payment_voided: "payment voided",
  traveller_removed: "traveller removed",
  payment_rule: "switched to the payment rule",
  invoice_changed: "invoice changed",
  client_removed: "client removed",
  retry: "tried again",
  rollback: "moved back",
};
const docMovesQuery = (tripId: string) =>
  queryOptions({
    queryKey: ["admin", "doc-moves", tripId],
    queryFn: async () => {
      const { data, error } = await supabase.from("document_address_changes").select("id, document_id, kind, old_path, cause, outcome, changed_at").eq("trip_id", tripId).order("changed_at", { ascending: false }).limit(300);
      if (error) throw error;
      return data;
    },
  });

function Editor() {
  const { tripId } = Route.useParams();
  const { data } = useSuspenseQuery(tripDetailQuery(tripId));
  const trip = data.trip!;
  const navigate = useNavigate();
  const refresh = useRefresh(tripId);
  const del = useMutation({
    mutationFn: async () => { const { error } = await supabase.from("trips").delete().eq("id", tripId); if (error) throw error; },
    onSuccess: async () => { await refresh(); navigate({ to: "/admin/trips" }); },
    onError: () => toast.error("This journey could not be deleted. A journey with recorded payments is kept on file: archive it instead."),
  });
  const tpl = useMutation({
    mutationFn: () => duplicateTrip(tripId, { asTemplate: true, title: `Template · ${trip.title}` }),
    onSuccess: async (t) => { toast.success("Saved as template"); await refresh(); navigate({ to: "/admin/trips/$tripId", params: { tripId: t.id } }); },
  });

  return (
    <div className="space-y-10">
      <div className="grid gap-4 border-b border-border pb-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div className="min-w-0">
          <Link to="/admin/trips" className="eyebrow text-gold">← Itineraries</Link>
          <h1 className="mt-1 truncate text-3xl md:text-4xl">{trip.title}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline"><Link to="/admin/preview/$tripId" params={{ tripId }}><Eye className="size-4" />Preview</Link></Button>
          {!trip.is_template && <Button variant="outline" onClick={() => tpl.mutate()}><Copy className="size-4" />Save as template</Button>}
          <Button variant="ghost" aria-label="Delete itinerary" onClick={() => confirm("Delete this itinerary permanently?") && del.mutate()}><Trash2 className="size-4" /></Button>
        </div>
      </div>
      <Details trip={trip} />
      {!trip.is_template && <Assign tripId={tripId} payments={data.payments} published={trip.status === "published"} />}
      <Items tripId={tripId} items={data.items} canNotify={!trip.is_template} />
      {!trip.is_template && <Documents tripId={tripId} docs={data.docs} photos={[trip.cover_image_url, ...data.items.map((i) => i.image_url)]} />}
      {!trip.is_template && <Payments tripId={tripId} payments={data.payments} />}
    </div>
  );
}

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-sm border border-border bg-card p-5 md:p-7">
      <div className="mb-5 flex items-center justify-between gap-3"><h2 className="text-2xl">{title}</h2>{action}</div>
      {children}
    </section>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block space-y-1.5"><span className="text-sm font-medium">{label}</span>{children}</label>;
}

function Details({ trip }: { trip: Trip }) {
  const refresh = useRefresh(trip.id);
  const accessEmails = useAccessEmails(trip.id);
  const access = useAccessWatch();
  const [f, setF] = useState(trip);
  const set = <K extends keyof Trip>(k: K, v: Trip[K]) => setF((p) => ({ ...p, [k]: v }));
  // When the cover is given a new address after access was withdrawn, a form that still shows the old one follows it,
  // and an untouched cover is never written, so a later save cannot put an old address back.
  const [knownCover, setKnownCover] = useState(trip.cover_image_url);
  if (trip.cover_image_url !== knownCover) {
    setKnownCover(trip.cover_image_url);
    if (f.cover_image_url === knownCover) set("cover_image_url", trip.cover_image_url);
  }
  const save = useMutation({
    mutationFn: async (patch?: Partial<Trip>) => {
      const v = { ...f, ...patch };
      const closes = trip.status === "published" && !trip.is_template && (v.status !== "published" || v.is_template);
      const change = async () => {
        const { error } = await supabase.from("trips").update({
          title: v.title, destination: v.destination, country: v.country, start_date: v.start_date || null, end_date: v.end_date || null,
          summary: v.summary, ...(v.cover_image_url !== knownCover ? { cover_image_url: v.cover_image_url } : {}), concierge_name: v.concierge_name, concierge_whatsapp: v.concierge_whatsapp,
          status: v.status, is_template: v.is_template, updated_at: new Date().toISOString(),
        }).eq("id", trip.id);
        if (error) throw error;
      };
      await (closes ? access.watch("unpublished", { tripId: trip.id }, change) : change());
    },
    onSuccess: (_d, patch) => {
      toast.success("Saved");
      void refresh();
      const v = { ...f, ...patch };
      if (v.cover_image_url !== trip.cover_image_url) void removeUnusedPhotos([trip.cover_image_url]);
      if (v.status === "published" && !v.is_template) void accessEmails();
    },
    onError: () => toast.error("Could not save."),
  });
  async function onCover(file: File) {
    try {
      const path = await uploadTripFile(trip.id, file, "photos");
      // A photo uploaded a moment ago and replaced before saving is not kept.
      if (f.cover_image_url !== trip.cover_image_url) void removeUnusedPhotos([f.cover_image_url]);
      set("cover_image_url", PRIVATE_PREFIX + path);
      toast.success("Photo uploaded — remember to save");
    } catch { toast.error("Upload failed"); }
  }
  const published = f.status === "published";
  return (
    <Section
      title="Journey details"
      action={!trip.is_template && (
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={published} onCheckedChange={(c) => { const s = c ? "published" : "draft"; set("status", s); save.mutate({ status: s }); }} />
          {published ? "Published to client" : "Draft"}
        </label>
      )}
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Title"><Input value={f.title} onChange={(e) => set("title", e.target.value)} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Destination"><Input value={f.destination} onChange={(e) => set("destination", e.target.value)} /></Field>
          <Field label="Country"><Input value={f.country ?? ""} onChange={(e) => set("country", e.target.value)} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Start date"><Input type="date" value={f.start_date ?? ""} onChange={(e) => set("start_date", e.target.value)} /></Field>
          <Field label="End date"><Input type="date" value={f.end_date ?? ""} onChange={(e) => set("end_date", e.target.value)} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Concierge name"><Input value={f.concierge_name ?? ""} onChange={(e) => set("concierge_name", e.target.value)} /></Field>
          <Field label="Concierge WhatsApp (with country code)"><Input value={f.concierge_whatsapp ?? ""} onChange={(e) => set("concierge_whatsapp", e.target.value)} /></Field>
        </div>
        <Field label="Welcome summary"><Textarea rows={3} value={f.summary ?? ""} onChange={(e) => set("summary", e.target.value)} /></Field>
        <div className="space-y-2">
          <span className="text-sm font-medium">Cover photograph</span>
          <div className="flex items-center gap-3">
            {f.cover_image_url && <PrivateImage src={f.cover_image_url} alt="" className="h-16 w-28 rounded-sm object-cover" />}
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-sm border border-border px-3 py-2 text-sm hover:border-gold">
              <Upload className="size-4" />Upload<input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && onCover(e.target.files[0])} />
            </label>
          </div>
        </div>
      </div>
      <div className="mt-5 flex items-center justify-between">
        <label className="flex items-center gap-2 text-sm"><Switch checked={f.is_template} onCheckedChange={(c) => set("is_template", c)} />Reusable template</label>
        <Button onClick={() => save.mutate(undefined)} disabled={save.isPending} className="bg-navy text-ivory">Save details</Button>
      </div>
    </Section>
  );
}

function Assign({ tripId, payments, published }: { tripId: string; payments: Payment[]; published: boolean }) {
  const { data: clients } = useSuspenseQuery(clientsLite);
  const { data: assigned } = useSuspenseQuery(assignmentsQuery(tripId));
  const refresh = useRefresh(tripId);
  const accessEmails = useAccessEmails(tripId);
  const access = useAccessWatch();
  const toggle = useMutation({
    mutationFn: async ({ id, on }: { id: string; on: boolean }) => {
      if (on) {
        const { error } = await supabase.from("trip_clients").insert({ trip_id: tripId, client_id: id });
        if (error) throw error;
        return;
      }
      await access.watch("traveller_removed", { tripId }, async () => {
        const { error } = await supabase.from("trip_clients").delete().eq("trip_id", tripId).eq("client_id", id);
        if (error) throw error;
      });
    },
    onSuccess: (_d, v) => { void refresh(); if (v.on) void accessEmails(); },
  });
  const setStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: AccessStatus }) => {
      const change = async () => {
        const { error } = await supabase.from("trip_clients").update({ access_status: status }).eq("trip_id", tripId).eq("client_id", id);
        if (error) throw error;
      };
      // Granting never takes a journey away; revoking and returning to the payment rule can.
      await (status === "granted" ? change() : access.watch(status === "revoked" ? "revoked" : "payment_rule", { tripId }, change));
    },
    onSuccess: (_d, v) => { toast.success("Access updated"); void refresh(); if (v.status !== "revoked") void accessEmails(); },
    onError: () => toast.error("Could not change access."),
  });
  const travellers = assigned.flatMap((a) => {
    const c = clients.find((x) => x.id === a.client_id);
    return c ? [{ client: c, status: a.access_status, access: travellerAccess({ status: a.access_status, enabled: c.access_enabled, invoices: payments, clientId: c.id }) }] : [];
  });
  return (
    <Section title="Travellers & access">
      <p className="-mt-3 mb-4 text-sm text-muted-foreground">Select the travellers for this journey. A traveller sees it once it is published and a 50% deposit or full payment has been verified below — or when you grant access yourself. Each traveller is emailed once, when their access opens.</p>
      <div className="flex flex-wrap gap-2">
        {clients.map((c) => {
          const on = assigned.some((a) => a.client_id === c.id);
          return (
            <button key={c.id} onClick={() => toggle.mutate({ id: c.id, on: !on })} aria-pressed={on}
              className={`rounded-full border px-4 py-2 text-sm transition-colors ${on ? "border-navy bg-navy text-ivory" : "border-border hover:border-gold"}`}>
              {c.full_name}
            </button>
          );
        })}
      </div>
      {travellers.length > 0 && (
        <ul className="mt-6 divide-y divide-border border-t border-border">
          {travellers.map(({ client, status, access }) => (
            <li key={client.id} data-testid={`traveller-${client.id}`} className="grid gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <div className="min-w-0">
                <p className="truncate font-medium">{client.full_name}</p>
                <p className="text-xs text-muted-foreground">
                  <span className={`mr-2 rounded-sm px-1.5 py-0.5 ${access.canView ? "bg-champagne text-navy" : "border border-gold"}`}>{access.label}</span>
                  {fmtMoney(access.verified, access.currency)} verified of {fmtMoney(access.due, access.currency)} · {access.ownInvoices ? "own invoices" : "booking invoices"}
                  {access.canView && !published ? " · journey not published yet" : ""}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {status !== "granted" && <Button size="sm" variant="outline" onClick={() => setStatus.mutate({ id: client.id, status: "granted" })}>Grant access</Button>}
                {status !== "auto" && <Button size="sm" variant="outline" onClick={() => setStatus.mutate({ id: client.id, status: "auto" })}>Use payment rule</Button>}
                {status !== "revoked" && <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setStatus.mutate({ id: client.id, status: "revoked" })}>Revoke</Button>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

const EMPTY_ITEM: Partial<Item> = { category: "excursion", title: "", sort_order: 0 };

function Items({ tripId, items, canNotify }: { tripId: string; items: Item[]; canNotify: boolean }) {
  const refresh = useRefresh(tripId);
  const [edit, setEdit] = useState<Partial<Item> | null>(null);
  const [notifying, setNotifying] = useState(false);
  const sorted = [...items].sort((a, b) => (a.day_date ?? "9").localeCompare(b.day_date ?? "9") || (a.start_time ?? "").localeCompare(b.start_time ?? ""));
  const save = useMutation({
    mutationFn: async (it: Partial<Item>) => {
      // A photo left untouched in the window is not written at all, so an address that changed since the window opened is never put back.
      const untouched = !!it.id && it.image_url === edit?.image_url;
      const row = {
        trip_id: tripId, category: it.category ?? "other", title: it.title ?? "", day_date: it.day_date || null, start_time: it.start_time || null,
        end_time: it.end_time || null, description: it.description ?? null, location: it.location ?? null, meeting_point: it.meeting_point ?? null,
        provider: it.provider ?? null, confirmation_code: it.confirmation_code ?? null, instructions: it.instructions ?? null, ...(untouched ? {} : { image_url: it.image_url ?? null }),
        sort_order: it.sort_order ?? 0,
      };
      const { error } = it.id ? await supabase.from("itinerary_items").update(row).eq("id", it.id) : await supabase.from("itinerary_items").insert(row);
      if (error) throw error;
      // A replaced photo is deleted once nothing uses it any more.
      const before = items.find((x) => x.id === it.id)?.image_url;
      if (!untouched && before && before !== (it.image_url ?? null)) await removeUnusedPhotos([before]);
    },
    onSuccess: () => { toast.success("Reservation saved"); setEdit(null); void refresh(); },
    onError: () => toast.error("Could not save — a title is required."),
  });
  const del = useMutation({
    mutationFn: async (id: string) => {
      const photo = items.find((x) => x.id === id)?.image_url;
      const { error } = await supabase.from("itinerary_items").delete().eq("id", id);
      if (error) throw error;
      // The reservation's photo is deleted too, unless another reservation or journey still uses it.
      await removeUnusedPhotos([photo]);
    },
    onSuccess: () => refresh(),
  });
  return (
    <Section title="Itinerary & reservations" action={<Button size="sm" onClick={() => setEdit(EMPTY_ITEM)} className="bg-navy text-ivory"><Plus className="size-4" />Add</Button>}>
      <ul className="divide-y divide-border">
        {sorted.map((it) => (
          <li key={it.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
            <div className="min-w-0">
              <p className="eyebrow text-[0.55rem] text-gold">{CATEGORY_LABEL[it.category]} · {it.day_date ? fmtDate(it.day_date, "EEE d MMM") : "Unscheduled"} {fmtTime(it.start_time)}</p>
              <p className="truncate font-medium">{it.title}</p>
            </div>
            <div className="flex gap-1">
              <Button size="icon" variant="ghost" aria-label={`Edit ${it.title}`} onClick={() => setEdit(it)}><Pencil className="size-4" /></Button>
              <Button size="icon" variant="ghost" aria-label={`Delete ${it.title}`} onClick={() => del.mutate(it.id)}><Trash2 className="size-4" /></Button>
            </div>
          </li>
        ))}
        {!items.length && <li className="py-6 text-center text-sm text-muted-foreground">No reservations yet. Add flights, stays, transfers, excursions and dining.</li>}
      </ul>
      {canNotify && (
        <div className="mt-5 grid gap-3 border-t border-border pt-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <p className="min-w-0 text-sm text-muted-foreground">Travellers are not emailed when you edit. When the itinerary is ready to share, notify them here.</p>
          <Button variant="outline" onClick={() => setNotifying(true)}><Mail className="size-4" />Notify travellers of itinerary update</Button>
        </div>
      )}
      <ItemDialog tripId={tripId} item={edit} onClose={() => { if (!save.isPending) setEdit(null); }} onSave={(it) => save.mutate(it)} saving={save.isPending} />
      {canNotify && <NotifyDialog tripId={tripId} open={notifying} onClose={() => setNotifying(false)} />}
    </Section>
  );
}

function NotifyDialog({ tripId, open, onClose }: { tripId: string; open: boolean; onClose: () => void }) {
  const audience = useServerFn(getItineraryAudience);
  const notify = useServerFn(notifyItineraryUpdate);
  const who = useQuery({ queryKey: ["admin", "itinerary-audience", tripId], queryFn: () => audience({ data: { tripId } }), enabled: open, staleTime: 0, gcTime: 0 });
  const send = useMutation({
    mutationFn: () => notify({ data: { tripId } }),
    onSuccess: (r) => {
      if (r.waitMinutes > 0) toast.error(`Travellers were notified a moment ago. You can notify them again in ${r.waitMinutes} min.`);
      else if (!r.results.length) toast.info("No traveller can open this journey yet, so nobody was emailed.");
      else reportEmails("Itinerary update", r.results);
      onClose();
    },
    onError: () => toast.error("The itinerary update could not be sent. Nothing else was affected."),
  });
  const names = who.data?.names ?? [];
  const wait = who.data?.waitMinutes ?? 0;
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl">Notify travellers?</DialogTitle>
          <DialogDescription>One email tells each traveller that the itinerary was updated and invites them to sign in. It contains no reservation details.</DialogDescription>
        </DialogHeader>
        {who.isPending ? (
          <p className="text-sm text-muted-foreground">Checking who can open this journey…</p>
        ) : who.isError ? (
          <p className="text-sm text-destructive">The list of travellers could not be loaded. Please close and try again.</p>
        ) : names.length ? (
          <div className="text-sm">
            <p className="font-medium">This email goes to:</p>
            <ul className="mt-1 list-disc pl-5">{names.map((n) => <li key={n}>{n}</li>)}</ul>
            {who.data?.lastNotifiedAt && <p className="mt-2 text-muted-foreground">Last notified {businessDay(who.data.lastNotifiedAt)}.</p>}
            {wait > 0 && <p className="mt-2 text-destructive">Travellers were notified a moment ago. You can notify them again in {wait} min.</p>}
            {!EMAIL_LIVE.itinerary && <p className="mt-2 text-muted-foreground">Itinerary emails are not switched on yet: only the approved test address receives it.</p>}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No traveller can open this journey yet (it must be published, and their access open), so nobody would be emailed.</p>
        )}
        <Button disabled={send.isPending || !names.length || wait > 0} className="w-full bg-navy text-ivory" onClick={() => send.mutate()}>Send the update</Button>
      </DialogContent>
    </Dialog>
  );
}

function ItemDialog({ tripId, item, onClose, onSave, saving }: { tripId: string; item: Partial<Item> | null; onClose: () => void; onSave: (i: Partial<Item>) => void; saving: boolean }) {
  const [f, setF] = useState<Partial<Item>>(item ?? EMPTY_ITEM);
  const [lastItem, setLastItem] = useState(item);
  if (item !== lastItem) { setLastItem(item); setF(item ?? EMPTY_ITEM); }
  const s = (k: keyof Item) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  async function onPhoto(file: File) {
    try {
      const p = await uploadTripFile(tripId, file, "photos");
      // A photo uploaded a moment ago and replaced before saving is not kept.
      if (f.image_url !== item?.image_url) void removeUnusedPhotos([f.image_url]);
      setF((x) => ({ ...x, image_url: PRIVATE_PREFIX + p }));
    } catch { toast.error("Upload failed"); }
  }
  // Closing without saving: a photo uploaded in this window is deleted unless it was saved after all.
  function close() {
    if (!saving && f.image_url !== item?.image_url) void removeUnusedPhotos([f.image_url]);
    onClose();
  }
  return (
    <Dialog open={!!item} onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle className="font-serif text-2xl">{f.id ? "Edit reservation" : "New reservation"}</DialogTitle></DialogHeader>
        <form onSubmit={(e) => { e.preventDefault(); onSave(f); }} className="grid gap-3 sm:grid-cols-2">
          <Field label="Type">
            <select value={f.category} onChange={s("category")} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
              {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
            </select>
          </Field>
          <Field label="Title"><Input required value={f.title ?? ""} onChange={s("title")} /></Field>
          <Field label="Date"><Input type="date" value={f.day_date ?? ""} onChange={s("day_date")} /></Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Start"><Input type="time" value={fmtTime(f.start_time ?? null)} onChange={s("start_time")} /></Field>
            <Field label="End"><Input type="time" value={fmtTime(f.end_time ?? null)} onChange={s("end_time")} /></Field>
          </div>
          <Field label="Location"><Input value={f.location ?? ""} onChange={s("location")} /></Field>
          <Field label="Meeting point"><Input value={f.meeting_point ?? ""} onChange={s("meeting_point")} /></Field>
          <Field label="Provider"><Input value={f.provider ?? ""} onChange={s("provider")} /></Field>
          <Field label="Booking reference"><Input value={f.confirmation_code ?? ""} onChange={s("confirmation_code")} /></Field>
          <div className="sm:col-span-2"><Field label="Description"><Textarea value={f.description ?? ""} onChange={s("description")} /></Field></div>
          <div className="sm:col-span-2"><Field label="Instructions (check-in, what to bring…)"><Textarea value={f.instructions ?? ""} onChange={s("instructions")} /></Field></div>
          <div className="flex items-center gap-3 sm:col-span-2">
            {f.image_url && <PrivateImage src={f.image_url} alt="" className="h-14 w-24 rounded-sm object-cover" />}
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-sm border border-border px-3 py-2 text-sm hover:border-gold">
              <Upload className="size-4" />Photo<input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && onPhoto(e.target.files[0])} />
            </label>
          </div>
          <Button type="submit" disabled={saving} className="bg-navy text-ivory sm:col-span-2">Save reservation</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Documents({ tripId, docs, photos }: { tripId: string; docs: { id: string; title: string; kind: string; storage_path: string }[]; photos: (string | null)[] }) {
  const refresh = useRefresh(tripId);
  const access = useAccessWatch();
  const { data: allMoves = [] } = useQuery(docMovesQuery(tripId));
  // The address is written down before each move; that note is shown only while it is the latest entry for its document.
  // A photo has no entry of its own, so its changes are told apart by the address they started from.
  const fileOf = (m: { kind: string; document_id: string | null; old_path: string }) => (m.kind === "photo" ? `photo:${m.old_path}` : `document:${m.document_id}`);
  const moves = allMoves.filter((m, i) => m.outcome !== "needs_attention" || allMoves.findIndex((x) => fileOf(x) === fileOf(m)) === i);
  // A document or photo whose latest address change did not go through still has its file; "Try again" repeats the change.
  const stuck = (key: string) => { const last = moves.find((m) => fileOf(m) === key); return !!last && last.outcome !== "moved"; };
  const unfinishedDocs = docs.filter((d) => stuck(`document:${d.id}`)).length;
  const unfinishedPhotos = [...new Set(photos.map(photoPath).filter((x): x is string => x !== null))].filter((x) => stuck(`photo:${x}`)).length;
  const unfinished = unfinishedDocs + unfinishedPhotos;
  const [retrying, setRetrying] = useState(false);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState("confirmation");
  const up = useMutation({
    mutationFn: async (file: File) => {
      const path = await uploadTripFile(tripId, file, "docs");
      const { error } = await supabase.from("trip_documents").insert({ trip_id: tripId, title: title || file.name, kind, storage_path: path });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Document uploaded"); setTitle(""); void refresh(); },
    onError: () => toast.error("Upload failed"),
  });
  const del = useMutation({
    mutationFn: (d: { id: string; storage_path: string }) => removeTripDocument(d),
    onSuccess: (outcome) => {
      if (outcome === "file_left") toast.error("The document was removed and travellers can no longer open it, but its stored file could not be erased.");
      else toast.success("Document removed");
      void refresh();
    },
    onError: () => toast.error("The document could not be removed. Please try again."),
  });
  return (
    <Section title="Documents & confirmations">
      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_180px_auto]">
        <Input placeholder="Document title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <select value={kind} onChange={(e) => setKind(e.target.value)} className="rounded-md border border-input bg-background px-3 py-2 text-sm">
          {["confirmation", "travel document", "e-ticket", "voucher", "insurance"].map((k) => <option key={k}>{k}</option>)}
        </select>
        <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-sm bg-navy px-4 py-2 text-sm text-ivory">
          <Upload className="size-4" />{up.isPending ? "Uploading…" : "Upload file"}
          <input type="file" className="hidden" onChange={(e) => e.target.files?.[0] && up.mutate(e.target.files[0])} />
        </label>
      </div>
      <ul className="divide-y divide-border">
        {docs.map((d) => (
          <li key={d.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-3">
            <FileText className="size-4 text-gold" />
            <button className="truncate text-left hover:text-gold" onClick={() => openDocument(d.storage_path, d.id).catch(() => toast.error("This document could not be opened."))}>{d.title} <span className="text-xs text-muted-foreground">· {d.kind}</span></button>
            <Button size="icon" variant="ghost" aria-label={`Delete ${d.title}`} onClick={() => del.mutate(d)}><Trash2 className="size-4" /></Button>
          </li>
        ))}
        {!docs.length && <li className="py-4 text-sm text-muted-foreground">No documents yet. Files are stored privately and only visible to assigned travellers.</li>}
      </ul>
      {unfinished > 0 && (
        <div role="alert" className="mt-4 grid gap-3 rounded-sm border border-destructive p-3 text-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <p>{unfinishedPhotos === 0 ? (unfinished === 1 ? "One document" : `${unfinished} documents`) : unfinished === 1 ? "One photo" : fileCount(unfinishedDocs, unfinishedPhotos)} could not be given a new address after access was withdrawn. The {unfinished === 1 ? "file is" : "files are"} intact.</p>
          <Button size="sm" variant="outline" disabled={retrying} onClick={() => { setRetrying(true); void access.retry(tripId).finally(() => setRetrying(false)); }}>{retrying ? "Trying…" : "Try again"}</Button>
        </div>
      )}
      {moves.length > 0 && (
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer text-muted-foreground">Address changes ({moves.length})</summary>
          <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
            {moves.map((m) => (
              <li key={m.id}>
                {businessMoment(m.changed_at)} · {m.kind === "photo" ? "Photo" : docs.find((d) => d.id === m.document_id)?.title ?? "Removed document"} · {MOVE_CAUSE[m.cause as keyof typeof MOVE_CAUSE] ?? m.cause} · {m.outcome === "moved" ? "new address" : m.outcome === "failed" ? "not changed" : "needs another try"}
              </li>
            ))}
          </ul>
        </details>
      )}
    </Section>
  );
}

function Payments({ tripId, payments }: { tripId: string; payments: Payment[] }) {
  const refresh = useRefresh(tripId);
  const { data: clients } = useSuspenseQuery(clientsLite);
  const { data: assigned } = useSuspenseQuery(assignmentsQuery(tripId));
  const { data: receipts } = useSuspenseQuery(receiptsQuery(tripId));
  const { data: me } = useSuspenseQuery(meQuery);
  const travellers = clients.filter((c) => assigned.some((a) => a.client_id === c.id));
  const nameOf = (id: string | null) => (id ? clients.find((c) => c.id === id)?.full_name ?? "Traveller" : "Whole booking");
  const blank = { description: "", amount: 0, currency: "USD", due_date: "", payment_link: "", client_id: "" };
  const [f, setF] = useState(blank);
  const access = useAccessWatch();
  const [recordFor, setRecordFor] = useState<Payment | null>(null);
  const [detailsFor, setDetailsFor] = useState<{ receipt: Receipt; currency: string; invoice: string } | null>(null);
  const [voidFor, setVoidFor] = useState<{ receipt: Receipt; currency: string } | null>(null);
  // A new, restored, cancelled or deleted invoice changes what is owed, so it can lock a journey for a traveller on the payment rule.
  const invoiceChange = (change: () => PromiseLike<{ error: unknown }>) =>
    access.watch("invoice_changed", { tripId }, async () => { const { error } = await change(); if (error) throw error; });
  const add = useMutation({
    mutationFn: () => invoiceChange(() => supabase.from("payments").insert({
      trip_id: tripId, description: f.description, amount: f.amount, currency: f.currency,
      due_date: f.due_date || null, payment_link: f.payment_link || null, client_id: f.client_id || null,
    })),
    onSuccess: () => { setF(blank); void refresh(); },
    onError: () => toast.error("Please add a description."),
  });
  const setOverdue = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: "pending" | "overdue" }) => { const { error } = await supabase.from("payments").update({ status }).eq("id", id); if (error) throw error; },
    onSuccess: () => refresh(),
  });
  const del = useMutation({
    mutationFn: (id: string) => invoiceChange(() => supabase.from("payments").delete().eq("id", id)),
    onSuccess: () => { toast.success("Invoice deleted"); void refresh(); },
    onError: () => toast.error("This invoice has payment records and cannot be deleted. Cancel it instead."),
  });
  const setCancelled = useMutation({
    mutationFn: async ({ id, cancel }: { id: string; cancel: boolean }) => {
      await invoiceChange(() => supabase.from("payments").update({ cancelled_at: cancel ? new Date().toISOString() : null }).eq("id", id));
      return cancel;
    },
    onSuccess: (cancel) => { toast.success(cancel ? "Invoice cancelled. It no longer counts toward what is owed." : "Invoice restored"); void refresh(); },
    onError: (_e, v) => toast.error(v.cancel ? "This invoice could not be cancelled. Every payment on it must first be accounted for as a refund or a correction." : "Could not restore this invoice."),
  });
  const cancelInvoice = (p: Payment, records: Receipt[]) => {
    const blocker = cancelBlocker(records);
    if (blocker) { toast.error(CANCEL_BLOCKER_MESSAGE[blocker]); return; }
    if (confirm("Cancel this invoice? It stays on file with its payment records, stops counting toward what is owed and is hidden from clients. Cancelling does not refund anything or record a refund.")) setCancelled.mutate({ id: p.id, cancel: true });
  };
  return (
    <Section title="Invoices & verified payments">
      <p className="-mt-3 mb-4 text-sm text-muted-foreground">Clients pay through the external Mercury link. Once the money has arrived, record it here — the amount paid and the traveller's access follow from these records.</p>
      <ul className="mb-5 divide-y divide-border">
        {payments.map((p) => {
          const mine = receipts.filter((r) => r.payment_id === p.id);
          const settled = p.status === "paid" || p.status === "partial";
          return (
            <li key={p.id} data-testid={`invoice-${p.id}`} className="py-4">
              <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                <div className="min-w-0">
                  <p className={`truncate font-medium ${p.cancelled_at ? "text-muted-foreground line-through" : ""}`}>{p.description}</p>
                  <p className="text-xs text-muted-foreground">
                    {nameOf(p.client_id)} · {fmtMoney(Number(p.amount_paid), p.currency)} verified of {fmtMoney(Number(p.amount), p.currency)}{p.payment_link ? " · link set" : " · no payment link"}
                  </p>
                  {p.cancelled_at && <p className="text-xs text-muted-foreground">Cancelled {businessMoment(p.cancelled_at)} by {actorLabel(p.cancelled_by, me?.userId)} · kept on file, not counted toward what is owed, hidden from clients</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {p.cancelled_at ? (
                    <span className="eyebrow rounded-sm bg-muted px-2 py-1 text-[0.55rem]">cancelled</span>
                  ) : settled ? (
                    <span className="eyebrow rounded-sm bg-champagne px-2 py-1 text-[0.55rem]">{p.status}</span>
                  ) : (
                    <select aria-label="Invoice status" value={p.status} onChange={(e) => setOverdue.mutate({ id: p.id, status: e.target.value as "pending" | "overdue" })} className="rounded-md border border-input bg-background px-2 py-1.5 text-sm">
                      <option>pending</option><option>overdue</option>
                    </select>
                  )}
                  {p.cancelled_at ? (
                    <Button size="sm" variant="outline" onClick={() => setCancelled.mutate({ id: p.id, cancel: false })}>Restore invoice</Button>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => setRecordFor(p)}><BadgeCheck className="size-4" />Record verified payment</Button>
                  )}
                  {mine.length === 0 ? (
                    <Button size="icon" variant="ghost" aria-label={`Delete invoice ${p.description}`} onClick={() => confirm("Delete this unused invoice?") && del.mutate(p.id)}><Trash2 className="size-4" /></Button>
                  ) : !p.cancelled_at ? (
                    <Button size="sm" variant="ghost" className="text-destructive" aria-label={`Cancel invoice ${p.description}`} onClick={() => cancelInvoice(p, mine)}>Cancel invoice</Button>
                  ) : null}
                </div>
              </div>
              {mine.length > 0 && (
                <ul className="mt-2 space-y-1 border-l border-gold/50 pl-3 text-xs">
                  {mine.map((r) => (
                    <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className={r.voided_at ? "text-muted-foreground line-through" : ""}>{fmtDate(r.received_on, "d MMM yyyy")} · {fmtMoney(Number(r.amount), p.currency)}{r.reference ? ` · ${r.reference}` : ""}{r.note ? ` · ${r.note}` : ""}</span>
                      <button type="button" className="underline" aria-label={`Details and history of payment ${r.reference ?? ""}`.trim()} onClick={() => setDetailsFor({ receipt: r, currency: p.currency, invoice: p.description })}>Details &amp; history</button>
                      {!r.voided_at ? (
                        <button type="button" className="text-destructive underline" aria-label={`Void payment ${r.reference ?? ""}`.trim()} onClick={() => setVoidFor({ receipt: r, currency: p.currency })}>Void</button>
                      ) : isVoidReason(r.void_reason) ? (
                        <span className="text-muted-foreground">voided · {VOID_REASON_LABEL[r.void_reason].toLowerCase()}</span>
                      ) : (
                        <><span className="text-muted-foreground">voided · reason not recorded</span><button type="button" className="underline" aria-label={`Record why payment ${r.reference ?? ""} was voided`} onClick={() => setVoidFor({ receipt: r, currency: p.currency })}>Add reason</button></>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
        {!payments.length && <li className="py-4 text-sm text-muted-foreground">No invoices yet. Without an invoice a traveller has no access unless you grant it above.</li>}
      </ul>
      <form onSubmit={(e) => { e.preventDefault(); add.mutate(); }} className="grid gap-2 sm:grid-cols-6">
        <Input className="sm:col-span-2" placeholder="Description" required value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
        <select aria-label="Invoice for" value={f.client_id} onChange={(e) => setF({ ...f, client_id: e.target.value })} className="rounded-md border border-input bg-background px-2 py-1.5 text-sm sm:col-span-2">
          <option value="">Whole booking</option>
          {travellers.map((c) => <option key={c.id} value={c.id}>{c.full_name} only</option>)}
        </select>
        <Input type="number" min="0" step="0.01" placeholder="Amount" aria-label="Amount" value={f.amount || ""} onChange={(e) => setF({ ...f, amount: Number(e.target.value) })} />
        <Input placeholder="Currency" aria-label="Currency" value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value.toUpperCase() })} />
        <Input className="sm:col-span-2" type="date" aria-label="Due date" value={f.due_date} onChange={(e) => setF({ ...f, due_date: e.target.value })} />
        <Input className="sm:col-span-4" type="url" placeholder="Mercury payment link" aria-label="Payment link" value={f.payment_link} onChange={(e) => setF({ ...f, payment_link: e.target.value })} />
        <Button type="submit" className="bg-navy text-ivory sm:col-span-6">Add invoice</Button>
      </form>
      <RecordPaymentDialog payment={recordFor} travellers={travellers} ownerName={recordFor?.client_id ? nameOf(recordFor.client_id) : null} onClose={() => setRecordFor(null)} onSaved={() => { setRecordFor(null); void refresh(); }} />
      <VoidPaymentDialog tripId={tripId} target={voidFor} onClose={() => setVoidFor(null)} onSaved={() => { setVoidFor(null); void refresh(); }} />
      <ReceiptDetailsDialog details={detailsFor} myId={me?.userId ?? null} onClose={() => setDetailsFor(null)} onSaved={(receipt) => { setDetailsFor((d) => (d ? { ...d, receipt } : d)); void refresh(); }} />
    </Section>
  );
}

/** Voids a verified payment with the reason it no longer counts, or adds that reason to a payment voided without one. Voiding records what happened; it moves no money. */
function VoidPaymentDialog({ tripId, target, onClose, onSaved }: { tripId: string; target: { receipt: Receipt; currency: string } | null; onClose: () => void; onSaved: () => void }) {
  const r = target?.receipt ?? null;
  const explainOnly = !!r?.voided_at;
  const access = useAccessWatch();
  const [f, setF] = useState({ reason: "", detail: "" });
  const [shown, setShown] = useState<string | null>(null);
  if ((r?.id ?? null) !== shown) {
    setShown(r?.id ?? null);
    setF({ reason: "", detail: "" });
  }
  const save = useMutation({
    mutationFn: async () => {
      if (!r) return;
      const patch = voidReasonPatch(f);
      if (patch === "reason_required") throw new Error("Choose why this payment no longer counts.");
      if (patch === "detail_required") throw new Error(f.reason === "refunded" ? "Enter the refund reference." : "Describe what was wrong.");
      const change = async () => {
        const { error } = await supabase.from("payment_receipts").update(explainOnly ? patch : { ...patch, voided_at: new Date().toISOString() }).eq("id", r.id);
        if (error) throw new Error(explainOnly ? "Could not record the reason." : "Could not void this record.");
      };
      // Documents only move when this void has just locked the journey for a traveller on the payment rule.
      await (explainOnly ? change() : access.watch("payment_voided", { tripId }, change));
    },
    onSuccess: () => {
      toast.success(explainOnly ? "Reason recorded" : "Payment record voided");
      onSaved();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not void this record."),
  });
  return (
    <Dialog open={!!r} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl">{explainOnly ? "Why was this payment voided?" : "Void verified payment"}</DialogTitle>
          <DialogDescription>
            {r ? `${fmtMoney(Number(r.amount), target?.currency ?? "USD")} · ${r.reference ?? ""}. ` : ""}
            {explainOnly ? "The reason is recorded once and cannot be changed afterwards." : "The invoice balance and the traveller's access will be recalculated. This only records what happened: it does not send or refund any money."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="vp-reason">Reason</Label>
            <select id="vp-reason" required value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
              <option value="">Choose a reason</option>
              <option value="refunded">{VOID_REASON_LABEL.refunded} (already refunded through Mercury)</option>
              <option value="recorded_in_error">{VOID_REASON_LABEL.recorded_in_error} (the money was never received, or the entry was wrong)</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="vp-detail">{isVoidReason(f.reason) ? VOID_DETAIL_LABEL[f.reason] : "Details"}</Label>
            <Input id="vp-detail" required value={f.detail} onChange={(e) => setF({ ...f, detail: e.target.value })} />
          </div>
          <Button type="submit" disabled={save.isPending} className="bg-navy text-ivory">{explainOnly ? "Record reason" : "Void payment"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Administrator-only: verification details of one payment record, correction of its reference and note, and the history of those corrections. */
function ReceiptDetailsDialog({ details, myId, onClose, onSaved }: {
  details: { receipt: Receipt; currency: string; invoice: string } | null; myId: string | null; onClose: () => void; onSaved: (r: Receipt) => void;
}) {
  const r = details?.receipt ?? null;
  const qc = useQueryClient();
  const [f, setF] = useState({ reference: "", note: "" });
  const [shown, setShown] = useState<string | null>(null);
  if ((r?.id ?? null) !== shown) {
    setShown(r?.id ?? null);
    setF({ reference: r?.reference ?? "", note: r?.note ?? "" });
  }
  const changes = useQuery({ ...receiptChangesQuery(r?.id ?? ""), enabled: !!r });
  const save = useMutation({
    mutationFn: async () => {
      if (!r) return null;
      const patch = correctionPatch(r, f);
      if (patch === "reference_required") throw new Error("Enter the Mercury reference.");
      if (patch === "empty") throw new Error("Nothing was changed.");
      const { data, error } = await supabase.from("payment_receipts").update(patch).eq("id", r.id).select("*").single();
      if (error) throw new Error("Could not save the correction.");
      return data;
    },
    onSuccess: (saved) => {
      if (!saved) return;
      toast.success("Correction saved and added to the history");
      void qc.invalidateQueries({ queryKey: ["admin", "receipt-changes", saved.id] });
      onSaved(saved);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save the correction."),
  });
  const label = (field: string) => (field === "reference" ? "Reference" : "Note");
  return (
    <Dialog open={!!r} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl">Payment record</DialogTitle>
          <DialogDescription>{details?.invoice}. The amount, date and verification details are fixed; to change them, void this record and record a new one.</DialogDescription>
        </DialogHeader>
        {r && (
          <div className="space-y-5">
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm" data-testid="receipt-facts">
              <dt className="text-muted-foreground">Amount</dt><dd>{fmtMoney(Number(r.amount), details?.currency ?? "USD")}</dd>
              <dt className="text-muted-foreground">Received</dt><dd>{fmtDate(r.received_on, "d MMMM yyyy")}</dd>
              <dt className="text-muted-foreground">Verified</dt><dd>{businessMoment(r.verified_at)} by {actorLabel(r.verified_by, myId)}</dd>
              {r.voided_at && (<><dt className="text-muted-foreground">Voided</dt><dd>{businessMoment(r.voided_at)} by {actorLabel(r.voided_by, myId)}</dd></>)}
            </dl>
            {r.voided_at ? (
              <div className="space-y-1 text-sm">
                <p><span className="text-muted-foreground">Reference:</span> {r.reference || "—"}</p>
                <p><span className="text-muted-foreground">Note:</span> {r.note || "—"}</p>
                <p><span className="text-muted-foreground">Why it was voided:</span> {isVoidReason(r.void_reason) ? `${VOID_REASON_LABEL[r.void_reason]} — ${r.void_detail ?? ""}` : "not recorded"}</p>
                {r.void_reason_at && <p className="text-xs text-muted-foreground">Reason recorded {businessMoment(r.void_reason_at)} by {actorLabel(r.void_reason_by, myId)}</p>}
                <p className="text-xs text-muted-foreground">A voided record can no longer be corrected.{isVoidReason(r.void_reason) ? "" : " Close this window and use Add reason to record why it was voided."}</p>
              </div>
            ) : (
              <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-3">
                <div className="space-y-1.5"><Label htmlFor="rd-ref">Mercury reference</Label><Input id="rd-ref" required value={f.reference} onChange={(e) => setF({ ...f, reference: e.target.value })} /></div>
                <div className="space-y-1.5"><Label htmlFor="rd-note">Note</Label><Input id="rd-note" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></div>
                <Button type="submit" disabled={save.isPending} className="bg-navy text-ivory">Save correction</Button>
              </form>
            )}
            <div>
              <h3 className="eyebrow mb-2 text-[0.6rem]">Correction history</h3>
              {changes.isError ? (
                <p className="text-sm text-destructive">The history could not be loaded.</p>
              ) : changes.isPending ? (
                <p className="text-sm text-muted-foreground">Loading…</p>
              ) : changes.data.length === 0 ? (
                <p className="text-sm text-muted-foreground">No corrections have been made to this record.</p>
              ) : (
                <ul className="space-y-2 text-sm" data-testid="receipt-history">
                  {changes.data.map((c) => (
                    <li key={c.id} className="border-l border-gold/50 pl-3">
                      <p>{label(c.field)} changed from “{c.old_value || "empty"}” to “{c.new_value || "empty"}”</p>
                      <p className="text-xs text-muted-foreground">{businessMoment(c.changed_at)} · by {actorLabel(c.changed_by, myId)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function RecordPaymentDialog({ payment, travellers, ownerName, onClose, onSaved }: { payment: Payment | null; travellers: { id: string; full_name: string }[]; ownerName: string | null; onClose: () => void; onSaved: () => void }) {
  const today = () => businessToday();
  const [f, setF] = useState({ amount: "", received_on: today(), reference: "", note: "", payer: "" });
  const [last, setLast] = useState(payment);
  const emails = useServerFn(sendPaymentEmails);
  if (payment !== last) {
    setLast(payment);
    if (payment) setF({ amount: String(Math.max(0, Number(payment.amount) - Number(payment.amount_paid))), received_on: today(), reference: "", note: "", payer: "" });
  }
  const shared = !!payment && !payment.client_id;
  const save = useMutation({
    mutationFn: async () => {
      if (!payment) return null;
      const { data, error } = await supabase.from("payment_receipts").insert({
        payment_id: payment.id, amount: Number(f.amount), received_on: f.received_on, reference: f.reference.trim(), note: f.note.trim() || null,
      }).select("id").single();
      if (error) throw error;
      return { receiptId: data.id, payer: shared && travellers.some((t) => t.id === f.payer) ? f.payer : "" };
    },
    onSuccess: (saved) => {
      toast.success("Verified payment recorded");
      onSaved();
      if (!saved) return;
      // The payment is already recorded. Emails follow and cannot undo it.
      emails({ data: { receiptId: saved.receiptId, ...(saved.payer ? { payerClientId: saved.payer } : {}) } })
        .then((r) => { reportEmails("Payment confirmation", [r.payment]); reportEmails("Journey access", r.access); })
        .catch(() => toast.error("The payment is recorded, but the emails could not be sent."));
    },
    onError: () => toast.error("Could not record the payment. Check the amount."),
  });
  return (
    <Dialog open={!!payment} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle className="font-serif text-2xl">Record verified payment</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">{payment?.description}. Record this only after the money has arrived in Mercury.</p>
        <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-3">
          <div className="space-y-1.5"><Label htmlFor="rp-amount">Amount received ({payment?.currency})</Label><Input id="rp-amount" type="number" min="0.01" step="0.01" required value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></div>
          <div className="space-y-1.5"><Label htmlFor="rp-date">Date received</Label><Input id="rp-date" type="date" required value={f.received_on} onChange={(e) => setF({ ...f, received_on: e.target.value })} /></div>
          <div className="space-y-1.5"><Label htmlFor="rp-ref">Mercury reference</Label><Input id="rp-ref" required value={f.reference} onChange={(e) => setF({ ...f, reference: e.target.value })} /></div>
          <div className="space-y-1.5"><Label htmlFor="rp-note">Note (optional)</Label><Input id="rp-note" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></div>
          {shared ? (
            <div className="space-y-1.5">
              <Label htmlFor="rp-payer">Send confirmation to</Label>
              <select id="rp-payer" value={f.payer} onChange={(e) => setF({ ...f, payer: e.target.value })} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                <option value="">No email</option>
                {travellers.map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}
              </select>
              <p className="text-xs text-muted-foreground">This invoice is for the whole booking. Choose the person who paid; the other travellers are not emailed. The confirmation is sent only if that person has activated their account; otherwise you are told it was not sent.</p>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">A payment confirmation is emailed to {ownerName ?? "the client this invoice belongs to"} only, and only if they have activated their account. Otherwise the payment is still recorded and you are told that no email was sent.</p>
          )}
          {!EMAIL_LIVE.payment && <p className="text-xs text-muted-foreground">Payment confirmations are not switched on yet: only the approved test address receives them.</p>}
          <Button type="submit" disabled={save.isPending} className="w-full bg-navy text-ivory">Save verified payment</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
