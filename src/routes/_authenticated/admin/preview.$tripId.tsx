import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { tripDetailQuery } from "@/lib/trip-queries";
import { TripView } from "@/components/gk/TripView";

export const Route = createFileRoute("/_authenticated/admin/preview/$tripId")({
  head: () => ({ meta: [{ title: "Preview itinerary — Golden Key Privé" }, { name: "description", content: "Client preview." }, { property: "og:title", content: "Preview" }, { property: "og:description", content: "Client preview." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(tripDetailQuery(params.tripId)),
  component: Preview,
  errorComponent: () => <p className="p-10">Preview unavailable.</p>,
});

function Preview() {
  const { tripId } = Route.useParams();
  const { data } = useSuspenseQuery(tripDetailQuery(tripId));
  if (!data.trip) return <p className="p-10">Not found.</p>;
  return (
    <div className="-mx-4 -my-10 md:-mx-8">
      <div className="bg-champagne px-5 py-2 text-sm"><Link to="/admin/trips/$tripId" params={{ tripId }} className="text-navy underline">← Back to editor</Link></div>
      <TripView trip={data.trip} items={data.items} payments={data.payments} docs={data.docs} clientName="Traveller" preview />
    </div>
  );
}
