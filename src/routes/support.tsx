import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import {
  ArrowRight,
  KeyRound,
  LockKeyhole,
  Mail,
  Map,
  MessageCircle,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { PublicPage } from "@/components/gk/PublicPage";
import { LEGAL_NAME, PRIVACY_EMAIL, REGISTERED_ADDRESS } from "@/lib/account-deletion";

export const Route = createFileRoute("/support")({
  head: () => ({
    meta: [
      { title: "Client support — Golden Key Privé" },
      {
        name: "description",
        content: "Get help with your Golden Key Privé invitation, sign-in, password, journeys, reservations, privacy or account deletion.",
      },
      { property: "og:title", content: "Client support — Golden Key Privé" },
      {
        property: "og:description",
        content: "Personal support from Golden Key Concierge for your account, journeys and reservations.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SupportPage,
});

const SUPPORT_EMAIL = PRIVACY_EMAIL;
const WHATSAPP_URL = "https://wa.me/17215840828";
const WHATSAPP_DISPLAY = "+1 (721) 584-0828";

const internalLinkClass = "text-navy underline decoration-gold underline-offset-4";

function SupportCard({
  icon,
  title,
  children,
  action,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
  action: ReactNode;
}) {
  return (
    <article className="flex h-full flex-col rounded-sm border border-navy/10 bg-card p-5 shadow-sm">
      <div className="flex size-10 items-center justify-center rounded-full bg-champagne text-navy" aria-hidden="true">
        {icon}
      </div>
      <h3 className="mt-4 text-2xl">{title}</h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-navy/75">{children}</p>
      <div className="mt-5">{action}</div>
    </article>
  );
}

function ActionLink({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm font-medium text-navy underline decoration-gold underline-offset-4">
      {children}
      <ArrowRight className="size-4" aria-hidden="true" />
    </span>
  );
}

function SupportPage() {
  return (
    <PublicPage>
      <section className="relative overflow-hidden rounded-sm bg-navy px-6 py-10 text-ivory shadow-elegant sm:px-10 sm:py-12">
        <div className="pointer-events-none absolute -right-20 -top-24 size-64 rounded-full border border-gold/20" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-8 -top-12 size-40 rounded-full border border-gold/20" aria-hidden="true" />
        <div className="relative">
          <p className="eyebrow text-gold">Golden Key Privé · Client support</p>
          <h1 className="mt-4 max-w-xl text-4xl leading-tight sm:text-5xl">How can we help?</h1>
          <p className="mt-4 max-w-xl leading-relaxed text-ivory/80">
            Whether you are expecting an invitation, preparing for a journey or need help with your account, your concierge is here to assist.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href={`mailto:${SUPPORT_EMAIL}?subject=Golden%20Key%20Priv%C3%A9%20support`}
              className="inline-flex items-center justify-center gap-2 rounded-sm bg-gold-gradient px-5 py-3 text-sm font-medium text-navy-deep shadow-elegant"
            >
              <Mail className="size-4" aria-hidden="true" />
              Email support
            </a>
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-sm border border-gold/70 px-5 py-3 text-sm font-medium text-gold hover:bg-gold hover:text-navy-deep"
            >
              <MessageCircle className="size-4" aria-hidden="true" />
              WhatsApp your concierge
            </a>
          </div>
        </div>
      </section>

      <section className="mt-12">
        <p className="eyebrow text-gold">Assistance, whenever you need it</p>
        <h2 className="mt-3 text-3xl sm:text-4xl">Support for every step</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <SupportCard
            icon={<KeyRound className="size-5" />}
            title="Invitations & sign in"
            action={
              <Link to="/auth">
                <ActionLink>Go to sign in</ActionLink>
              </Link>
            }
          >
            Golden Key Privé is available by personal invitation. Use the email address your concierge invited and check your spam folder if the invitation has not arrived. If the link has expired or you have not received it, contact your concierge.
          </SupportCard>
          <SupportCard
            icon={<LockKeyhole className="size-5" />}
            title="Password reset"
            action={
              <Link to="/auth">
                <ActionLink>Request a reset link</ActionLink>
              </Link>
            }
          >
            On the sign-in page, choose “Forgot your password?”, enter your account email and follow the reset link. If the link expires, request a new one. We will never ask you to send us your password.
          </SupportCard>
          <SupportCard
            icon={<Map className="size-5" />}
            title="Journeys & reservations"
            action={
              <a href={WHATSAPP_URL} target="_blank" rel="noreferrer">
                <ActionLink>WhatsApp your concierge</ActionLink>
              </a>
            }
          >
            For itinerary questions, reservation changes, arrival details or travel documents, contact your concierge. Include your journey name, travel dates and the reservation concerned so we can help efficiently.
          </SupportCard>
          <SupportCard
            icon={<Wrench className="size-5" />}
            title="Technical support"
            action={
              <a href={`mailto:${SUPPORT_EMAIL}?subject=Technical%20support`}>
                <ActionLink>Email technical support</ActionLink>
              </a>
            }
          >
            If a page will not load or something looks wrong, email us with the page, time, device and browser, and a screenshot if helpful. Please never include your password or payment details.
          </SupportCard>
        </div>
      </section>

      <section className="mt-12 rounded-sm bg-champagne px-6 py-8 sm:px-8">
        <p className="eyebrow text-gold">Your details, your choices</p>
        <h2 className="mt-3 text-3xl">Privacy & your account</h2>
        <p className="mt-3 leading-relaxed text-navy/80">
          Learn how Golden Key Concierge handles your details, or request deletion of your Golden Key Privé account.
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <Link
            to="/privacy"
            className="flex items-center justify-between gap-4 rounded-sm bg-background px-5 py-4 text-navy shadow-sm hover:bg-card"
          >
            <span className="flex items-center gap-3">
              <ShieldCheck className="size-5 shrink-0 text-gold" aria-hidden="true" />
              <span className="font-medium">Privacy policy</span>
            </span>
            <ArrowRight className="size-4 shrink-0 text-gold" aria-hidden="true" />
          </Link>
          <Link
            to="/delete-account"
            className="flex items-center justify-between gap-4 rounded-sm bg-background px-5 py-4 text-navy shadow-sm hover:bg-card"
          >
            <span className="flex items-center gap-3">
              <KeyRound className="size-5 shrink-0 text-gold" aria-hidden="true" />
              <span className="font-medium">Delete your account</span>
            </span>
            <ArrowRight className="size-4 shrink-0 text-gold" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="mt-12 border-t border-gold/40 pt-10">
        <p className="eyebrow text-gold">A direct line to our team</p>
        <h2 className="mt-3 text-3xl">Contact Golden Key Concierge</h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div>
            <h3 className="text-xl">Email</h3>
            <a href={`mailto:${SUPPORT_EMAIL}`} className={`mt-2 inline-block break-all ${internalLinkClass}`}>
              {SUPPORT_EMAIL}
            </a>
          </div>
          <div>
            <h3 className="text-xl">WhatsApp</h3>
            <a href={WHATSAPP_URL} target="_blank" rel="noreferrer" className={`mt-2 inline-block ${internalLinkClass}`}>
              {WHATSAPP_DISPLAY}
            </a>
          </div>
        </div>
        <address className="mt-8 not-italic leading-relaxed text-navy/80">
          <strong className="font-medium text-navy">{LEGAL_NAME}</strong>
          <br />
          {REGISTERED_ADDRESS}
        </address>
      </section>
    </PublicPage>
  );
}
