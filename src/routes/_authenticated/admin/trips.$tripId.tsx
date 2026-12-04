import { createFileRoute, Link, notFound, useNavigate, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Eye, Plus, Trash2, Upload, Pencil, Copy, FileText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { tripDetailQuery, openDocument } from "@/lib/trip-queries";
import { duplicateTrip, uploadTripFile } from "@/lib/admin-actions";
import { CATEGORIES, CATEGORY_LABEL, fmtDate, fmtMoney, fmtTime, type Item, type Payment, type Trip } from "@/lib/trip-utils";
import { PRIVATE_PREFIX, PrivateImage } from "@/components/gk/PrivateImage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const clientsLite = queryOptions({
  queryKey: ["admin", "clients-lite"],
  queryFn: async () => (await supabase.from("clients").select("id, full_name, email").order("full_name")).data ?? [],
});
const assignmentsQuery = (tripId: string) =>
  queryOptions({
    queryKey: ["admin", "assign", tripId],
    queryFn: async () => (await supabase.from("trip_clients").select("client_id").eq("trip_id", tripId)).data?.map((r) => r.client_id) ?? [],
  });

export const Route = createFileRoute("/_authenticated/admin/trips/$tripId")({
  head: () => ({ meta: [{ title: "Edit itinerary — Golden Key Privé" }, { name: "description", content: "Edit itinerary." }, { property: "og:title", content: "Edit itinerary" }, { property: "og:description", content: "Edit itinerary." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: async ({ context, params }) => {
    const [d] = await Promise.all([
      context.queryClient.ensureQueryData(tripDetailQuery(params.tripId)),
      context.queryClient.ensureQueryData(clientsLite),
      context.queryClient.ensureQueryData(assignmentsQuery(params.tripId)),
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

function Editor() {
  const { tripId } = Route.useParams();
  const { data } = useSuspenseQuery(tripDetailQuery(tripId));
  const trip = data.trip!;
  const navigate = useNavigate();
  const refresh = useRefresh(tripId);
  const del = useMutation({
    mutationFn: async () => { const { error } = await supabase.from("trips").delete().eq("id", tripId); if (error) throw error; },
    onSuccess: async () => { await refresh(); navigate({ to: "/admin/trips" }); },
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
      {!trip.is_template && <Assign tripId={tripId} />}
      <Items tripId={tripId} items={data.items} />
      {!trip.is_template && <Documents tripId={tripId} docs={data.docs} />}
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
  const [f, setF] = useState(trip);
  const set = <K extends keyof Trip>(k: K, v: Trip[K]) => setF((p) => ({ ...p, [k]: v }));
  const save = useMutation({
    mutationFn: async (patch?: Partial<Trip>) => {
      const v = { ...f, ...patch };
      const { error } = await supabase.from("trips").update({
        title: v.title, destination: v.destination, country: v.country, start_date: v.start_date || null, end_date: v.end_date || null,
        summary: v.summary, cover_image_url: v.cover_image_url, concierge_name: v.concierge_name, concierge_whatsapp: v.concierge_whatsapp,
        status: v.status, is_template: v.is_template, updated_at: new Date().toISOString(),
      }).eq("id", trip.id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Saved"); void refresh(); },
    onError: () => toast.error("Could not save."),
  });
  async function onCover(file: File) {
    try {
      const path = await uploadTripFile(trip.id, file, "photos");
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

function Assign({ tripId }: { tripId: string }) {
  const { data: clients } = useSuspenseQuery(clientsLite);
  const { data: assigned } = useSuspenseQuery(assignmentsQuery(tripId));
  const refresh = useRefresh(tripId);
  const toggle = useMutation({
    mutationFn: async ({ id, on }: { id: string; on: boolean }) => {
      const { error } = on
        ? await supabase.from("trip_clients").insert({ trip_id: tripId, client_id: id })
        : await supabase.from("trip_clients").delete().eq("trip_id", tripId).eq("client_id", id);
      if (error) throw error;
    },
    onSuccess: () => refresh(),
  });
  return (
    <Section title="Travellers">
      <p className="-mt-3 mb-4 text-sm text-muted-foreground">Only the clients selected here can see this journey once it is published. Select several for a travel group.</p>
      <div className="flex flex-wrap gap-2">
        {clients.map((c) => {
          const on = assigned.includes(c.id);
          return (
            <button key={c.id} onClick={() => toggle.mutate({ id: c.id, on: !on })} aria-pressed={on}
              className={`rounded-full border px-4 py-2 text-sm transition-colors ${on ? "border-navy bg-navy text-ivory" : "border-border hover:border-gold"}`}>
              {c.full_name}
            </button>
          );
        })}
      </div>
    </Section>
  );
}

const EMPTY_ITEM: Partial<Item> = { category: "excursion", title: "", sort_order: 0 };

function Items({ tripId, items }: { tripId: string; items: Item[] }) {
  const refresh = useRefresh(tripId);
  const [edit, setEdit] = useState<Partial<Item> | null>(null);
  const sorted = [...items].sort((a, b) => (a.day_date ?? "9").localeCompare(b.day_date ?? "9") || (a.start_time ?? "").localeCompare(b.start_time ?? ""));
  const save = useMutation({
    mutationFn: async (it: Partial<Item>) => {
      const row = {
        trip_id: tripId, category: it.category ?? "other", title: it.title ?? "", day_date: it.day_date || null, start_time: it.start_time || null,
        end_time: it.end_time || null, description: it.description ?? null, location: it.location ?? null, meeting_point: it.meeting_point ?? null,
        provider: it.provider ?? null, confirmation_code: it.confirmation_code ?? null, instructions: it.instructions ?? null, image_url: it.image_url ?? null,
        sort_order: it.sort_order ?? 0,
      };
      const { error } = it.id ? await supabase.from("itinerary_items").update(row).eq("id", it.id) : await supabase.from("itinerary_items").insert(row);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Reservation saved"); setEdit(null); void refresh(); },
    onError: () => toast.error("Could not save — a title is required."),
  });
  const del = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("itinerary_items").delete().eq("id", id); if (error) throw error; },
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
      <ItemDialog tripId={tripId} item={edit} onClose={() => setEdit(null)} onSave={(it) => save.mutate(it)} saving={save.isPending} />
    </Section>
  );
}

function ItemDialog({ tripId, item, onClose, onSave, saving }: { tripId: string; item: Partial<Item> | null; onClose: () => void; onSave: (i: Partial<Item>) => void; saving: boolean }) {
  const [f, setF] = useState<Partial<Item>>(item ?? EMPTY_ITEM);
  const [lastItem, setLastItem] = useState(item);
  if (item !== lastItem) { setLastItem(item); setF(item ?? EMPTY_ITEM); }
  const s = (k: keyof Item) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  async function onPhoto(file: File) {
    try { const p = await uploadTripFile(tripId, file, "photos"); setF((x) => ({ ...x, image_url: PRIVATE_PREFIX + p })); } catch { toast.error("Upload failed"); }
  }
  return (
    <Dialog open={!!item} onOpenChange={(o) => !o && onClose()}>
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

function Documents({ tripId, docs }: { tripId: string; docs: { id: string; title: string; kind: string; storage_path: string }[] }) {
  const refresh = useRefresh(tripId);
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
    mutationFn: async (d: { id: string; storage_path: string }) => {
      await supabase.storage.from("trip-files").remove([d.storage_path]);
      await supabase.from("trip_documents").delete().eq("id", d.id);
    },
    onSuccess: () => refresh(),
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
            <button className="truncate text-left hover:text-gold" onClick={() => openDocument(d.storage_path)}>{d.title} <span className="text-xs text-muted-foreground">· {d.kind}</span></button>
            <Button size="icon" variant="ghost" aria-label={`Delete ${d.title}`} onClick={() => del.mutate(d)}><Trash2 className="size-4" /></Button>
          </li>
        ))}
        {!docs.length && <li className="py-4 text-sm text-muted-foreground">No documents yet. Files are stored privately and only visible to assigned travellers.</li>}
      </ul>
    </Section>
  );
}

function Payments({ tripId, payments }: { tripId: string; payments: Payment[] }) {
  const refresh = useRefresh(tripId);
  const blank = { description: "", amount: 0, amount_paid: 0, currency: "USD", due_date: "", status: "pending" as Payment["status"], payment_link: "" };
  const [f, setF] = useState(blank);
  const add = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("payments").insert({ ...f, trip_id: tripId, due_date: f.due_date || null, payment_link: f.payment_link || null });
      if (error) throw error;
    },
    onSuccess: () => { setF(blank); void refresh(); },
    onError: () => toast.error("Please add a description."),
  });
  const update = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<Payment> }) => { const { error } = await supabase.from("payments").update(patch).eq("id", id); if (error) throw error; },
    onSuccess: () => refresh(),
  });
  const del = useMutation({ mutationFn: async (id: string) => { await supabase.from("payments").delete().eq("id", id); }, onSuccess: () => refresh() });
  return (
    <Section title="Payments">
      <ul className="mb-5 divide-y divide-border">
        {payments.map((p) => (
          <li key={p.id} className="grid gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center">
            <div className="min-w-0"><p className="truncate font-medium">{p.description}</p><p className="text-xs text-muted-foreground">{fmtMoney(Number(p.amount_paid), p.currency)} of {fmtMoney(Number(p.amount), p.currency)}{p.payment_link ? " · link set" : ""}</p></div>
            <select aria-label="Payment status" value={p.status} onChange={(e) => update.mutate({ id: p.id, patch: { status: e.target.value as Payment["status"], ...(e.target.value === "paid" ? { amount_paid: p.amount } : {}) } })} className="rounded-md border border-input bg-background px-2 py-1.5 text-sm">
              {["pending", "partial", "paid", "overdue"].map((s) => <option key={s}>{s}</option>)}
            </select>
            <Button size="icon" variant="ghost" aria-label="Delete payment" onClick={() => del.mutate(p.id)}><Trash2 className="size-4" /></Button>
          </li>
        ))}
      </ul>
      <form onSubmit={(e) => { e.preventDefault(); add.mutate(); }} className="grid gap-2 sm:grid-cols-6">
        <Input className="sm:col-span-2" placeholder="Description" required value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
        <Input type="number" placeholder="Amount" aria-label="Amount" value={f.amount || ""} onChange={(e) => setF({ ...f, amount: Number(e.target.value) })} />
        <Input placeholder="Currency" aria-label="Currency" value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value.toUpperCase() })} />
        <Input type="date" aria-label="Due date" value={f.due_date} onChange={(e) => setF({ ...f, due_date: e.target.value })} />
        <Input type="url" placeholder="External payment link" aria-label="Payment link" value={f.payment_link} onChange={(e) => setF({ ...f, payment_link: e.target.value })} />
        <Button type="submit" className="bg-navy text-ivory sm:col-span-6">Add payment</Button>
      </form>
    </Section>
  );
}
