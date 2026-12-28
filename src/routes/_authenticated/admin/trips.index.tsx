import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Copy, Plus, LayoutTemplate } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { duplicateTrip } from "@/lib/admin-actions";
import { DEFAULT_CONCIERGE_WHATSAPP, fmtRange, type Trip } from "@/lib/trip-utils";
import { AdminHeader } from "@/components/gk/AdminHeader";
import { PrivateImage } from "@/components/gk/PrivateImage";
import { Button } from "@/components/ui/button";

const allTripsQuery = queryOptions({
  queryKey: ["admin", "trips"],
  queryFn: async () => {
    const { data, error } = await supabase.from("trips").select("*, trip_clients(clients(full_name))").order("start_date", { ascending: false, nullsFirst: true });
    if (error) throw error;
    return data;
  },
});

export const Route = createFileRoute("/_authenticated/admin/trips/")({
  head: () => ({ meta: [{ title: "Itineraries — Golden Key Privé" }, { name: "description", content: "Manage itineraries and templates." }, { property: "og:title", content: "Itineraries — Golden Key Privé" }, { property: "og:description", content: "Manage itineraries." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(allTripsQuery),
  component: TripsAdmin,
});

function TripsAdmin() {
  const { data } = useSuspenseQuery(allTripsQuery);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const create = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.from("trips").insert({ title: "New journey", destination: "Sint Maarten", concierge_whatsapp: DEFAULT_CONCIERGE_WHATSAPP }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (t) => { qc.invalidateQueries({ queryKey: ["admin"] }); navigate({ to: "/admin/trips/$tripId", params: { tripId: t.id } }); },
  });
  const dup = useMutation({
    mutationFn: (v: { id: string; fromTemplate: boolean }) => duplicateTrip(v.id, v.fromTemplate ? { title: "New journey from template" } : {}),
    onSuccess: (t) => { toast.success("Draft created"); qc.invalidateQueries({ queryKey: ["admin"] }); navigate({ to: "/admin/trips/$tripId", params: { tripId: t.id } }); },
    onError: () => toast.error("Could not duplicate."),
  });

  const templates = data.filter((t) => t.is_template);
  const trips = data.filter((t) => !t.is_template);

  const Card = ({ t, template }: { t: (typeof data)[number]; template?: boolean }) => (
    <div className="overflow-hidden rounded-sm border border-border bg-card">
      <Link to="/admin/trips/$tripId" params={{ tripId: t.id }} className="block">
        {t.cover_image_url ? <PrivateImage src={t.cover_image_url} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover" /> : <div className="aspect-[16/9] bg-champagne" />}
      </Link>
      <div className="p-4">
        <div className="flex items-center gap-2">
          <StatusBadge t={t} />
          <span className="truncate text-xs text-muted-foreground">{t.trip_clients.map((c) => c.clients?.full_name).join(", ") || "Unassigned"}</span>
        </div>
        <Link to="/admin/trips/$tripId" params={{ tripId: t.id }} className="mt-2 block font-serif text-xl leading-snug hover:text-gold">{t.title}</Link>
        <p className="text-sm text-muted-foreground">{t.destination} · {fmtRange(t.start_date, t.end_date)}</p>
        <div className="mt-3 flex gap-2">
          <Button size="sm" variant="outline" onClick={() => dup.mutate({ id: t.id, fromTemplate: !!template })}>
            {template ? <><LayoutTemplate className="size-4" />Use template</> : <><Copy className="size-4" />Duplicate</>}
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div>
      <AdminHeader eyebrow="Journeys" title="Itineraries" action={<Button onClick={() => create.mutate()} className="bg-navy text-ivory"><Plus className="size-4" />New itinerary</Button>} />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{trips.map((t) => <Card key={t.id} t={t} />)}</div>
      <h2 className="mt-14 text-3xl">Templates</h2>
      <p className="text-sm text-muted-foreground">Reusable outlines. Mark any itinerary as a template from its editor.</p>
      <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{templates.map((t) => <Card key={t.id} t={t} template />)}</div>
    </div>
  );
}

function StatusBadge({ t }: { t: Pick<Trip, "status" | "is_template" | "is_test"> }) {
  const label = t.is_template ? "Template" : t.is_test ? `Test · ${t.status}` : t.status;
  const cls = t.is_template ? "bg-navy text-ivory" : t.status === "published" ? "bg-champagne" : "border border-gold";
  return <span className={`eyebrow shrink-0 rounded-sm px-2 py-0.5 text-[0.55rem] ${cls}`}>{label}</span>;
}
