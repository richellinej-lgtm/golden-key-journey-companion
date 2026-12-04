import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { MessageCircle } from "lucide-react";
import { meQuery } from "@/lib/session";
import { myTripsQuery } from "@/lib/trip-queries";
import { daysUntil, fmtRange, isPastTrip, whatsappLink, type Trip } from "@/lib/trip-utils";

export const Route = createFileRoute("/_authenticated/trips/")({
  head: () => ({
    meta: [
      { title: "My journeys — Golden Key Privé" },
      { name: "description", content: "Your upcoming and past journeys." },
      { property: "og:title", content: "My journeys — Golden Key Privé" },
      { property: "og:description", content: "Your upcoming and past journeys." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(myTripsQuery),
  component: TripsHome,
});

function TripsHome() {
  const { data: me } = useSuspenseQuery(meQuery);
  const { data: trips } = useSuspenseQuery(myTripsQuery);
  const upcoming = trips.filter((t) => !isPastTrip(t));
  const past = trips.filter((t) => isPastTrip(t)).reverse();
  const next = upcoming[0];
  const firstName = (me?.fullName ?? "").replace(/^(Dr\.|Mr\.|Mrs\.|Ms\.)\s*/, "").split(" ")[0];

  return (
    <div>
      {next ? <NextTrip trip={next} name={firstName ?? ""} /> : (
        <section className="bg-navy px-5 py-20 text-center text-ivory">
          <p className="eyebrow text-gold">Welcome, {firstName}</p>
          <h1 className="mt-3 text-4xl md:text-5xl">Your next journey is being prepared.</h1>
          <p className="mx-auto mt-3 max-w-md text-ivory/70">When your concierge publishes an itinerary, it will appear here.</p>
        </section>
      )}
      <div className="mx-auto max-w-6xl space-y-14 px-5 py-14 md:px-8">
        {upcoming.length > 1 && <TripList title="Upcoming journeys" trips={upcoming.slice(1)} />}
        {past.length > 0 && <TripList title="Past journeys" trips={past} muted />}
        {me?.isAdmin && (
          <p className="text-sm text-muted-foreground">You are signed in as an administrator. <Link to="/admin" className="text-gold underline">Open the admin portal</Link>.</p>
        )}
      </div>
    </div>
  );
}

function NextTrip({ trip, name }: { trip: Trip; name: string }) {
  const d = daysUntil(trip.start_date);
  const wa = whatsappLink(trip.concierge_whatsapp, `Hello ${trip.concierge_name ?? ""}`);
  return (
    <section className="relative isolate overflow-hidden text-ivory">
      {trip.cover_image_url && <img src={trip.cover_image_url} alt={trip.destination} fetchPriority="high" className="absolute inset-0 -z-10 h-full w-full object-cover" />}
      <div className="absolute inset-0 -z-10 bg-hero-fade" />
      <div className="mx-auto max-w-6xl px-5 pb-12 pt-32 md:px-8 md:pb-16 md:pt-48">
        <p className="eyebrow text-gold">Good to see you, {name}</p>
        <h1 className="mt-3 max-w-3xl text-4xl leading-tight md:text-6xl">{trip.title}</h1>
        <p className="mt-3 text-ivory/85">{trip.destination} · {fmtRange(trip.start_date, trip.end_date)}</p>
        <div className="mt-8 flex flex-wrap items-end gap-6">
          {d !== null && d > 0 ? (
            <div>
              <div className="font-serif text-7xl leading-none text-gold">{d}</div>
              <div className="eyebrow mt-1 text-ivory/70">days until departure</div>
            </div>
          ) : <div className="eyebrow rounded-sm border border-gold px-3 py-1.5 text-gold">Your journey is underway</div>}
          <div className="ml-auto flex flex-wrap gap-3">
            {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-sm border border-ivory/40 px-5 py-3 text-sm backdrop-blur-sm"><MessageCircle className="size-4" />Concierge</a>}
            <Link to="/trips/$tripId" params={{ tripId: trip.id }} className="rounded-sm bg-gold-gradient px-6 py-3 text-sm font-medium text-navy-deep shadow-elegant">View itinerary</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function TripList({ title, trips, muted }: { title: string; trips: Trip[]; muted?: boolean }) {
  return (
    <section>
      <h2 className="text-3xl">{title}</h2>
      <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {trips.map((t) => (
          <Link key={t.id} to="/trips/$tripId" params={{ tripId: t.id }} className="group overflow-hidden rounded-sm bg-card shadow-elegant">
            {t.cover_image_url && <img src={t.cover_image_url} alt={t.destination} loading="lazy" className={`aspect-[4/3] w-full object-cover transition-transform duration-700 group-hover:scale-105 ${muted ? "grayscale-[40%]" : ""}`} />}
            <div className="p-5">
              <p className="eyebrow text-[0.6rem] text-gold">{t.destination}</p>
              <h3 className="mt-1 text-2xl leading-snug">{t.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{fmtRange(t.start_date, t.end_date)}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
