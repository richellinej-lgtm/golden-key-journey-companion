import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { experiencesQuery } from "@/lib/trip-queries";
import { fmtMoney } from "@/lib/trip-utils";
import { AdminHeader } from "@/components/gk/AdminHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/admin/catalog")({
  head: () => ({ meta: [{ title: "Catalog — Golden Key Privé" }, { name: "description", content: "Destination and experience catalog." }, { property: "og:title", content: "Catalog" }, { property: "og:description", content: "Experience catalog." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(experiencesQuery),
  component: Catalog,
});

function Catalog() {
  const { data } = useSuspenseQuery(experiencesQuery);
  const qc = useQueryClient();
  const blank = { title: "", destination: "", category: "Experience", description: "", image_url: "", price_from: 0, currency: "USD" };
  const [f, setF] = useState(blank);
  const [open, setOpen] = useState(false);
  const inv = () => qc.invalidateQueries({ queryKey: ["experiences"] });
  const add = useMutation({
    mutationFn: async () => { const { error } = await supabase.from("experiences").insert({ ...f, image_url: f.image_url || null }); if (error) throw error; },
    onSuccess: () => { setOpen(false); setF(blank); void inv(); toast.success("Experience added"); },
    onError: () => toast.error("Title and destination are required."),
  });
  const upd = useMutation({ mutationFn: async ({ id, active }: { id: string; active: boolean }) => { await supabase.from("experiences").update({ active }).eq("id", id); }, onSuccess: inv });
  const del = useMutation({ mutationFn: async (id: string) => { await supabase.from("experiences").delete().eq("id", id); }, onSuccess: inv });
  const groups = new Map<string, typeof data>();
  for (const e of data) groups.set(e.destination, [...(groups.get(e.destination) ?? []), e]);
  const byDest = [...groups.entries()];
  return (
    <div>
      <AdminHeader eyebrow="Worldwide" title="Destinations & experiences" action={<Button onClick={() => setOpen(true)} className="bg-navy text-ivory"><Plus className="size-4" />Add</Button>} />
      {byDest.map(([dest, list]) => (
        <section key={dest} className="mb-10">
          <h2 className="text-2xl">{dest}</h2>
          <ul className="mt-3 divide-y divide-border rounded-sm border border-border bg-card">
            {list.map((e) => (
              <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 p-4">
                <div className="min-w-0"><p className="truncate font-medium">{e.title}</p><p className="text-xs text-muted-foreground">{e.category}{e.price_from != null ? ` · from ${fmtMoney(Number(e.price_from), e.currency)}` : ""}</p></div>
                <label className="flex items-center gap-2 text-xs"><Switch checked={e.active} onCheckedChange={(c) => upd.mutate({ id: e.id, active: c })} />Visible</label>
                <Button size="icon" variant="ghost" aria-label={`Delete ${e.title}`} onClick={() => del.mutate(e.id)}><Trash2 className="size-4" /></Button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle className="font-serif text-2xl">New experience</DialogTitle></DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); add.mutate(); }} className="space-y-3">
            <Input required placeholder="Title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
            <div className="grid grid-cols-2 gap-2">
              <Input required placeholder="Destination" value={f.destination} onChange={(e) => setF({ ...f, destination: e.target.value })} />
              <Input placeholder="Category" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} />
            </div>
            <Textarea placeholder="Description" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
            <Input placeholder="Image URL" value={f.image_url} onChange={(e) => setF({ ...f, image_url: e.target.value })} />
            <div className="grid grid-cols-2 gap-2">
              <Input type="number" placeholder="Price from" value={f.price_from || ""} onChange={(e) => setF({ ...f, price_from: Number(e.target.value) })} />
              <Input placeholder="Currency" value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value.toUpperCase() })} />
            </div>
            <Button type="submit" className="w-full bg-navy text-ivory">Save</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
