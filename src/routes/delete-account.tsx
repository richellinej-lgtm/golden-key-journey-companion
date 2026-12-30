import { createFileRoute, Link } from "@tanstack/react-router";
import { PublicPage } from "@/components/gk/PublicPage";
import { DELETED_ITEMS, DELETION_DAYS, KEEP_REASONS, KEPT_ITEMS, LEGAL_NAME, NOT_REMOVED_AT_ONCE, PRIVACY_EMAIL, REGISTERED_ADDRESS } from "@/lib/account-deletion";

export const Route = createFileRoute("/delete-account")({
  head: () => ({
    meta: [
      { title: "Delete your account — Golden Key Privé" },
      { name: "description", content: "How to request deletion of your Golden Key Privé account, what is deleted and what Golden Key Concierge LLC must keep." },
      { property: "og:title", content: "Delete your account — Golden Key Privé" },
      { property: "og:description", content: "Request deletion of your Golden Key Privé account and its data." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DeleteAccountPage,
});

const linkClass = "text-navy underline decoration-gold underline-offset-4";

const STEPS = [
  "Sign in to Golden Key Privé, on this website or in the app.",
  "Open Account and choose “Delete my account”. You may give a reason, but you do not have to; the field can be left blank.",
  "Confirm with your password. If you sign in with Google or Lovable and have never set a password, set one first with “Forgot your password?” on the sign-in page, or use “Cannot sign in?” below. Your request is recorded and shown on your Account screen.",
  `Your concierge reviews it and completes the deletion within ${DELETION_DAYS} days. You can withdraw the request until then.`,
  "When the deletion is completed, one confirmation email is sent to the address your account used. It is sent automatically; if that is not possible, your concierge sends it personally.",
];

function DeleteAccountPage() {
  return (
    <PublicPage>
      <p className="eyebrow text-gold">{LEGAL_NAME} · Golden Key Privé</p>
      <h1 className="mt-3 text-4xl md:text-5xl">Delete your account</h1>
      <p className="mt-4 text-navy/70">
        You can ask us to delete your Golden Key Privé account and the details connected to it at any time. This applies to the website and to the Android app.
      </p>

      <section className="mt-12">
        <h2 className="text-2xl">How to request deletion</h2>
        <ol className="mt-4 space-y-3">
          {STEPS.map((s, i) => (
            <li key={s} className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 leading-relaxed text-navy/80">
              <span className="font-serif text-2xl text-gold">{i + 1}</span>
              <span className="pt-1">{s}</span>
            </li>
          ))}
        </ol>
        <Link to="/account" className="mt-8 inline-block rounded-sm bg-navy px-6 py-3 text-xs uppercase tracking-[0.2em] text-ivory hover:bg-navy-deep">
          Sign in to request deletion
        </Link>
        <p className="mt-4 text-sm leading-relaxed text-navy/70">
          We ask you to sign in so that nobody else can request the deletion of your account.
        </p>
      </section>

      <section className="mt-12 rounded-sm bg-champagne px-6 py-8">
        <h2 className="text-2xl">Cannot sign in?</h2>
        <p className="mt-2 leading-relaxed text-navy/80">
          Email <a href={`mailto:${PRIVACY_EMAIL}?subject=Account%20deletion%20request`} className={linkClass}>{PRIVACY_EMAIL}</a> from the address your account uses, or message your concierge on WhatsApp at{" "}
          <a href="https://wa.me/17215840828" className={linkClass}>+1 721 584 0828</a>. We confirm your identity by replying to the email address we already hold for you before anything is deleted.
        </p>
        <p className="mt-3 leading-relaxed text-navy/80">
          You can also write to us at {REGISTERED_ADDRESS}.
        </p>
      </section>

      <section className="mt-12 grid gap-10 md:grid-cols-2">
        <div>
          <h2 className="text-2xl">What is deleted</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-navy/80">
            {DELETED_ITEMS.map((x) => <li key={x}>{x}</li>)}
          </ul>
          <p className="mt-4 leading-relaxed text-navy/80">
            If you gave a reason, it is your own statement and cannot be rewritten by your concierge or an administrator. If you withdraw a request or it is not completed, the reason stays with that request until your account is deleted.
          </p>
        </div>
        <div>
          <h2 className="text-2xl">What we must keep</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-navy/80">
            {KEPT_ITEMS.map((x) => <li key={x}>{x}</li>)}
          </ul>
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-2xl">When private documents are kept</h2>
        <p className="mt-3 leading-relaxed text-navy/80">
          Private documents of a journey on which you were the only traveller are deleted with your account. Your concierge may keep them only for one of these reasons:
        </p>
        <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-navy/80">
          {Object.values(KEEP_REASONS).map((x) => <li key={x}>{x}</li>)}
        </ul>
        <p className="mt-4 leading-relaxed text-navy/80">
          The reason is recorded with your request and named in your confirmation email. Golden Key Concierge reviews retained documents and deletes them by hand when the documented reason for retention no longer applies; deletion is not automatic.
        </p>
      </section>

      <section className="mt-12">
        <h2 className="text-2xl">Details inside records we keep</h2>
        <p className="mt-3 leading-relaxed text-navy/80">
          Some records we keep are documents or free text, and they are kept as they were written. Journeys you shared with other travellers, and their documents, stay available to those travellers and may show your name and your reservations. Itineraries kept as booking records, invoice descriptions, and the reference and note of a verified payment may contain a name or other details that were typed into them, including details of children who travelled with you. Deleting your account removes your profile and its link to these records; it does not rewrite their text or edit the documents. Corrections to a payment reference or note are themselves recorded, with the earlier wording. Write to us if you would like a particular record reviewed: we will look at it by hand and tell you what can be removed and what we must keep.
        </p>
      </section>

      <section className="mt-12">
        <h2 className="text-2xl">What cannot be removed straight away</h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-navy/80">
          {NOT_REMOVED_AT_ONCE.map((x) => <li key={x}>{x}</li>)}
        </ul>
      </section>

      <p className="mt-12 leading-relaxed text-navy/70">
        An open balance does not by itself stop your request from being completed. If you have a journey in progress or an open balance, your concierge will contact you before completing the deletion; unpaid invoices are kept with your other invoices. More detail is in our{" "}
        <Link to="/privacy" className={linkClass}>privacy policy</Link>.
      </p>
    </PublicPage>
  );
}
