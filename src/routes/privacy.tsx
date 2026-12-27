import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { PublicPage } from "@/components/gk/PublicPage";
import { DELETION_DAYS, KEEP_REASONS, LEGAL_NAME, PRIVACY_EMAIL, REGISTERED_ADDRESS } from "@/lib/account-deletion";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy policy — Golden Key Privé" },
      { name: "description", content: "How Golden Key Concierge LLC handles the personal, travel and payment details in the Golden Key Privé website and mobile apps." },
      { property: "og:title", content: "Privacy policy — Golden Key Privé" },
      { property: "og:description", content: "What we collect, who receives it, how long we keep it and how to delete your account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PrivacyPage,
});

const linkClass = "text-navy underline decoration-gold underline-offset-4";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-2xl">{title}</h2>
      <div className="mt-3 space-y-3 leading-relaxed text-navy/80">{children}</div>
    </section>
  );
}

function List({ items }: { items: ReactNode[] }) {
  return (
    <ul className="list-disc space-y-1.5 pl-5">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

function PrivacyPage() {
  return (
    <PublicPage>
      <p className="eyebrow text-gold">{LEGAL_NAME} · Sint Maarten</p>
      <h1 className="mt-3 text-4xl md:text-5xl">Privacy policy</h1>
      <p className="mt-4 text-navy/70">
        This policy covers the Golden Key Privé website at goldenkeyjourney.com and the Golden Key Privé apps for Android and iPhone. Last updated 27 December 2026.
      </p>

      <div className="mt-12 space-y-10">
        <Section title="Who we are">
          <p>
            Golden Key Privé is operated by {LEGAL_NAME}, a luxury travel concierge based in Sint Maarten. We decide how your details are used and are your contact for any privacy question:{" "}
            <a href={`mailto:${PRIVACY_EMAIL}`} className={linkClass}>{PRIVACY_EMAIL}</a>.
          </p>
          <p>Registered address: {REGISTERED_ADDRESS}.</p>
          <p>Golden Key Privé is by invitation only and is intended for adult clients. Accounts are created by your concierge; nobody can register on their own.</p>
        </Section>

        <Section title="What we collect">
          <List
            items={[
              <><strong>Account details.</strong> Your email address and password (which our team cannot see), or the email address of your Lovable account if you sign in that way, and the times you verified your email and last signed in.</>,
              <><strong>Google sign-in details.</strong> Only if you choose "Continue with Google": the name, email address, profile picture link and account number that Google gives us for your Google account. We do not receive your Google password, contacts or anything else from your Google account.</>,
              <><strong>Your client profile.</strong> Your name, email address, phone number, home city and your concierge's notes about your preferences. Your concierge enters these.</>,
              <><strong>Your journeys.</strong> Destinations, dates, residences, flights, transfers, reservations, suppliers, confirmation codes and instructions.</>,
              <><strong>Documents and photos.</strong> Confirmations, vouchers and other travel documents your concierge adds to your journey, and journey photos. You do not upload files yourself.</>,
              <><strong>Invoices and payment records.</strong> Invoice descriptions, amounts, due dates and status, and a record of each payment we have verified: amount, date, reference and who verified it.</>,
              <><strong>Experience requests.</strong> The experience you asked for, your preferred date, the number of guests and any note you write.</>,
              <><strong>Access records.</strong> Which journeys are assigned to you and whether your access is open, and who changed it.</>,
              <><strong>Security and technical records.</strong> Each time you sign in, and each time the website or the app contacts our servers, the following is recorded automatically: your IP address, a description of your browser or device, the time, the address requested and, when you are signed in, your account number. An approximate location (city, region and country) is worked out from the IP address. Each sign-in session also keeps the IP address and device description with your account.</>,
            ]}
          />
          <p>We do not collect card or bank details, your precise (GPS) location, your contacts, or advertising identifiers. The apps and the website never ask for your location; the approximate location above comes only from the IP address.</p>
        </Section>

        <Section title="Why we use it">
          <p>Only to arrange and look after your journey: to build your itinerary, make reservations in your name, show you what has been arranged, record what has been paid and answer your requests. We do not advertise to you, profile you or sell your information.</p>
          <p>The security and technical records are used only to keep accounts secure and to find and fix faults.</p>
        </Section>

        <Section title="Who can see it">
          <p>You, and the Golden Key Concierge team members looking after your journey. Other clients never see your journey, documents or payments. Travellers on the same booking see the shared itinerary and shared invoices, never each other's individual invoices.</p>
          <p>Private documents and photos are never public. They open only through a link created for you when you tap them, which stops working after a few minutes.</p>
        </Section>

        <Section title="Services that receive your details">
          <List
            items={[
              <><strong>Lovable Cloud</strong> hosts the website, the database, private files and sign-in, and sends invitation and password emails for us. It holds everything listed above on our behalf. Our database is hosted in the European Union. Lovable uses other companies to run this service, such as cloud hosting, network and email delivery providers; it publishes the current list at <a href="https://trust.lovable.dev/subprocessors" className={linkClass} target="_blank" rel="noreferrer">trust.lovable.dev/subprocessors</a>.</>,
              <><strong>Google</strong>, if you choose "Continue with Google": Google confirms your identity and learns that you sign in to Golden Key Privé. It gives us the details listed under "Google sign-in details" above.</>,
              <><strong>Google Fonts</strong>, on the website only: the website loads its typefaces from Google's servers, so Google receives your browser's request, including your IP address, on every page.</>,
              <><strong>Lovable sign-in</strong>, if you choose it: we receive the email address of that account.</>,
              <><strong>WhatsApp</strong>, only when you tap a WhatsApp button: the conversation takes place in WhatsApp under its own terms.</>,
              <><strong>Mercury</strong>, only when you open a payment link: your payment details go to the payment provider, never to us or to this app.</>,
              <><strong>Travel suppliers</strong> such as a villa, a captain or a chauffeur receive only the details needed for the service they provide to you.</>,
            ]}
          />
          <p>Each of these services has its own privacy terms. We may also disclose information where the law requires it.</p>
        </Section>

        <Section title="Payments">
          <p>Golden Key Privé does not take payments and stores no card or bank details. You pay through a secure external link. We then record that the payment was received, which is what opens your journey.</p>
        </Section>

        <Section title="Security, logs and backups">
          <p>Every connection between your device and our servers is encrypted. Passwords are stored only in a scrambled form that cannot be read back, by us or by anyone else. Each client can open only their own journeys, documents and invoices.</p>
          <p>The security and technical records described under "What we collect" are kept in our hosting provider's logs, not in our own client records. They cover the website and the apps alike. Our team cannot browse them inside Golden Key Privé, and they cannot be erased for one person on request. They expire on the provider's own schedule. The provider does not publish a retention period for these logs, so we cannot state one here.</p>
          <p>Our hosting provider takes a daily backup of the database. According to its documentation, backups are kept for about 14 days and do not include stored files. Details we delete can therefore remain in a backup until it expires.</p>
        </Section>

        <Section title="Website statistics and cookies">
          <p><strong>This section applies to the website only.</strong> Website analytics, Google Fonts and website cookies are separate from native mobile app activity.</p>
          <p>The Android 1.4 app is a native Expo React Native application. No dedicated advertising, analytics or crash-reporting SDK has been identified in its reviewed source. The reviewed source also does not show use of the website's visitor statistics, Google Fonts or cookies. Final production build verification remains outstanding, so these statements describe the reviewed source and are not a guarantee about the final production build.</p>
          <p>The reviewed Android app source uses our servers to sign you in, show your journeys, documents and invoices, send your experience requests and handle an account deletion request. The security and technical records above apply to those requests.</p>
          <p>Our website uses Lovable's visitor analytics. It uses no cookies, stores nothing on your device, does not keep IP addresses and does not identify you. Lovable collects this data for us. <a href="https://lovable.dev/privacy" className={linkClass} target="_blank" rel="noreferrer">Lovable's privacy policy</a> explains how it handles it.</p>
          <p>It records the pages visited, where visitors came from, their country, browser, operating system and device type, how long they stay, how fast pages load, errors, and which buttons and links are clicked. Detailed data is kept for 90 days and daily summaries for a year.</p>
          <p>We record clicks and other actions for every visitor, unless your browser sends a Global Privacy Control signal. We count basic visit statistics for every visitor: pages visited, time on page, page speed and errors. This uses no cookies and doesn't identify you.</p>
          <p>These statistics also run on the signed-in pages of the website. They are not connected to your account, but the page address recorded can include the internal number of a journey.</p>
          <p>Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days.</p>
          <p>When you sign in, your sign-in session is kept in your browser or on your phone so you stay signed in. Signing out removes it.</p>
        </Section>

        <Section title="How long we keep it">
          <List
            items={[
              "Your account, profile, journeys and documents: for as long as reasonably necessary to provide our services, administer your account, resolve disputes and meet applicable legal and accounting obligations.",
              "Invoices and verified payment records: for as long as accounting and tax law require, even after your account is deleted, without your contact details.",
              "Booking records needed for contracts with suppliers or to resolve a dispute: for the applicable limitation period.",
              "Website statistics: 90 days in detail, one year as daily summaries.",
              "Sign-in sessions, with their IP address and device description: until you sign out, the session expires or your account is deleted.",
              "Security logs kept by our hosting provider: on the provider's own schedule. It does not publish a period, so we cannot state one.",
              "Database backups: about 14 days, according to our hosting provider's documentation.",
            ]}
          />
          <p>We review client records manually and delete them manually when they are no longer needed, including through the account deletion process. There is no automatic deletion schedule for client records.</p>
        </Section>

        <Section title="Deleting your account">
          <p>
            You can ask us to delete your account at any time, from the Account screen in the app or the website, or from our{" "}
            <Link to="/delete-account" className={linkClass}>account deletion page</Link>. We complete requests within {DELETION_DAYS} days. That page lists exactly what is deleted and what we must keep.
          </p>
          <p>Private documents of a journey on which you were the only traveller are deleted with your account. We keep them only for one of these reasons, which is recorded with your request:</p>
          <List items={Object.values(KEEP_REASONS)} />
          <p>Golden Key Concierge manually reviews documents kept for one of these reasons. When the documented reason for retention no longer applies, the concierge deletes them manually; deletion is not automatic.</p>
          <p>When the deletion is completed, your concierge sends one confirmation email to the address your account used. A person sends it, not the system, and it names the reason if any documents were kept.</p>
          <p>A deletion cannot reach the backups and security logs described above straight away; they expire on their own schedule. Emails and WhatsApp conversations with your concierge are held outside the app and are not removed by an account deletion.</p>
        </Section>

        <Section title="Your choices">
          <p>You may ask to see the details we hold about you, to have them corrected, to receive a copy, or to object to how we use them. Write to <a href={`mailto:${PRIVACY_EMAIL}`} className={linkClass}>{PRIVACY_EMAIL}</a>. You may also complain to the data protection authority where you live.</p>
        </Section>

        <Section title="Changes to this policy">
          <p>When we change this policy we update the date at the top of this page. If a change affects how we use your details, we will tell you through your concierge before it takes effect.</p>
        </Section>
      </div>

      <section className="mt-12 rounded-sm bg-champagne px-6 py-8">
        <h2 className="text-2xl">Questions about your details</h2>
        <p className="mt-2 leading-relaxed text-navy/80">
          Email <a href={`mailto:${PRIVACY_EMAIL}`} className={linkClass}>{PRIVACY_EMAIL}</a> or write to your concierge on WhatsApp at{" "}
          <a href="https://wa.me/17215840828" className={linkClass}>+1 721 584 0828</a>. We answer every privacy request personally.
        </p>
      </section>
    </PublicPage>
  );
}
