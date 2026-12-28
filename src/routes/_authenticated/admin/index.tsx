import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AdminHeader } from "@/components/gk/AdminHeader";
import { businessInvoices, daysUntil, fmtMoney, fmtRange, outstanding } from "@/lib/trip-utils";

const overviewQuery = queryOptions({
  queryKey: ["admin", "overview"],
  queryFn: async () => {
    const [clients, trips, payments, requests] = await Promise.all([
      supabase.from("clients").select("id, user_id"),
      supabase.from("trips").select("*").eq("is_template", false).order("start_date"),
      supabase.from("payments").select("*"),
      supabase.from("experience_requests").select("id, status, created_at, experiences(title)").eq("status", "new"),
    ]);
    return { clients: clients.data ?? [], trips: trips.data ?? [], payments: payments.data ?? [], requests: requests.data ?? [] };
  },
});

export const Route = createFileRoute("/_authenticated/admin/")({
  head: () => ({ meta: [{ title: "Admin overview — Golden Key Privé" }, { name: "description", content: "Administrator overview." }, { property: "og:title", content: "Admin — Golden Key Privé" }, { property: "og:description", content: "Administrator overview." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(overviewQuery),
  component: Overview,
});

function Overview() {
  const { data } = useSuspenseQuery(overviewQuery);
  // Fictional test journeys and their invoices are left out of the business figures.
  const upcoming = data.trips.filter((t) => !t.is_test && t.status !== "archived" && (daysUntil(t.start_date) ?? -1) >= 0).slice(0, 5);
  const due = businessInvoices(data.payments, data.trips).reduce((s, p) => s + outstanding(p), 0);
  const stats = [
    ["Clients", data.clients.length],
    ["Active portals", data.clients.filter((c) => c.user_id).length],
    ["Upcoming journeys", upcoming.length],
    ["Outstanding (mixed currencies)", fmtMoney(due, "USD")],
  ] as const;
  return (
    <div>
      <AdminHeader eyebrow="Administrator" title="Concierge overview" action={<Link to="/admin/trips" className="rounded-sm bg-navy px-4 py-2.5 text-sm text-ivory">Itineraries</Link>} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(([l, v]) => (
          <div key={l} className="rounded-sm border border-border bg-card p-5">
            <p className="eyebrow text-[0.6rem] text-muted-foreground">{l}</p>
            <p className="mt-2 font-serif text-3xl">{v}</p>
          </div>
        ))}
      </div>
      <div className="mt-10 grid gap-8 lg:grid-cols-[2fr_1fr]">
        <section>
          <h2 className="text-2xl">Upcoming departures</h2>
          <ul className="mt-4 divide-y divide-border rounded-sm border border-border bg-card">
            {upcoming.map((t) => (
              <li key={t.id}>
                <Link to="/admin/trips/$tripId" params={{ tripId: t.id }} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 p-4 hover:bg-muted">
                  <span className="min-w-0"><span className="block truncate font-medium">{t.title}</span><span className="text-sm text-muted-foreground">{t.destination} · {fmtRange(t.start_date, t.end_date)}</span></span>
                  <span className="text-sm text-gold">{daysUntil(t.start_date)} days</span>
                </Link>
              </li>
            ))}
            {!upcoming.length && <li className="p-4 text-sm text-muted-foreground">No upcoming departures.</li>}
          </ul>
        </section>
        <section>
          <h2 className="text-2xl">New requests</h2>
          <ul className="mt-4 space-y-2">
            {data.requests.map((r) => (
              <li key={r.id} className="rounded-sm border border-border bg-card p-3 text-sm">{r.experiences?.title ?? "Experience"}</li>
            ))}
            {!data.requests.length && <li className="text-sm text-muted-foreground">No new requests.</li>}
          </ul>
          <Link to="/admin/requests" className="mt-3 inline-block text-sm text-gold underline">All requests</Link>
        </section>
      </div>
    </div>
  );
}
