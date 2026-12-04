import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fmtDate } from "@/lib/trip-utils";
import { AdminHeader } from "@/components/gk/AdminHeader";
import type { Database } from "@/integrations/supabase/types";

type Status = Database["public"]["Enums"]["request_status"];
const requestsQuery = queryOptions({
  queryKey: ["admin", "requests"],
  queryFn: async () => {
    const [r, c] = await Promise.all([
      supabase.from("experience_requests").select("*, experiences(title, destination), trips(title)").order("created_at", { ascending: false }),
      supabase.from("clients").select("user_id, full_name"),
    ]);
    const names = new Map((c.data ?? []).map((x) => [x.user_id, x.full_name]));
    return (r.data ?? []).map((x) => ({ ...x, client: names.get(x.user_id) ?? "Client" }));
  },
});

export const Route = createFileRoute("/_authenticated/admin/requests")({
  head: () => ({ meta: [{ title: "Requests — Golden Key Privé" }, { name: "description", content: "Client experience requests." }, { property: "og:title", content: "Requests" }, { property: "og:description", content: "Client requests." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(requestsQuery),
  component: Requests,
});

function Requests() {
  const { data } = useSuspenseQuery(requestsQuery);
  const qc = useQueryClient();
  const upd = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: Status }) => { await supabase.from("experience_requests").update({ status }).eq("id", id); },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin"] }),
  });
  return (
    <div>
      <AdminHeader eyebrow="Inbox" title="Experience requests" />
      <ul className="space-y-3">
        {data.map((r) => (
          <li key={r.id} className="grid gap-3 rounded-sm border border-border bg-card p-5 sm:grid-cols-[minmax(0,1fr)_auto]">
            <div className="min-w-0">
              <p className="font-serif text-xl">{r.experiences?.title ?? "Experience"}</p>
              <p className="text-sm text-muted-foreground">{r.client}{r.trips?.title ? ` · ${r.trips.title}` : ""} · {r.guests} guests · {r.preferred_date ? fmtDate(r.preferred_date, "d MMM yyyy") : "flexible date"}</p>
              {r.notes && <p className="mt-2 text-sm italic">“{r.notes}”</p>}
            </div>
            <select aria-label="Request status" value={r.status} onChange={(e) => upd.mutate({ id: r.id, status: e.target.value as Status })} className="h-fit rounded-md border border-input bg-background px-3 py-2 text-sm">
              {["new", "in_progress", "confirmed", "declined"].map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
            </select>
          </li>
        ))}
        {!data.length && <li className="text-muted-foreground">No requests yet.</li>}
      </ul>
    </div>
  );
}
