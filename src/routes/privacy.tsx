import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { PublicPage } from "@/components/gk/PublicPage";
import { DELETION_DAYS, KEEP_REASONS, LEGAL_NAME, PRIVACY_EMAIL, REGISTERED_ADDRESS } from "@/lib/account-deletion";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy policy — Golden Key Privé" },
      { name: "description", content: "How Golden Key Concierge LLC handles the personal, travel and payment details in the Golden Key Privé website and Android app." },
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
        This policy covers the Golden Key Privé website at goldenkeyjourney.com and the Golden Key Privé app for Android. Last updated: [publication date].
      </p>

      <div className="mt-12 space-y-10">
        <Section title="Who we are">
          <p>
            Golden Key Privé is operated by {LEGAL_NAME}, a luxury travel concierge based in Sint Maarten. We decide how your details are used and are your contact for any privacy question:{" "}
            <a href={`mailto:${PRIVACY_EMAIL}`} className={linkClass}>{PRIVACY_EMAIL}</a>.
          </p>
          <p>Registered address: {REGISTERED_ADDRESS}.</p>
          <p>Golden Key Privé is by invitation only and is intended for adult clients. Accounts are created by your concierge; nobody can register on their own. Accounts are for adults only; see "Children travelling with you" below.</p>
        </Section>

        <Section title="What we collect">
          <List
            items={[
              <><strong>Account details.</strong> Your email address and password (which our team cannot see), or the email address of your Lovable account if you sign in that way, and the times you verified your email and last signed in.</>,
              <><strong>Google sign-in details.</strong> Only if you choose "Continue with Google": the name, email address, profile picture link and account number that Google gives us for your Google account. We do not receive your Google password, contacts or anything else from your Google account.</>,
              <><strong>Your client profile.</strong> Your name, email address, phone number, home city and your concierge's notes about your preferences. Your concierge enters these.</>,
              <><strong>Your journeys.</strong> Destinations, dates, residences, flights, transfers, reservations, suppliers, confirmation codes and instructions.</>,
              <><strong>Documents and photos.</strong> Booking confirmations, vouchers, tickets and similar booking documents your concierge adds to your journey, and journey photos. We do not store copies of passports or identity documents. You do not upload files yourself.</>,
              <><strong>Invoices and payment records.</strong> Invoice descriptions, amounts, due dates and status, and a record of each payment we have verified: amount, date, reference and who verified it.</>,
              <><strong>Experience requests.</strong> The experience you asked for, your preferred date, the number of guests and any note you write.</>,
              <><strong>Access records.</strong> Which journeys are assigned to you and whether your access is open, and who changed it.</>,
              <><strong>Email records.</strong> For each email Golden Key Privé sends you: your email address, the kind of email, the time, and whether it was sent, rejected, returned as undeliverable, reported as spam or unsubscribed. "Sent" means that our email provider accepted the email for delivery; it does not show that the email reached your inbox. We also keep the date on which you were sent your welcome email and the email telling you a journey is open, so that each is sent only once. When an email to you is held back or cannot be sent, we keep a note of the kind of email and the reason, without its content, so that your concierge can tell you personally. We do not record whether you open an email. Our provider has not told us whether it records for itself that an email was delivered or opened; no such information is shown to our team.</>,
              <><strong>Security and technical records.</strong> Each time you sign in, and each time the website or the app contacts our servers, the following is recorded automatically: your IP address, a description of your browser or device, the time, the address requested and, when you are signed in, your account number. An approximate location (city, region and country) is worked out from the IP address. Each sign-in session also keeps the IP address and device description with your account.</>,
            ]}
          />
          <p>Golden Key Privé does not store card or bank details, passport copies or numbers, or government identification numbers. Please do not enter these, or medical records and other detailed health information, in a request or message in the portal. We also do not collect your precise (GPS) location, your contacts, or advertising identifiers. The website never asks for your location; the approximate location above comes only from the IP address. For the Android app, see "The Android app" below.</p>
        </Section>

        <Section title="Children travelling with you">
          <p>Golden Key Privé accounts are for adults only. We do not create accounts for children and we do not email them. When a child travels with you, you or your concierge may give us the details needed to arrange the journey for them, for example their name and age. We do not keep passport or identity document details in Golden Key Privé; where a supplier needs them, your concierge arranges this with you separately.</p>
          <p>There is no separate record for children. Their details appear only where you or your concierge write them: in the itinerary and booking documents of your journey, which the adult travellers on that journey can see, and in your concierge's notes, which only the Golden Key Concierge team can see. We use them only to arrange that journey, and pass them only to the travel suppliers who need them for the child's reservation. As a parent or guardian you may ask to see, correct or delete a child's details in the same way as your own, as described under "Your choices".</p>
        </Section>

        <Section title="Why we use it">
          <p>Only to arrange and look after your journey: to build your itinerary, make reservations in your name, show you what has been arranged, record what has been paid and answer your requests. We do not advertise to you, profile you or sell your information.</p>
          <p>We email you only about your own account and journeys. We do not send newsletters or advertising.</p>
          <p><strong>Emails in use today.</strong> Your invitation and password emails; a confirmation when we have verified a payment from you, sent only to the email address you have verified for your own account; and a confirmation when your account has been deleted.</p>
          <p><strong>Emails being introduced.</strong> These have been prepared and are being introduced in stages. Until each one starts, it is not sent to clients: a welcome when your account is activated, a notice when a journey opens for you, a notice when your concierge tells you the itinerary has been updated, and an acknowledgement of an experience request sent from the website or the Android app. The acknowledgement only says that your request was received; it does not confirm availability, a reservation or a booking.</p>
          <p><strong>Journey emails planned, not yet in use.</strong> We plan to send four personalized journey emails: seven days before arrival, the day before arrival, on arrival day and the day after departure. They are currently being tested with fictional accounts only and are not sent to clients. Once they start, they will use your name, the journey title, destination and travel dates, with a way to reach your concierge. A daily check will run in the 9:00 AM hour in America/Curacao, for all destinations, including cruises. Only active, authorized travellers on eligible published journeys will receive them. They will never be sent for past dates, and each at most once per traveller and journey. When dates change, remaining emails will follow the new dates; an email already sent is not repeated. Unpublished, archived, cancelled and fictional test journeys are excluded.</p>
          <p>
            The planned post-departure email may invite you to leave a review on the{" "}
            <a href="https://g.page/r/CWTCrkVchVFREBI/review" className={linkClass} target="_blank" rel="noreferrer">official Golden Key Concierge Google profile</a>. Leaving a review is entirely optional and has no effect on your journey or access. The link opens Google's own site, under{" "}
            <a href="https://policies.google.com/privacy" className={linkClass} target="_blank" rel="noreferrer">Google's privacy policy</a>. We do not include your name, email address, journey details or any other client information in that link, and we do not send your details to Google as part of the invitation.
          </p>
          <p>We will update the date at the top of this policy when an email listed as being introduced or planned starts.</p>
          <p>These emails may contain limited information about your journey, a payment or an experience request: for example the name and dates of a journey, the amount, date and reference of a verified payment with the remaining balance, or the experience, date and number of guests you asked for. Detailed itineraries and private booking documents are not sent by email; they remain available only in your secure portal after you sign in.</p>
          <p>The security and technical records are used only to keep accounts secure and to find and fix faults.</p>
        </Section>

        <Section title="Who can see it">
          <p>You, and the Golden Key Concierge team members looking after your journey. Other clients never see your journey, documents or payments. Travellers on the same booking see the shared itinerary and shared invoices, never each other's individual invoices. A payment confirmation is emailed only to the client the invoice belongs to or, for a shared invoice, to the person who paid; other travellers on the booking do not receive it. It is sent only to the email address that client has verified for their own account, never to a contact address that has not been verified. If you have not yet activated your account, we record your payment as usual, no confirmation email is sent, also not later when you activate your account, and your concierge confirms the payment to you personally.</p>
          <p>Private documents and photos are never public. They open only through a link created for you when you tap them, which stops working after a few minutes.</p>
        </Section>

        <Section title="Services that receive your details">
          <List
            items={[
              <><strong>Lovable Cloud</strong> hosts the website, the database, private files and sign-in, and sends all Golden Key Privé emails for us from the address noreply@notify.goldenkeysxm.com. To do so it receives your email address, your name and the content of each email, and it keeps the email records described under "What we collect". It also keeps a list of addresses that have unsubscribed, been returned as undeliverable or reported an email as spam, so that those addresses are not emailed again. It holds everything listed above on our behalf. Our database and its backups are kept in one region, chosen when the service was set up; ours is in the European Union. Not everything is processed in that region: website pages are delivered through a worldwide network from the location nearest to you, and Lovable and the companies it uses may process information in other countries, including the United States. Lovable has told us that, on our plan, personal data it receives outside the European Economic Area is transferred under the European Commission's Standard Contractual Clauses, which form part of our data processing agreement with it, and that its own transfers to the companies it uses are made under Standard Contractual Clauses in its contracts with them. Lovable uses other companies to run this service, such as cloud hosting, network and email delivery providers; it publishes the current list at <a href="https://trust.lovable.dev/subprocessors" className={linkClass} target="_blank" rel="noreferrer">trust.lovable.dev/subprocessors</a>.</>,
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

        <Section title="Emails and unsubscribing">
          <p>Replies to our emails go to <a href={`mailto:${PRIVACY_EMAIL}`} className={linkClass}>{PRIVACY_EMAIL}</a> and are read by the Golden Key Concierge team.</p>
          <p>The emails listed above as being introduced or planned have an unsubscribe link at the bottom: the welcome, journey access, itinerary update and request acknowledgement emails, and the four journey emails around your travel dates. If you unsubscribe, you stop receiving all of those emails; you can subscribe again from the same link.</p>
          <p>Essential service emails remain enabled after you unsubscribe: invitation and password emails, payment confirmations and the confirmation of an account deletion. You need them to use your account or as a record, so they have no unsubscribe link. They remain subject to our email provider's delivery restrictions. According to its documentation, when an email to your address is returned as undeliverable, the provider stops emails to that address for a limited time, up to 30 days after the last failure. When an email is reported as spam, it stops our payment, deletion and journey emails to that address and does not lift that block by itself; invitation and password emails can still be sent. In either case your concierge will contact you personally.</p>
          <p>Unsubscribing does not change your journeys or your access; everything remains available in your portal.</p>
        </Section>

        <Section title="Security, logs and backups">
          <p>Every connection between your device and our servers is encrypted. Passwords are stored only in a scrambled form that cannot be read back, by us or by anyone else. Each client can open only their own journeys, documents and invoices.</p>
          <p>The security and technical records described under "What we collect" are kept in our hosting provider's logs, not in our own client records. They cover the website and the Android app alike. Our team cannot browse them inside Golden Key Privé, and they cannot be erased for one person on request. According to the provider's documentation, records of requests to the website's server can be read back for up to 180 days; that is how far back they can be read, not a date of erasure. The provider has told us that it keeps operational and security logs for as long as it needs them to run and secure its service, and longer while it investigates an incident, and that they are then deleted or anonymised on a rolling basis. It has given us no fixed period, so we cannot state one here.</p>
          <p>Our hosting provider takes a daily backup of the database. According to its documentation, backups are kept for about 14 days and do not include stored files. Details we delete can therefore remain in a backup until it expires.</p>
        </Section>

        <Section title="Website statistics and cookies">
          <p><strong>This section applies to the website only.</strong> Activity in the Android app is described under "The Android app" below.</p>
          <p>We do not use visitor statistics, analytics or advertising tools on the website, on its public pages or on its signed-in pages. Page visits, clicks, journey numbers and page addresses are not recorded for statistics. Visitor statistics were used until 28 December 2026 and were switched off on that date; what was collected before then expires as described under "How long we keep it". It used no cookies and did not identify visitors.</p>
          <p>The security and technical records described under "What we collect" are separate from statistics and continue, because they are needed to keep accounts secure and to find and fix faults.</p>
          <p>The website loads its typefaces from Google Fonts, as described under "Services that receive your details".</p>
          <p>Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days.</p>
          <p>When you sign in, your sign-in session is kept in your browser or on your phone so you stay signed in. Signing out removes it.</p>
        </Section>

        <Section title="The Android app">
          <p>The Android app is a native application built with Expo React Native. It is not yet distributed through Google Play; a test build (version 1.4.0) is used for internal testing only. That test build has been inspected: it asks for internet access only, and for no access to your location, contacts, camera, microphone, photo library, notifications or advertising identifier, and no advertising, analytics or crash-reporting component was identified in the checks performed. According to its reviewed source, the app does not use Google Fonts or website cookies. Your sign-in is kept in the phone&apos;s secure storage and is excluded from Android backups and device transfers; Android&apos;s backup feature is otherwise switched on for the app. These statements describe the inspected test build, not a version released through Google Play. We will verify the released version before it is offered there and update this policy at that time.</p>
          <p>The app uses our servers to sign you in, show your journeys, documents and invoices, send your experience requests and handle an account deletion request. The security and technical records described under "What we collect" apply to those requests.</p>
        </Section>

        <Section title="How long we keep it">
          <List
            items={[
              "The reason you give with an account deletion request, if any: until your account deletion is completed.",
              "Your account, profile, journeys and documents: for as long as reasonably necessary to provide our services, administer your account, resolve disputes and meet applicable legal and accounting obligations.",
              "Invoices and verified payment records: for as long as accounting and tax law require, even after your account is deleted, without your contact details.",
              "Booking records needed for contracts with suppliers or to resolve a dispute: for the applicable limitation period.",
              "Website statistics collected before they were switched off on 28 December 2026: 90 days in detail, one year as daily summaries.",
              "Sign-in sessions, with their IP address and device description: until you sign out, the session expires or your account is deleted.",
              <><strong>Email records — what our team can see:</strong> the email history shown to the Golden Key Concierge team covers the last 14 days on our current plan. It shows whether the provider accepted an email, not whether it reached your inbox. Older entries are no longer visible to us.</>,
              <><strong>Email records — what our hosting provider holds:</strong> the provider keeps its own copy of these records. It does not publish how long, so we cannot state a period. The 14 days above is how far back our team can look; it is not the date on which the provider deletes the records.</>,
              "The email provider's list of blocked addresses: according to its documentation, an address returned as undeliverable is blocked for up to 30 days after the last failure, a spam report does not expire, and an unsubscribe stays until you subscribe again from the same link. It does not publish how long the underlying record itself is stored.",
              "Notes about an email that was held back or could not be sent, and the once-only sending records: until your client profile is deleted or your account deletion is completed, whichever comes first.",
              "Security logs kept by our hosting provider: for as long as the provider needs them to run and secure its service, and longer while it investigates an incident; it then deletes or anonymises them on a rolling basis and has given us no fixed period. Records of requests to the website's server can be read back for up to 180 days according to its documentation; that is not a date of erasure.",
              "Database backups: about 14 days, according to our hosting provider's documentation.",
            ]}
          />
          <p>We review client records manually and delete them manually when they are no longer needed, including through the account deletion process. There is no automatic deletion schedule for client records.</p>
          <p>We keep a once-only record for each new experience request so that its acknowledgement cannot be sent twice; it is removed when the request is deleted. Once the planned journey emails are in use, we will keep a similar once-only record of which traveller and journey each email belongs to, its type, due date and sending result, without a copy of its content.</p>
        </Section>

        <Section title="Deleting your account">
          <p>
            You can ask us to delete your account at any time, from the Account screen in the app or the website, or from our{" "}
            <Link to="/delete-account" className={linkClass}>account deletion page</Link>. You may give a reason, but you do not have to; the field can be left blank. We complete requests within {DELETION_DAYS} days. That page lists exactly what is deleted and what we must keep.
          </p>
          <p>To confirm that the request comes from you, we ask for your password when you send it. If you sign in with Google or Lovable and have never set a password, set one first with "Forgot your password?" on the sign-in page, or write to us and we will confirm your identity by replying to the email address we hold for you.</p>
          <p>An open balance does not by itself stop a deletion request from being completed. If you have a journey in progress or an open balance, your concierge contacts you first. Unpaid invoices are kept with your other invoices, as described below.</p>
          <p>Private documents of a journey on which you were the only traveller are deleted with your account. We keep them only for one of these reasons, which is recorded with your request:</p>
          <List items={Object.values(KEEP_REASONS)} />
          <p>Golden Key Concierge reviews documents kept for one of these reasons and deletes them by hand when the documented reason for retention no longer applies; deletion is not automatic.</p>
          <p>When the deletion is completed, one confirmation email is sent to the address your account used. It is sent automatically; if that is not possible, your concierge sends it personally. It names the reason if any documents were kept. It is the last email we send to that address about your account.</p>
          <p>A deletion cannot reach the backups and security logs described above straight away; they expire on their own schedule. Emails and WhatsApp conversations with your concierge are held outside the app and are not removed by an account deletion. The email records described above, including the record of your deletion confirmation, are held by our hosting provider. Deleting your account does not automatically remove these provider-held records. Write to us if you have a question about them.</p>
          <p>When the deletion is completed, your sign-in, your profile, your journey assignments, your experience requests, the reason you gave, the notes about emails to you that were held back or could not be sent and the once-only sending records are removed. Where we must keep your invoices, your profile is kept without your name and contact details, and nothing else stays attached to it apart from those invoices and payment records. Itineraries of your journeys remain as booking records without a link to your profile; they are reviewed and deleted by hand as described under "How long we keep it".</p>
          <p><strong>Details inside records we keep.</strong> Some records we keep are documents or free text, and they are kept as they were written. Journeys you shared with other travellers, and their documents, stay available to those travellers and may show your name and your reservations. Itineraries kept as booking records, invoice descriptions, and the reference and note of a verified payment may contain a name or other details that were typed into them, including details of children who travelled with you. Deleting your account removes your profile and its link to these records; it does not rewrite their text or edit the documents. Corrections to a payment reference or note are themselves recorded, with the earlier wording. Write to us if you would like a particular record reviewed: we will look at it by hand and tell you what can be removed and what we must keep.</p>
          <p>If you gave a reason, it is your own statement and cannot be rewritten by your concierge or an administrator. If you withdraw a request or it is not completed, the reason stays with that request until your account is deleted.</p>
        </Section>

        <Section title="Your choices">
          <p>You may ask to see the details we hold about you, to have them corrected, to receive a copy, to have your account deleted as described above, or to object to how we use them. Write to <a href={`mailto:${PRIVACY_EMAIL}`} className={linkClass}>{PRIVACY_EMAIL}</a>. You may also complain to the data protection authority where you live.</p>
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
