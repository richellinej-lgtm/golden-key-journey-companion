import { createFileRoute, notFound, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { meQuery } from "@/lib/session";
import { tripDetailQuery } from "@/lib/trip-queries";
import { TripView } from "@/components/gk/TripView";

export const Route = createFileRoute("/_authenticated/trips/$tripId")({
  head: () => ({
    meta: [
      { title: "Your itinerary — Golden Key Privé" },
      { name: "description", content: "Your private day-by-day itinerary." },
      { property: "og:title", content: "Your itinerary — Golden Key Privé" },
      { property: "og:description", content: "Private itinerary." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async ({ context, params }) => {
    const d = await context.queryClient.ensureQueryData(tripDetailQuery(params.tripId));
    if (!d.trip) throw notFound();
  },
  component: TripPage,
  notFoundComponent: () => (
    <div className="p-16 text-center"><h1 className="text-3xl">Journey not found</h1><Link to="/trips" className="mt-4 inline-block text-gold underline">Back to journeys</Link></div>
  ),
  errorComponent: ({ error }: ErrorComponentProps) => <div className="p-16 text-center">{error instanceof Error ? error.message : "Something went wrong."}</div>,
});

function TripPage() {
  const { tripId } = Route.useParams();
  const { data } = useSuspenseQuery(tripDetailQuery(tripId));
  const { data: me } = useSuspenseQuery(meQuery);
  if (!data.trip) {
    return (
      <div className="p-16 text-center"><h1 className="text-3xl">This journey is not available</h1><p className="mt-2 text-muted-foreground">Please contact your concierge if you believe this is a mistake.</p><Link to="/trips" className="mt-4 inline-block text-gold underline">Back to journeys</Link></div>
    );
  }
  return <TripView trip={data.trip} items={data.items} payments={data.payments} docs={data.docs} clientName={me?.fullName.split(" ")[0] ?? ""} />;
}
