import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { experiencesQuery } from "@/lib/trip-queries";
import type { Experience } from "@/lib/trip-utils";
import { COLLECTIONS, COLLECTION_NAMES, groupByCollection, isInCollection, OTHER_GROUP, priceLabel } from "@/lib/collections";
import { AdminHeader } from "@/components/gk/AdminHeader";
import { CatalogueView } from "@/components/gk/CatalogueView";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

/** How many client requests point at each experience; an experience with requests is hidden, never deleted. */
const requestCountsQuery = queryOptions({
  queryKey: ["experiences", "request-counts"],
  queryFn: async () => {
    const { data, error } = await supabase.from("experience_requests").select("experience_id").not("experience_id", "is", null);
    if (error) throw error;
    const counts: Record<string, number> = {};
    for (const r of data) if (r.experience_id) counts[r.experience_id] = (counts[r.experience_id] ?? 0) + 1;
    return counts;
  },
});

export const Route = createFileRoute("/_authenticated/admin/catalog")({
  head: () => ({ meta: [{ title: "Catalogue — Golden Key Privé" }, { name: "description", content: "Manage the Signature Collections: experiences, prices, images and availability." }, { property: "og:title", content: "Catalogue" }, { property: "og:description", content: "Signature Collections catalogue." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(experiencesQuery), context.queryClient.ensureQueryData(requestCountsQuery)]),
  component: Catalog,
});

type Form = { id: string | null; title: string; destination: string; category: string; description: string; image_url: string; price: string; currency: string; active: boolean };
const blank: Form = { id: null, title: "", destination: "St. Maarten", category: COLLECTIONS[0].name, description: "", image_url: "", price: "", currency: "USD", active: false };

function Catalog() {
  const { data } = useSuspenseQuery(experiencesQuery);
  const { data: counts } = useSuspenseQuery(requestCountsQuery);
  const qc = useQueryClient();
  const [f, setF] = useState<Form | null>(null);
  const [preview, setPreview] = useState(false);
  const [toDelete, setToDelete] = useState<Experience | null>(null);
  const inv = () => qc.invalidateQueries({ queryKey: ["experiences"] });

  const save = useMutation({
    mutationFn: async (form: Form) => {
      const price = form.price.trim() === "" ? null : Number(form.price);
      if (price != null && (!Number.isFinite(price) || price < 0)) throw new Error("Enter a valid price, or leave it empty for Price on request.");
      const row = {
        title: form.title.trim(), destination: form.destination.trim(), category: form.category, description: form.description.trim() || null,
        image_url: form.image_url.trim() || null, price_from: price && price > 0 ? price : null, currency: form.currency.trim().toUpperCase() || "USD", active: form.active,
      };
      const { error } = form.id ? await supabase.from("experiences").update(row).eq("id", form.id) : await supabase.from("experiences").insert(row);
      if (error) throw new Error("The experience could not be saved. Title and destination are required.");
    },
    onSuccess: () => { setF(null); void inv(); toast.success("Experience saved"); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "The experience could not be saved."),
  });
  const setVisible = useMutation({
    mutationFn: async ({ ids, active }: { ids: string[]; active: boolean }) => {
      const { error } = await supabase.from("experiences").update({ active }).in("id", ids);
      if (error) throw error;
    },
    onSuccess: inv,
    onError: () => toast.error("Visibility could not be changed."),
  });
  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("experiences").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { setToDelete(null); void inv(); toast.success("Experience deleted"); },
    onError: () => toast.error("The experience could not be deleted."),
  });

  const groups = groupByCollection(data);
  const inCollections = data.filter(isInCollection);
  const hidden = inCollections.filter((e) => !e.active);
  const edit = (e: Experience) => setF({
    id: e.id, title: e.title, destination: e.destination, category: e.category, description: e.description ?? "", image_url: e.image_url ?? "",
    price: e.price_from != null && Number(e.price_from) > 0 ? String(e.price_from) : "", currency: e.currency, active: e.active,
  });

  return (
    <div>
      <AdminHeader eyebrow="Catalogue" title="Signature Collections" action={<Button onClick={() => setF(blank)} className="bg-navy text-ivory"><Plus className="size-4" />Add</Button>} />
      <div className="mb-8 grid gap-3 rounded-sm border border-border bg-card p-4 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center">
        <p className="text-sm text-muted-foreground">
          {inCollections.length - hidden.length} of {inCollections.length} collection experiences are visible to clients. Hidden ones cannot be seen or requested.
        </p>
        <Button variant="outline" onClick={() => setPreview((p) => !p)}><Eye className="size-4" />{preview ? "Back to list" : "Preview as a client"}</Button>
        {hidden.length > 0 && (
          <Button onClick={() => setVisible.mutate({ ids: hidden.map((e) => e.id), active: true })} disabled={setVisible.isPending} className="bg-gold-gradient text-navy-deep">
            Show all to clients
          </Button>
        )}
      </div>

      {preview ? (
        <div>
          <p className="mb-6 text-sm text-muted-foreground">Preview of the client catalogue, including experiences that are still hidden. Clients also see a Request button on each card.</p>
          <CatalogueView experiences={inCollections} />
        </div>
      ) : (
        groups.map((g) => {
          const allOn = g.items.every((e) => e.active);
          return (
            <section key={g.name} className="mb-10">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
                <div className="min-w-0">
                  <h2 className="text-2xl">{g.name}</h2>
                  {g.name === OTHER_GROUP && <p className="text-xs text-muted-foreground">Earlier sample entries, not part of a Signature Collection.</p>}
                </div>
                {g.name !== OTHER_GROUP && (
                  <Button size="sm" variant="ghost" onClick={() => setVisible.mutate({ ids: g.items.map((e) => e.id), active: !allOn })}>{allOn ? "Hide all" : "Show all"}</Button>
                )}
              </div>
              <ul className="mt-3 divide-y divide-border rounded-sm border border-border bg-card">
                {g.items.map((e) => (
                  <li key={e.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 p-3 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
                    {e.image_url ? <img src={e.image_url} alt="" loading="lazy" className="size-14 shrink-0 rounded-sm bg-muted object-cover" /> : <div className="size-14 shrink-0 rounded-sm bg-muted" aria-hidden />}
                    <div className="min-w-0">
                      <p className="truncate font-medium">{e.title}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {e.destination} · {priceLabel(e.price_from, e.currency)}{counts[e.id] ? ` · ${counts[e.id]} request${counts[e.id] === 1 ? "" : "s"}` : ""}
                      </p>
                    </div>
                    <div className="col-span-2 flex items-center justify-end gap-1 sm:col-span-1">
                      <label className="mr-2 flex items-center gap-2 text-xs">
                        <Switch checked={e.active} onCheckedChange={(c) => setVisible.mutate({ ids: [e.id], active: c })} aria-label={`${e.title} visible to clients`} />
                        {e.active ? "Visible" : "Hidden"}
                      </label>
                      <Button size="icon" variant="ghost" aria-label={`Edit ${e.title}`} onClick={() => edit(e)}><Pencil className="size-4" /></Button>
                      <Button size="icon" variant="ghost" aria-label={`Delete ${e.title}`} onClick={() => setToDelete(e)}><Trash2 className="size-4" /></Button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}

      <Dialog open={!!f} onOpenChange={(o) => !o && setF(null)}>
        <DialogContent className="max-h-[90svh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">{f?.id ? "Edit experience" : "New experience"}</DialogTitle>
            <DialogDescription>Leave the price empty to show "Price on request".</DialogDescription>
          </DialogHeader>
          {f && (
            <form onSubmit={(ev) => { ev.preventDefault(); save.mutate(f); }} className="space-y-3">
              <div className="space-y-1.5"><Label htmlFor="x-title">Title</Label><Input id="x-title" required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="x-collection">Collection</Label>
                  <select id="x-collection" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                    {COLLECTION_NAMES.map((c) => <option key={c} value={c}>{c}</option>)}
                    {!COLLECTION_NAMES.includes(f.category) && <option value={f.category}>{f.category} (not a collection)</option>}
                  </select>
                </div>
                <div className="space-y-1.5"><Label htmlFor="x-dest">Destination</Label><Input id="x-dest" required value={f.destination} onChange={(e) => setF({ ...f, destination: e.target.value })} /></div>
              </div>
              <div className="space-y-1.5"><Label htmlFor="x-desc">Description</Label><Textarea id="x-desc" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
              <div className="space-y-1.5">
                <Label htmlFor="x-img">Image link</Label>
                <Input id="x-img" type="url" placeholder="https://…" value={f.image_url} onChange={(e) => setF({ ...f, image_url: e.target.value })} />
                {f.image_url && <img src={f.image_url} alt="Image preview" className="aspect-[4/3] w-40 rounded-sm bg-muted object-cover" />}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><Label htmlFor="x-price">Price from (optional)</Label><Input id="x-price" type="number" min={0} step="any" placeholder="Price on request" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /></div>
                <div className="space-y-1.5"><Label htmlFor="x-cur">Currency</Label><Input id="x-cur" maxLength={3} value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value.toUpperCase() })} /></div>
              </div>
              <label className="flex items-center gap-3 text-sm"><Switch checked={f.active} onCheckedChange={(c) => setF({ ...f, active: c })} />Visible to clients</label>
              <Button type="submit" disabled={save.isPending} className="w-full bg-navy text-ivory">Save</Button>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          {toDelete && (counts[toDelete.id] ?? 0) > 0 ? (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>This experience has client requests</AlertDialogTitle>
                <AlertDialogDescription>"{toDelete.title}" is linked to {counts[toDelete.id]} past request{counts[toDelete.id] === 1 ? "" : "s"}, so it cannot be deleted. Hide it instead to keep the request history.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Close</AlertDialogCancel>
                {toDelete.active && <AlertDialogAction onClick={() => setVisible.mutate({ ids: [toDelete.id], active: false })}>Hide from clients</AlertDialogAction>}
              </AlertDialogFooter>
            </>
          ) : (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this experience?</AlertDialogTitle>
                <AlertDialogDescription>"{toDelete?.title}" will be removed from the catalogue permanently.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={(ev) => { ev.preventDefault(); if (toDelete) del.mutate(toDelete.id); }}>Delete</AlertDialogAction>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
