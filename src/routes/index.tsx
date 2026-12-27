import { createFileRoute, Link } from "@tanstack/react-router";
import { KeyRound, Plane, Hotel, MessageCircle, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/gk/Logo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Golden Key Privé — Private Travel Concierge" },
      { name: "description", content: "Your private itineraries, reservations and personal concierge, by Golden Key Concierge of Sint Maarten." },
      { property: "og:title", content: "Golden Key Privé" },
      { property: "og:description", content: "Private travel concierge by Golden Key Concierge, Sint Maarten." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="bg-navy text-ivory">
      <section className="relative isolate min-h-[100svh] overflow-hidden">
        <img src="/images/sxm-bay.jpg" alt="Sint Maarten bay at golden hour" fetchPriority="high" width={1600} height={912} className="absolute inset-0 -z-10 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-hero-fade" />
        <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 md:px-8">
          <Logo size={48} />
          <Link to="/auth" className="shrink-0 rounded-sm border border-gold/70 px-4 py-2 text-xs uppercase tracking-[0.2em] text-gold hover:bg-gold hover:text-navy-deep">
            Sign in
          </Link>
        </header>
        <div className="mx-auto flex max-w-7xl flex-col justify-end px-5 pb-16 pt-[30vh] md:px-8 md:pb-24">
          <p className="eyebrow text-gold">Private · By invitation only</p>
          <h1 className="mt-4 max-w-4xl text-5xl leading-[1.02] md:text-7xl lg:text-8xl">
            Every journey, <em className="text-gold-soft">beautifully</em> held in one place.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-ivory/85">
            Golden Key Privé is the private client portal of Golden Key Concierge — your itinerary, reservations, documents and personal concierge, from Sint Maarten to anywhere in the world.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link to="/auth" className="inline-flex items-center gap-2 rounded-sm bg-gold-gradient px-6 py-3.5 text-sm font-medium text-navy-deep shadow-elegant">
              <KeyRound className="size-4" /> Enter your portal
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-background py-20 text-navy">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 md:grid-cols-4 md:px-8">
          {[
            { icon: Plane, t: "Day by day", d: "Flights, transfers and chauffeurs, minute by minute." },
            { icon: Hotel, t: "Your residences", d: "Villas and suites with photographs and arrival details." },
            { icon: MessageCircle, t: "A direct line", d: "WhatsApp your personal concierge, any hour." },
            { icon: ShieldCheck, t: "Strictly private", d: "Only you see the journeys and documents prepared for you." },
          ].map((f) => (
            <div key={f.t}>
              <f.icon className="size-6 text-gold" />
              <h3 className="mt-4 text-2xl">{f.t}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid md:grid-cols-2">
        <img src="/images/villa.jpg" alt="Villa terrace overlooking the sea" loading="lazy" width={1600} height={912} className="h-80 w-full object-cover md:h-full" />
        <div className="bg-champagne px-6 py-16 text-navy md:px-14 md:py-24">
          <p className="eyebrow text-gold">Golden Key Concierge · Sint Maarten</p>
          <h2 className="mt-3 text-4xl md:text-5xl">Luxury travel & destination management, worldwide.</h2>
          <p className="mt-5 text-navy/75">Access is extended personally by your concierge. If you are expecting an invitation, please check your email.</p>
        </div>
      </section>
      <footer className="px-5 py-8 text-center text-xs tracking-widest text-ivory/50">
        © Golden Key Concierge · Sint Maarten ·{" "}
        <Link to="/privacy" className="underline underline-offset-4 hover:text-gold">
          Privacy
        </Link>
        {" · "}
        <Link to="/delete-account" className="underline underline-offset-4 hover:text-gold">
          Delete account
        </Link>
      </footer>
    </div>
  );
}
