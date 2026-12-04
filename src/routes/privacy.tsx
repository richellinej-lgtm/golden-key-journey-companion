import { createFileRoute, Link } from "@tanstack/react-router";
import { Logo } from "@/components/gk/Logo";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy — Golden Key Privé" },
      { name: "description", content: "How Golden Key Concierge handles the personal and travel details you share in Golden Key Privé." },
      { property: "og:title", content: "Privacy — Golden Key Privé" },
      { property: "og:description", content: "How your personal and travel details are handled." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PrivacyPage,
});

const SECTIONS = [
  {
    h: "What we collect",
    p: "Your name and email address, the journey details you ask us to arrange — dates, destinations, residences, preferences — and any documents you upload to your portal, such as passports, reservations or invoices.",
  },
  {
    h: "Why we collect it",
    p: "Only to prepare and look after your journey: to build your itinerary, make reservations in your name, and give you a single place to see everything your concierge has arranged.",
  },
  {
    h: "Who can see it",
    p: "You, and the Golden Key Concierge team members looking after your journey. Other clients never see your journey or documents. A supplier — a villa, a captain, a chauffeur — receives only the few details needed for the service they are providing to you.",
  },
  {
    h: "Where it is kept",
    p: "Your portal and its files are held on secure cloud infrastructure with access controlled by your sign-in. Private documents are not published anywhere and are not visible to anyone who is not signed in as you or as our team.",
  },
  {
    h: "Payments",
    p: "This app does not take card payments and stores no card numbers. Payments are made through secure links from a payment provider of your choice, and that provider's own privacy terms apply to the payment itself.",
  },
  {
    h: "How long we keep it",
    p: "For as long as you are a client, and afterwards only where we must keep records for accounting or legal reasons. Ask us and we will remove your account and files.",
  },
  {
    h: "Your choices",
    p: "You may ask at any time to see the details we hold about you, to have them corrected, or to close your account. There is no advertising and no sale of your information.",
  },
];

function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background text-navy">
      <header className="border-b border-sidebar-border bg-navy">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-5 py-4">
          <Logo size={40} to="/privacy" />
          <Link to="/auth" className="shrink-0 rounded-sm border border-gold/70 px-4 py-2 text-xs uppercase tracking-[0.2em] text-gold hover:bg-gold hover:text-navy-deep">
            Sign in
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-14 md:py-20">
        <p className="eyebrow text-gold">Golden Key Concierge · Sint Maarten</p>
        <h1 className="mt-3 text-4xl md:text-5xl">Privacy</h1>
        <p className="mt-4 text-navy/70">
          How your personal and travel details are handled inside Golden Key Privé. Last updated 4 December 2026.
        </p>

        <div className="mt-12 space-y-10">
          {SECTIONS.map((s) => (
            <section key={s.h}>
              <h2 className="text-2xl">{s.h}</h2>
              <p className="mt-2 leading-relaxed text-navy/75">{s.p}</p>
            </section>
          ))}
        </div>

        <section className="mt-12 rounded-sm bg-champagne px-6 py-8">
          <h2 className="text-2xl">Questions about your details</h2>
          <p className="mt-2 leading-relaxed text-navy/75">
            Write to your concierge on WhatsApp at{" "}
            <a href="https://wa.me/17215840828" className="text-gold underline underline-offset-4">
              +1 721 584 0828
            </a>
            , or reply to any message from Golden Key Concierge. We answer every privacy request personally.
          </p>
        </section>
      </main>

      <footer className="border-t border-sidebar-border px-5 py-8 text-center text-xs tracking-widest text-navy/45">
        © Golden Key Concierge · Sint Maarten ·{" "}
        <Link to="/privacy" className="underline underline-offset-4">
          Privacy
        </Link>
      </footer>
    </div>
  );
}
