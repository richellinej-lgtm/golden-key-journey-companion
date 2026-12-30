import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Mail, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { inviteClient } from "@/lib/admin.functions";
import { rotateDocumentAddresses } from "@/lib/document-rotation.functions";
import { rotationMessage } from "@/lib/document-rotation";
import { AdminHeader } from "@/components/gk/AdminHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const clientsQuery = queryOptions({
  queryKey: ["admin", "clients"],
  queryFn: async () => {
    const { data, error } = await supabase.from("clients").select("*, trip_clients(trip_id, trips(title))").order("full_name");
    if (error) throw error;
    return data;
  },
});

export const Route = createFileRoute("/_authenticated/admin/clients")({
  head: () => ({ meta: [{ title: "Clients — Golden Key Privé" }, { name: "description", content: "Manage client accounts." }, { property: "og:title", content: "Clients — Golden Key Privé" }, { property: "og:description", content: "Manage client accounts." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(clientsQuery),
  component: Clients,
});

function Clients() {
  const { data } = useSuspenseQuery(clientsQuery);
  const qc = useQueryClient();
  const invite = useServerFn(inviteClient);
  const rotate = useServerFn(rotateDocumentAddresses);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ full_name: "", email: "", phone: "", home_city: "" });

  const add = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("clients").insert({ ...f, email: f.email.trim().toLowerCase() });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Client added"); setOpen(false); setF({ full_name: "", email: "", phone: "", home_city: "" }); qc.invalidateQueries({ queryKey: ["admin"] }); },
    onError: (e: Error) => toast.error(e.message.includes("duplicate") ? "A client with this email already exists." : "Could not add client."),
  });
  const send = useMutation({
    mutationFn: (clientId: string) => invite({ data: { clientId, origin: window.location.origin } }),
    onSuccess: (r) => { (r.ok ? toast.success : toast.error)(r.message); qc.invalidateQueries({ queryKey: ["admin"] }); },
    onError: () => toast.error("The invitation could not be sent."),
  });
  const del = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("clients").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin"] }),
    onError: () => toast.error("This client has invoices of their own. Remove those invoices first, or deactivate the client instead."),
  });
  const setAccess = useMutation({
    mutationFn: async ({ id, on }: { id: string; on: boolean }) => { const { error } = await supabase.from("clients").update({ access_enabled: on }).eq("id", id); if (error) throw error; },
    onSuccess: (_d, v) => {
      toast.success(v.on ? "Client access activated" : "Client access deactivated");
      void qc.invalidateQueries({ queryKey: ["admin"] });
      // Access is already withdrawn; giving the documents new addresses is an extra step that never undoes it.
      if (!v.on) {
        rotate({ data: { cause: "account_off", clientId: v.id } })
          .then((r) => { const m = rotationMessage(r); if (m) toast[m.tone](m.text); })
          .catch(() => toast.error("Access was withdrawn, but the documents could not be given new addresses."));
      }
    },
    onError: () => toast.error("Could not change access."),
  });

  return (
    <div>
      <AdminHeader eyebrow="Accounts" title="Clients" action={<Button onClick={() => setOpen(true)} className="bg-navy text-ivory"><Plus className="size-4" />Add client</Button>} />
      <p className="-mt-3 mb-6 text-sm">
        <Link to="/admin/deletions" className="underline decoration-gold underline-offset-4">Account deletion requests</Link>
        <span className="mx-2 text-muted-foreground">·</span>
        <Link to="/admin/emails" className="underline decoration-gold underline-offset-4">Email activity</Link>
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        {data.map((c) => {
          const status = c.user_id ? "Active portal" : c.invited_at ? "Invitation sent" : "Not yet invited";
          return (
            <div key={c.id} className="rounded-sm border border-border bg-card p-5">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                <div className="min-w-0">
                  <p className="truncate font-serif text-2xl">{c.full_name}</p>
                  <p className="truncate text-sm text-muted-foreground">{c.email}{c.home_city ? ` · ${c.home_city}` : ""}</p>
                </div>
                <span className={`eyebrow h-fit rounded-sm px-2 py-1 text-[0.55rem] ${c.user_id ? "bg-champagne" : "border border-gold"}`}>{status}</span>
              </div>
              <p className="mt-3 text-sm">{c.trip_clients.length ? c.trip_clients.map((tc) => tc.trips?.title).join(" · ") : <span className="text-muted-foreground">No journeys assigned</span>}</p>
              <label className="mt-4 flex items-center gap-2 text-sm">
                <Switch aria-label={`Access for ${c.full_name}`} checked={c.access_enabled} disabled={setAccess.isPending} onCheckedChange={(on) => setAccess.mutate({ id: c.id, on })} />
                {c.access_enabled ? "Access active" : <span className="text-destructive">Access deactivated — no journeys visible</span>}
              </label>
              <div className="mt-4 flex gap-2">
                {!c.user_id && (
                  <Button size="sm" variant="outline" disabled={send.isPending} onClick={() => send.mutate(c.id)}><Mail className="size-4" />{c.invited_at ? "Resend invitation" : "Send invitation"}</Button>
                )}
                <Button size="sm" variant="ghost" aria-label={`Delete ${c.full_name}`} onClick={() => confirm(`Remove ${c.full_name}? Their journey assignments will be removed.`) && del.mutate(c.id)}><Trash2 className="size-4" /></Button>
              </div>
            </div>
          );
        })}
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle className="font-serif text-2xl">New client</DialogTitle></DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); add.mutate(); }} className="space-y-3">
            {([["full_name", "Full name", true], ["email", "Email", true], ["phone", "Phone", false], ["home_city", "Home city", false]] as const).map(([k, l, req]) => (
              <div key={k} className="space-y-1.5"><Label htmlFor={k}>{l}</Label><Input id={k} required={req} type={k === "email" ? "email" : "text"} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></div>
            ))}
            <Button type="submit" disabled={add.isPending} className="w-full bg-navy text-ivory">Save client</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
